"""Serviço sintético de previsão eleitoral por regressão linear.

Lê exclusivamente resultados ficcionais isolados em `ia_demo_resultado`.
Não usa eleições, candidatos ou votos reais da base operacional.
"""

from collections import defaultdict
from dataclasses import dataclass
import hashlib
import json
from math import isfinite
from math import sqrt

import numpy as np
from sqlalchemy.orm import Session

from app import cache
from app.repositories import previsao_demo as repositorio_previsao_demo
from app.models.previsao_demo import ResultadoDemonstracao
from app.schemas.previsao import (
    ListaPrevista,
    PrevisaoEleicaoResposta,
    ValidacaoModelo,
)

MINIMO_ELEICOES = 8
TTL_CACHE_SEGUNDOS = 300
VERSAO_MODELO = "linear-synthetic-v3"


@dataclass(frozen=True)
class _ResultadoLista:
    lista: str
    percentagem_votos: float


@dataclass(frozen=True)
class _EleicaoAgregada:
    eleicao_id: int
    titulo: str
    ano: int
    participacao_pct: float
    votos_validos: int
    listas: list[_ResultadoLista]


def _extrair_eleicoes_demonstracao(sessao: Session) -> list[_EleicaoAgregada]:
    """Lê apenas resultados sintéticos da tabela isolada de demonstração."""
    linhas = repositorio_previsao_demo.listar(sessao)
    por_eleicao: dict[int, list[ResultadoDemonstracao]] = defaultdict(list)
    for linha in linhas:
        por_eleicao[linha.eleicao_id].append(linha)

    agregadas: list[_EleicaoAgregada] = []
    for eleicao_id, resultados in sorted(
        por_eleicao.items(),
        key=lambda item: (item[1][0].ano, item[0]),
    ):
        total_validos = resultados[0].votos_validos
        agregadas.append(
            _EleicaoAgregada(
                eleicao_id=eleicao_id,
                titulo="Histórico sintético",
                ano=resultados[0].ano,
                participacao_pct=float(resultados[0].participacao_pct),
                votos_validos=int(total_validos),
                listas=[
                    _ResultadoLista(
                        lista=linha.lista,
                        percentagem_votos=linha.votos_lista / total_validos * 100.0,
                    )
                    for linha in sorted(resultados, key=lambda linha: linha.lista)
                ],
            )
        )
    return agregadas


class _RegressaoLinear:
    """Regressão linear por mínimos quadrados com intercepto (só numpy).

    Mesmo cálculo que `sklearn.linear_model.LinearRegression`, sem trazer o
    scikit-learn e o scipy para a imagem do backend.
    """

    def __init__(self) -> None:
        self._coeficientes: np.ndarray | None = None

    @staticmethod
    def _com_intercepto(x: list[list[float]]) -> np.ndarray:
        matriz = np.asarray(x, dtype=float)
        return np.column_stack([np.ones(len(matriz)), matriz])

    def fit(self, x: list[list[float]], y: list[float]) -> "_RegressaoLinear":
        self._coeficientes, *_ = np.linalg.lstsq(
            self._com_intercepto(x), np.asarray(y, dtype=float), rcond=None
        )
        return self

    def predict(self, x: list[list[float]]) -> np.ndarray:
        if self._coeficientes is None:
            raise RuntimeError("O modelo tem de ser treinado antes de prever.")
        return self._com_intercepto(x) @ self._coeficientes


def _erro_medio_absoluto(reais: list[float], previstos: np.ndarray) -> float:
    return float(np.mean(np.abs(np.asarray(reais, dtype=float) - previstos)))


