"""Histórico público de demonstração, separado das eleições reais."""

from collections import defaultdict

from sqlalchemy.orm import Session

from app.models.previsao_demo import ResultadoDemonstracao
from app.repositories import previsao_demo as repositorio
from app.schemas.historico_demonstracao import (
    EleicaoHistoricoDemonstracao,
    ListaHistoricoDemonstracao,
)

ANOS_HISTORICO = frozenset({2021, 2022, 2023, 2024, 2025})


def obter_historico(sessao: Session) -> list[EleicaoHistoricoDemonstracao]:
    """Devolve apenas os anos fictícios pedidos, do mais recente para o mais antigo."""
    por_eleicao: dict[int, list[ResultadoDemonstracao]] = defaultdict(list)
    for resultado in repositorio.listar(sessao):
        if resultado.ano in ANOS_HISTORICO:
            por_eleicao[resultado.eleicao_id].append(resultado)

    historico = []
    for _, resultados in sorted(
        por_eleicao.items(),
        key=lambda item: (item[1][0].ano, item[0]),
        reverse=True,
    ):
        validos = {resultado.votos_validos for resultado in resultados}
        participacoes = {
            float(resultado.participacao_pct) for resultado in resultados
        }
        if len(validos) != 1 or len(participacoes) != 1:
            raise ValueError(
                f"Dados sintéticos inconsistentes na eleição {resultados[0].eleicao_id}."
            )

        historico.append(
            EleicaoHistoricoDemonstracao(
                ano=resultados[0].ano,
                votos_validos=validos.pop(),
                participacao_pct=participacoes.pop(),
                listas=[
                    ListaHistoricoDemonstracao(
                        nome=resultado.lista,
                        votos=resultado.votos_lista,
                    )
                    for resultado in sorted(resultados, key=lambda linha: linha.lista)
                ],
            )
        )
    return historico
