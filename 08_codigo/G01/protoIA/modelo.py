"""Reproduz fora da API o modelo sintético de previsão do Backend."""

import argparse
from collections import defaultdict
from dataclasses import dataclass
from math import isfinite, sqrt

import numpy as np

from dados import ResultadoEleitoral, carregar_resultados

MINIMO_ELEICOES = 8


# ======================================================================
# PARTE DO FELICIANO - estrutura das previsões e regressão linear
# ======================================================================
@dataclass(frozen=True)
class ValidacaoCronologica:
    ano_treino_ate: int
    ano_testado: int
    mae: float
    rmse: float


@dataclass(frozen=True)
class ResultadoPrevisao:
    previsoes: list[tuple[str, float]]
    participacao_pct: float
    votos_validos: int
    folds: list[ValidacaoCronologica]
    mae: float
    rmse: float
    intervalo_95_pp: float


class RegressaoLinear:
    """Mínimos quadrados com intercepto, usando apenas NumPy."""

    def __init__(self) -> None:
        self.coeficientes: np.ndarray | None = None

    @staticmethod
    def _com_intercepto(caracteristicas: list[list[float]]) -> np.ndarray:
        matriz = np.asarray(caracteristicas, dtype=float)
        return np.column_stack([np.ones(len(matriz)), matriz])

    def fit(
        self, caracteristicas: list[list[float]], alvos: list[float]
    ) -> "RegressaoLinear":
        self.coeficientes, *_ = np.linalg.lstsq(
            self._com_intercepto(caracteristicas),
            np.asarray(alvos, dtype=float),
            rcond=None,
        )
        return self

    def predict(self, caracteristicas: list[list[float]]) -> np.ndarray:
        if self.coeficientes is None:
            raise RuntimeError("O modelo tem de ser treinado antes de prever.")
        return self._com_intercepto(caracteristicas) @ self.coeficientes


def agrupar_por_eleicao(
    resultados: list[ResultadoEleitoral],
) -> list[tuple[str, list[ResultadoEleitoral]]]:
    grupos: dict[str, list[ResultadoEleitoral]] = defaultdict(list)
    for resultado in resultados:
        grupos[resultado.eleicao_id].append(resultado)
    return sorted(
        grupos.items(),
        key=lambda item: (item[1][0].ano, item[0]),
    )


# PARTE DO FELICIANO - criação das características e previsão da próxima eleição
def criar_amostras(
    eleicoes: list[tuple[str, list[ResultadoEleitoral]]],
) -> tuple[list[list[float]], list[float], list[int]]:
    """Cria transições eleição anterior -> eleição seguinte."""
    caracteristicas: list[list[float]] = []
    alvos: list[float] = []
    indices_eleicao: list[int] = []

    for indice_atual, ((_, anterior), (_, atual)) in enumerate(
        zip(eleicoes, eleicoes[1:]), start=1
    ):
        listas_anteriores = {resultado.lista: resultado for resultado in anterior}
        percentagem_base = 100.0 / len(anterior)

        for resultado in atual:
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
                    anterior[0].participacao_pct,
                    float(len(atual)),
                    float(len(anterior)),
                    float(resultado.ano - anterior[0].ano),
                ]
            )
            alvos.append(resultado.percentagem_votos)
            indices_eleicao.append(indice_atual)

    return caracteristicas, alvos, indices_eleicao


def normalizar_percentagens(valores: list[float]) -> list[float]:
    positivos = [max(0.0, valor) for valor in valores]
    soma = sum(positivos)
    if not isfinite(soma) or soma <= 0:
        return []
    return [valor / soma * 100.0 for valor in positivos]


# PARTE DO ROMULO - validação cronológica e cálculo das métricas
def validar_cronologicamente(
    eleicoes: list[tuple[str, list[ResultadoEleitoral]]],
) -> tuple[list[ValidacaoCronologica], float, float, float]:
    erros: list[float] = []
    folds: list[ValidacaoCronologica] = []

    for corte in range(2, len(eleicoes)):
        caracteristicas, alvos, indices = criar_amostras(eleicoes[: corte + 1])
        ultimo_indice = max(indices)
        treino = [i for i, indice in enumerate(indices) if indice < ultimo_indice]
        teste = [i for i, indice in enumerate(indices) if indice == ultimo_indice]
        if not treino or not teste:
            continue

        modelo = RegressaoLinear().fit(
            [caracteristicas[i] for i in treino],
            [alvos[i] for i in treino],
        )
        previstos = normalizar_percentagens(
            [
                float(valor)
                for valor in modelo.predict(
                    [caracteristicas[i] for i in teste]
                )
            ]
        )
        if not previstos:
            continue

        reais = [alvos[i] for i in teste]
        erros_deste_teste = [
            real - previsto for real, previsto in zip(reais, previstos)
        ]
        erros.extend(erros_deste_teste)
        folds.append(
            ValidacaoCronologica(
                ano_treino_ate=eleicoes[corte - 1][1][0].ano,
                ano_testado=eleicoes[corte][1][0].ano,
                mae=round(
                    sum(abs(erro) for erro in erros_deste_teste)
                    / len(erros_deste_teste),
                    2,
                ),
                rmse=round(
                    sqrt(
                        sum(erro * erro for erro in erros_deste_teste)
                        / len(erros_deste_teste)
                    ),
                    2,
                ),
            )
        )

    if not erros:
        return [], 0.0, 0.0, 0.0

    mae = sum(abs(erro) for erro in erros) / len(erros)
    rmse = sqrt(sum(erro * erro for erro in erros) / len(erros))
    media = sum(erros) / len(erros)
    variancia = sum((erro - media) ** 2 for erro in erros) / len(erros)
    intervalo_95 = 1.96 * sqrt(variancia)
    return folds, round(mae, 2), round(rmse, 2), round(intervalo_95, 2)