def _criar_amostras(
    eleicoes: list[_EleicaoAgregada],
) -> tuple[list[list[float]], list[float], list[int]]:
    """Constrói pares cronológicos (eleição anterior -> eleição seguinte)."""
    caracteristicas: list[list[float]] = []
    alvos: list[float] = []
    indices_eleicao: list[int] = []

    for indice_atual, (anterior, atual) in enumerate(zip(eleicoes, eleicoes[1:]), start=1):
        listas_anteriores = {item.lista: item for item in anterior.listas}
        percentagem_base = 100.0 / len(anterior.listas)
        numero_listas_atual = float(len(atual.listas))

        for resultado in atual.listas:
            resultado_anterior = listas_anteriores.get(resultado.lista)
            lista_nova = resultado_anterior is None
            percentagem_anterior = (
                resultado_anterior.percentagem_votos
                if resultado_anterior is not None
                else percentagem_base
            )
            caracteristicas.append(
                [
                    percentagem_anterior,
                    float(lista_nova),
                    anterior.participacao_pct,
                    numero_listas_atual,
                    float(len(anterior.listas)),
                    float(atual.ano - anterior.ano),
                ]
            )
            alvos.append(resultado.percentagem_votos)
            indices_eleicao.append(indice_atual)

    return caracteristicas, alvos, indices_eleicao


def _prever_proxima(
    modelo: _RegressaoLinear,
    ultima: _EleicaoAgregada,
    intervalo_95_pp: float,
) -> list[ListaPrevista]:
    """Estima a distribuição percentual da próxima eleição usando as listas da última."""
    entradas = [
        [
            item.percentagem_votos,
            0.0,
            ultima.participacao_pct,
            float(len(ultima.listas)),
            float(len(ultima.listas)),
            1.0,
        ]
        for item in ultima.listas
    ]
    brutas = [float(valor) for valor in modelo.predict(entradas)]
    positivas = [max(0.0, valor) for valor in brutas]
    soma = sum(positivas)
    if not isfinite(soma) or soma <= 0:
        return []

    previsoes = [
        ListaPrevista(
            lista=item.lista,
            percentagem_prevista=round(valor / soma * 100.0, 2),
            percentagem_anterior=round(item.percentagem_votos, 2),
            intervalo_95_min=round(max(0.0, valor / soma * 100.0 - intervalo_95_pp), 2),
            intervalo_95_max=round(min(100.0, valor / soma * 100.0 + intervalo_95_pp), 2),
        )
        for item, valor in zip(ultima.listas, positivas)
    ]
    return sorted(previsoes, key=lambda p: p.percentagem_prevista, reverse=True)


def _versao_dados(eleicoes: list[_EleicaoAgregada]) -> str:
    conteudo = [
        {
            "id": item.eleicao_id,
            "ano": item.ano,
            "participacao": item.participacao_pct,
            "votos_validos": item.votos_validos,
            "listas": [
                {"lista": lista.lista, "percentagem": lista.percentagem_votos}
                for lista in item.listas
            ],
        }
        for item in eleicoes
    ]
    texto = json.dumps(conteudo, sort_keys=True, ensure_ascii=False, separators=(",", ":"))
    return hashlib.sha256(texto.encode()).hexdigest()[:16]


def _validacao_cronologica(
    eleicoes: list[_EleicaoAgregada],
) -> tuple[int, float, float, float]:
    """Avança o corte temporal e testa cada eleição seguinte fora do treino."""
    erros: list[float] = []
    folds = 0
    for corte in range(2, len(eleicoes)):
        caracteristicas, alvos, indices = _criar_amostras(eleicoes[: corte + 1])
        ultimo_indice = max(indices)
        treino = [i for i, indice in enumerate(indices) if indice < ultimo_indice]
        teste = [i for i, indice in enumerate(indices) if indice == ultimo_indice]
        if not treino or not teste:
            continue
        modelo = _RegressaoLinear()
        modelo.fit(
            [caracteristicas[i] for i in treino],
            [alvos[i] for i in treino],
        )
        previstos = modelo.predict([caracteristicas[i] for i in teste])
        erros.extend(
            real - float(previsto)
            for real, previsto in zip(
                [alvos[i] for i in teste],
                previstos,
            )
        )
        folds += 1
    if not erros:
        return 0, 0.0, 0.0, 0.0
    mae = float(sum(abs(erro) for erro in erros) / len(erros))
    rmse = sqrt(float(sum(erro * erro for erro in erros)) / len(erros))
    media = mae
    variancia = sum((erro - media) ** 2 for erro in erros) / len(erros)
    desvio = sqrt(variancia)
    intervalo = 1.96 * desvio
    return folds, round(mae, 2), round(rmse, 2), round(intervalo, 2)


