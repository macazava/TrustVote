"""Serviço de previsão de resultados eleitorais por lista (regressão linear).

Adapta a lógica do protótipo `G01/G01/protoIA/modelo.py` para ler apenas
resultados agregados de eleições encerradas na base de dados (sem dados
pessoais nem votos individuais) e partilhar a estimativa em cache Redis entre
réplicas da API.
"""

from collections import defaultdict
from dataclasses import dataclass
from math import isfinite

import numpy as np
from sqlalchemy.orm import Session

from app import cache
from app.repositories import candidato as repositorio_candidato
from app.repositories import eleicao as repositorio_eleicao
from app.repositories import habilitacao as repositorio_habilitacao
from app.repositories import ronda as repositorio_ronda
from app.repositories import votacao as repositorio_votacao
from app.schemas.previsao import ListaPrevista, PrevisaoEleicaoResposta

MINIMO_ELEICOES = 3
TTL_CACHE_SEGUNDOS = 300


@dataclass(frozen=True)
class _ResultadoLista:
    lista: str
    percentagem_votos: float


@dataclass(frozen=True)
class _EleicaoAgregada:
    eleicao_id: int
    titulo: str
    participacao_pct: float
    listas: list[_ResultadoLista]


def _extrair_eleicoes_encerradas(sessao: Session) -> list[_EleicaoAgregada]:
    """Recolhe totais agregados por lista de todas as eleições encerradas com votos."""
    eleicoes = repositorio_eleicao.listar(sessao, estado="encerrada", limite=500)
    eleicoes_ordenadas = sorted(eleicoes, key=lambda e: (e.criada_em, e.id))

    agregadas: list[_EleicaoAgregada] = []
    for eleicao in eleicoes_ordenadas:
        rondas = repositorio_ronda.listar(sessao, eleicao_id=eleicao.id)
        if not rondas:
            continue
        ronda_final = max(rondas, key=lambda r: r.numero)
        contagem = repositorio_votacao.contar_votos_na_urna(sessao, ronda_final.id)
        if contagem == 0 and ronda_final.estado != "apurada":
            continue

        from app.services import apuramento

        resumo = apuramento.contagem_da_ronda(sessao, ronda_final)
        if resumo.em_candidatos <= 0:
            continue

        candidatos = repositorio_candidato.listar(sessao, eleicao_id=eleicao.id, limite=500)
        votos_por_lista: dict[str, int] = defaultdict(int)
        for candidato in candidatos:
            votos = resumo.por_candidato.get(candidato.id, 0)
            nome_lista = (candidato.partido or candidato.nome).strip()
            votos_por_lista[nome_lista] += votos

        if not votos_por_lista:
            continue

        total_em_listas = sum(votos_por_lista.values())
        if total_em_listas <= 0:
            continue

        habilitados = repositorio_habilitacao.contar(sessao, eleicao.id)
        votantes = repositorio_votacao.contar_votantes(sessao, eleicao.id)
        participacao_pct = (votantes / habilitados * 100.0) if habilitados > 0 else 0.0

        listas = [
            _ResultadoLista(
                lista=nome,
                percentagem_votos=votos / total_em_listas * 100.0,
            )
            for nome, votos in sorted(votos_por_lista.items())
        ]
        agregadas.append(
            _EleicaoAgregada(
                eleicao_id=eleicao.id,
                titulo=eleicao.titulo,
                participacao_pct=participacao_pct,
                listas=listas,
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
                ]
            )
            alvos.append(resultado.percentagem_votos)
            indices_eleicao.append(indice_atual)

    return caracteristicas, alvos, indices_eleicao


def _prever_proxima(
    modelo: _RegressaoLinear, ultima: _EleicaoAgregada
) -> list[ListaPrevista]:
    """Estima a distribuição percentual da próxima eleição usando as listas da última."""
    entradas = [
        [
            item.percentagem_votos,
            0.0,
            ultima.participacao_pct,
            float(len(ultima.listas)),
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
        )
        for item, valor in zip(ultima.listas, positivas)
    ]
    return sorted(previsoes, key=lambda p: p.percentagem_prevista, reverse=True)


def obter_previsao_proxima(sessao: Session) -> PrevisaoEleicaoResposta:
    """Calcula (ou lê da cache Redis) a previsão para a próxima eleição."""
    eleicoes = _extrair_eleicoes_encerradas(sessao)
    total = len(eleicoes)

    if total < MINIMO_ELEICOES:
        return PrevisaoEleicaoResposta(
            disponivel=False,
            eleicoes_analisadas=total,
            minimo_eleicoes=MINIMO_ELEICOES,
            aviso=(
                f"São necessárias pelo menos {MINIMO_ELEICOES} eleições encerradas com votos "
                f"para treinar e validar o modelo (atualmente existem {total})."
            ),
        )

    ultima = eleicoes[-1]
    chave_cache = f"tv:ia:previsao:proxima:{ultima.eleicao_id}:{total}"
    em_cache = cache.obter_json(chave_cache)
    if em_cache:
        return PrevisaoEleicaoResposta.model_validate_json(em_cache)

    caracteristicas, alvos, indices = _criar_amostras(eleicoes)
    ultimo_indice = max(indices)
    treino_idx = [i for i, idx in enumerate(indices) if idx < ultimo_indice]
    teste_idx = [i for i, idx in enumerate(indices) if idx == ultimo_indice]

    modelo_teste = _RegressaoLinear()
    modelo_teste.fit(
        [caracteristicas[i] for i in treino_idx],
        [alvos[i] for i in treino_idx],
    )
    previsoes_teste = modelo_teste.predict([caracteristicas[i] for i in teste_idx])
    erro_medio = _erro_medio_absoluto([alvos[i] for i in teste_idx], previsoes_teste)

    modelo_final = _RegressaoLinear()
    modelo_final.fit(caracteristicas, alvos)
    previsoes = _prever_proxima(modelo_final, ultima)

    aviso = None
    if not previsoes:
        aviso = "Não foi possível normalizar as previsões produzidas pelo modelo."
    elif total < 5:
        aviso = (
            f"Estimativa exploratória baseada em {total} eleições encerradas; "
            "a fiabilidade aumenta com mais histórico."
        )

    resposta = PrevisaoEleicaoResposta(
        disponivel=bool(previsoes),
        eleicoes_analisadas=total,
        minimo_eleicoes=MINIMO_ELEICOES,
        aviso=aviso,
        erro_medio_abs=round(erro_medio, 2),
        eleicao_base_id=ultima.eleicao_id,
        eleicao_base_titulo=ultima.titulo,
        previsoes=previsoes,
    )
    cache.guardar_json(chave_cache, resposta.model_dump_json(), TTL_CACHE_SEGUNDOS)
    return resposta
