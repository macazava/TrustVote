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
    """Testa cada eleição futura usando apenas os dados das eleições anteriores.

    Devolve os resultados por corte, o MAE, o RMSE e a margem aproximada de 95%.
    """
    # Cada erro é real - previsto, em pontos percentuais, para uma lista testada.
    # São reunidos para calcular as métricas globais no fim.
    erros: list[float] = []
    # Guarda as métricas de cada teste, juntamente com os anos de treino e teste.
    folds: list[ValidacaoCronologica] = []

    # Cada corte reserva uma eleição para teste e só usa eleições anteriores no
    # treino, simulando o que seria possível saber antes da eleição acontecer.
    # Começa em 2 para haver pelo menos uma transição anterior para treinar.
    for corte in range(2, len(eleicoes)):
        # "corte" determina até que eleição os dados podem ser vistos neste ciclo.
        caracteristicas, alvos, indices = criar_amostras(eleicoes[: corte + 1])
        # "indices" associa cada amostra à eleição; o índice maior é a eleição
        # atual do corte e, portanto, a que fica de fora do treino.
        ultimo_indice = max(indices)
        # "treino" e "teste" são posições nas listas de amostras, não anos eleitorais.
        treino = [i for i, indice in enumerate(indices) if indice < ultimo_indice]
        teste = [i for i, indice in enumerate(indices) if indice == ultimo_indice]
        if not treino or not teste:
            continue

        # O modelo deste corte é novo para não aproveitar treino de outros cortes.
        modelo = RegressaoLinear().fit(
            [caracteristicas[i] for i in treino],
            [alvos[i] for i in treino],
        )
        # "previstos" fica alinhado com as amostras em "teste" e soma 100% após normalizar.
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

        # "reais" contém os alvos correspondentes às mesmas amostras de teste.
        reais = [alvos[i] for i in teste]
        # Erro positivo significa que a previsão ficou abaixo do valor real.
        erros_deste_teste = [
            real - previsto for real, previsto in zip(reais, previstos)
        ]
        # Conserva um erro por lista para agregar todos os cortes no fim.
        erros.extend(erros_deste_teste)
        folds.append(
            ValidacaoCronologica(
                # Último ano utilizado no treino.
                ano_treino_ate=eleicoes[corte - 1][1][0].ano,
                # Ano reservado para testar o modelo.
                ano_testado=eleicoes[corte][1][0].ano,
                # MAE: erro absoluto médio deste corte, em pontos percentuais.
                mae=round(
                    sum(abs(erro) for erro in erros_deste_teste)
                    / len(erros_deste_teste),
                    2,
                ),
                # RMSE: erro quadrático médio deste corte; penaliza mais erros grandes.
                rmse=round(
                    sqrt(
                        sum(erro * erro for erro in erros_deste_teste)
                        / len(erros_deste_teste)
                    ),
                    2,
                ),
            )
        )

    # Sem testes válidos, não existem erros nem métricas para apresentar.
    if not erros:
        return [], 0.0, 0.0, 0.0

    # As métricas agregadas consideram cada lista testada em todos os cortes.
    mae = sum(abs(erro) for erro in erros) / len(erros)
    # MAE mede o erro absoluto médio; RMSE dá mais peso aos erros grandes.
    rmse = sqrt(sum(erro * erro for erro in erros) / len(erros))
    # Média dos erros usada para calcular a dispersão.
    media = sum(erros) / len(erros)
    # Variância mostra a dispersão dos erros em torno da média.
    variancia = sum((erro - media) ** 2 for erro in erros) / len(erros)
    # Margem aproximada de 95% baseada em 1.96 desvios-padrão.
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
    """Valida o modelo, treina a versão final e reúne as previsões."""
    # "eleicoes" agrupa os resultados por eleição e fica ordenado cronologicamente.
    eleicoes = agrupar_por_eleicao(resultados)
    # Interrompe o cálculo quando não existem eleições suficientes.
    if len(eleicoes) < MINIMO_ELEICOES:
        raise ValueError(
            f"São necessárias pelo menos {MINIMO_ELEICOES} eleições sintéticas; "
            f"foram encontradas {len(eleicoes)}."
        )

    # Mede o desempenho em eleições que não participaram do respetivo treino.
    folds, mae, rmse, intervalo_95 = validar_cronologicamente(eleicoes)
    # "caracteristicas" são entradas do modelo e "alvos" são percentagens a prever.
    # O terceiro retorno (índices das eleições) não é necessário nesta etapa.
    caracteristicas, alvos, _ = criar_amostras(eleicoes)
    # Depois da validação, aproveita todos os dados para o modelo de produção.
    modelo = RegressaoLinear().fit(caracteristicas, alvos)
    # Usa as listas da eleição mais recente como base para estimar a eleição seguinte.
    previsoes = prever_proxima_eleicao(modelo, eleicoes[-1][1])
    # Prevê separadamente a participação e o total de votos válidos.
    participacao, votos_validos = prever_participacao_e_votos(eleicoes)

    # Reúne previsões, métricas e validações num único resultado.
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
    """Aceita só a origem sintética para não apresentar dados reais como demo."""
    # Conjunto das origens dos dados; elimina repetições para validar todos os registos.
    origens_disponiveis = {resultado.origem for resultado in resultados}
    # Impede cálculos com dados reais ou misturados.
    if origens_disponiveis != {"sintetico"}:
        raise ValueError("O protótipo só aceita dados sintéticos.")
    # Impede que o utilizador solicite uma origem não permitida.
    if origem not in (None, "sintetico"):
        raise ValueError("A origem permitida para este protótipo é 'sintetico'.")
    # Confirma que os dados desta execução são sintéticos.
    return "sintetico", resultados