def _prever_numericos(eleicoes: list[_EleicaoAgregada]) -> tuple[float, int]:
    """Estimativa simples da participação e dos votos válidos da próxima eleição."""
    x = [[float(indice)] for indice in range(len(eleicoes))]
    participacoes = [item.participacao_pct for item in eleicoes]
    votos_validos = [float(item.votos_validos) for item in eleicoes]
    proximo = [[float(len(eleicoes))]]

    modelo_participacao = _RegressaoLinear()
    modelo_participacao.fit(x, participacoes)
    participacao = max(
        0.0,
        min(100.0, float(modelo_participacao.predict(proximo)[0])),
    )
    modelo_votos = _RegressaoLinear()
    modelo_votos.fit(x, votos_validos)
    votos = max(0, round(float(modelo_votos.predict(proximo)[0])))
    return participacao, votos


def _calcular_previsao(
    eleicoes: list[_EleicaoAgregada],
) -> PrevisaoEleicaoResposta:
    total = len(eleicoes)
    if total < MINIMO_ELEICOES:
        return PrevisaoEleicaoResposta(
            disponivel=False,
            eleicoes_analisadas=total,
            minimo_eleicoes=MINIMO_ELEICOES,
            origem_dados="sinteticos",
            versao_modelo=VERSAO_MODELO,
            versao_dados=_versao_dados(eleicoes),
            aviso=(
                f"São necessárias pelo menos {MINIMO_ELEICOES} eleições sintéticas "
                f"para gerar uma estimativa exploratória (existem {total})."
            ),
        )

    ultima = eleicoes[-1]
    versao_dados = _versao_dados(eleicoes)
    chave_cache = f"tv:ia:previsao:v3:sinteticos:{ultima.eleicao_id}:{total}:{versao_dados}"
    em_cache = cache.obter_json(chave_cache)
    if em_cache:
        return PrevisaoEleicaoResposta.model_validate_json(em_cache)

    folds, mae, rmse, intervalo = _validacao_cronologica(eleicoes)
    caracteristicas, alvos, _ = _criar_amostras(eleicoes)
    modelo_final = _RegressaoLinear()
    modelo_final.fit(caracteristicas, alvos)
    previsoes = _prever_proxima(modelo_final, ultima, intervalo)
    participacao, votos_validos = _prever_numericos(eleicoes)

    periodo = f"{eleicoes[0].ano}-{ultima.ano}"
    aviso = (
        "DEMONSTRAÇÃO SINTÉTICA: todos os dados são fictícios e não representam "
        "eleições reais. Esta estimativa exploratória não é um resultado eleitoral."
    )
    resposta = PrevisaoEleicaoResposta(
        disponivel=bool(previsoes),
        eleicoes_analisadas=total,
        minimo_eleicoes=MINIMO_ELEICOES,
        origem_dados="sinteticos",
        aviso=aviso,
        erro_medio_abs=mae,
        rmse=rmse,
        intervalo_95_pp=intervalo,
        validacao=ValidacaoModelo(
            folds_cronologicos=folds,
            mae=mae,
            rmse=rmse,
            intervalo_95_pp=intervalo,
        ),
        versao_modelo=VERSAO_MODELO,
        versao_dados=versao_dados,
        periodo_sintetico=periodo,
        participacao_prevista_pct=round(participacao, 2),
        votos_validos_previstos=votos_validos,
        eleicao_base_id=ultima.eleicao_id,
        eleicao_base_titulo=ultima.titulo,
        previsoes=previsoes,
    )
    cache.guardar_json(chave_cache, resposta.model_dump_json(), TTL_CACHE_SEGUNDOS)
    return resposta


def obter_previsao_proxima(sessao: Session) -> PrevisaoEleicaoResposta:
    """Compatibilidade: o nome antigo agora devolve exclusivamente a demonstração."""
    return obter_previsao_demonstracao(sessao)


def obter_previsao_demonstracao(sessao: Session) -> PrevisaoEleicaoResposta:
    """Calcula uma estimativa exclusivamente a partir do conjunto sintético."""
    return _calcular_previsao(_extrair_eleicoes_demonstracao(sessao))