def prever_proxima_eleicao(
    modelo: RegressaoLinear,
    ultima: list[ResultadoEleitoral],
) -> list[tuple[str, float]]:
    entradas = [
        [
            resultado.percentagem_votos,
            0.0,
            resultado.participacao_pct,
            float(len(ultima)),
            float(len(ultima)),
            1.0,
        ]
        for resultado in ultima
    ]
    previsoes = normalizar_percentagens(
        [float(valor) for valor in modelo.predict(entradas)]
    )
    return sorted(
        [
            (resultado.lista, round(percentagem, 2))
            for resultado, percentagem in zip(ultima, previsoes)
        ],
        key=lambda previsao: previsao[1],
        reverse=True,
    )


# PARTE DO FELICIANO - previsão separada da participação e dos votos válidos
def prever_participacao_e_votos(
    eleicoes: list[tuple[str, list[ResultadoEleitoral]]],
) -> tuple[float, int]:
    caracteristicas = [[float(indice)] for indice in range(len(eleicoes))]
    proxima = [[float(len(eleicoes))]]
    participacoes = [eleicao[1][0].participacao_pct for eleicao in eleicoes]
    votos_validos = [float(eleicao[1][0].votos_validos) for eleicao in eleicoes]

    modelo_participacao = RegressaoLinear().fit(caracteristicas, participacoes)
    participacao = max(
        0.0,
        min(100.0, float(modelo_participacao.predict(proxima)[0])),
    )
    modelo_votos = RegressaoLinear().fit(caracteristicas, votos_validos)
    votos = max(0, round(float(modelo_votos.predict(proxima)[0])))
    return round(participacao, 2), votos


# PARTE DO ROMULO - ligação das etapas e apresentação dos resultados
def calcular_previsao(resultados: list[ResultadoEleitoral]) -> ResultadoPrevisao:
    eleicoes = agrupar_por_eleicao(resultados)
    if len(eleicoes) < MINIMO_ELEICOES:
        raise ValueError(
            f"São necessárias pelo menos {MINIMO_ELEICOES} eleições sintéticas; "
            f"foram encontradas {len(eleicoes)}."
        )

    folds, mae, rmse, intervalo_95 = validar_cronologicamente(eleicoes)
    caracteristicas, alvos, _ = criar_amostras(eleicoes)
    modelo = RegressaoLinear().fit(caracteristicas, alvos)
    previsoes = prever_proxima_eleicao(modelo, eleicoes[-1][1])
    participacao, votos_validos = prever_participacao_e_votos(eleicoes)

    return ResultadoPrevisao(
        previsoes=previsoes,
        participacao_pct=participacao,
        votos_validos=votos_validos,
        folds=folds,
        mae=mae,
        rmse=rmse,
        intervalo_95_pp=intervalo_95,
    )


def selecionar_origem(
    resultados: list[ResultadoEleitoral], origem: str | None
) -> tuple[str, list[ResultadoEleitoral]]:
    origens_disponiveis = {resultado.origem for resultado in resultados}
    if origens_disponiveis != {"sintetico"}:
        raise ValueError("O protótipo só aceita dados sintéticos.")
    if origem not in (None, "sintetico"):
        raise ValueError("A origem permitida para este protótipo é 'sintetico'.")
    return "sintetico", resultados


def executar(origem_pedida: str | None) -> None:
    resultados_csv = carregar_resultados()
    origem, resultados = selecionar_origem(resultados_csv, origem_pedida)
    previsao = calcular_previsao(resultados)
    periodo = f"{min(r.ano for r in resultados)}-{max(r.ano for r in resultados)}"

    print(
        f"AVISO: demonstração com dados {origem}s; "
        "não representa resultados reais."
    )
    print(f"Dados: {periodo} · {len(agrupar_por_eleicao(resultados))} eleições")
    print("Validação cronológica:")
    for fold in previsao.folds:
        print(
            f"  Treino até {fold.ano_treino_ate}, teste em {fold.ano_testado}: "
            f"MAE {fold.mae:.2f} p.p. · RMSE {fold.rmse:.2f} p.p."
        )
    print(
        f"Métricas agregadas: MAE {previsao.mae:.2f} p.p. · "
        f"RMSE {previsao.rmse:.2f} p.p. · "
        f"margem aproximada a 95% ±{previsao.intervalo_95_pp:.2f} p.p."
    )
    print(
        f"Participação estimada: {previsao.participacao_pct:.2f}% · "
        f"votos válidos estimados: {previsao.votos_validos}"
    )
    print("Estimativa demonstrativa para as mesmas listas:")
    for lista, percentagem in previsao.previsoes:
        print(f"  {lista}: {percentagem:.2f}% dos votos válidos")


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Reproduz a previsão sintética de regressão linear do Backend."
    )
    parser.add_argument(
        "--origem",
        choices=("sintetico",),
        help="O protótipo aceita exclusivamente dados sintéticos.",
    )
    argumentos = parser.parse_args()

    try:
        executar(argumentos.origem)
    except ValueError as erro:
        parser.error(str(erro))


if __name__ == "__main__":
    main()