def executar(origem_pedida: str | None) -> None:
    """Coordena a leitura, validação, cálculo e apresentação no terminal."""
    # Lê os resultados sintéticos guardados no ficheiro CSV.
    resultados_csv = carregar_resultados()
    # "origem" identifica a origem aprovada; "resultados" são os dados validados.
    origem, resultados = selecionar_origem(resultados_csv, origem_pedida)
    # "previsao" concentra estimativas e métricas para a apresentação abaixo.
    previsao = calcular_previsao(resultados)
    # "periodo" resume o primeiro e o último ano dos dados apresentados.
    periodo = f"{min(r.ano for r in resultados)}-{max(r.ano for r in resultados)}"

    # Adverte que este modelo usa demonstração sintética, não dados reais.
    print(
        f"AVISO: demonstração com dados {origem}s; "
        "não representa resultados reais."
    )
    # Apresenta o período analisado e o número de eleições.
    print(f"Dados: {periodo} · {len(agrupar_por_eleicao(resultados))} eleições")
    print("Validação cronológica:")
    # Percorre cada corte usado na validação cronológica.
    for fold in previsao.folds:
        # Mostra o período treinado, testado e as métricas desse corte.
        print(
            f"  Treino até {fold.ano_treino_ate}, teste em {fold.ano_testado}: "
            f"MAE {fold.mae:.2f} p.p. · RMSE {fold.rmse:.2f} p.p."
        )
    # Apresenta o desempenho agregado e a margem aproximada.
    print(
        f"Métricas agregadas: MAE {previsao.mae:.2f} p.p. · "
        f"RMSE {previsao.rmse:.2f} p.p. · "
        f"margem aproximada a 95% ±{previsao.intervalo_95_pp:.2f} p.p."
    )
    # Apresenta a participação prevista e o total de votos válidos.
    print(
        f"Participação estimada: {previsao.participacao_pct:.2f}% · "
        f"votos válidos estimados: {previsao.votos_validos}"
    )
    print("Estimativa demonstrativa para as mesmas listas:")
    # Percorre as listas previstas em ordem decrescente de percentagem.
    for lista, percentagem in previsao.previsoes:
        # Mostra o nome da lista e a sua percentagem prevista.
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
