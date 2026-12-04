"""Leitura do conjunto sintético isolado para a demonstração da previsão."""

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.previsao_demo import ResultadoDemonstracao


def listar(sessao: Session) -> list[ResultadoDemonstracao]:
    return list(
        sessao.scalars(
            select(ResultadoDemonstracao).order_by(
                ResultadoDemonstracao.ano,
                ResultadoDemonstracao.eleicao_id,
                ResultadoDemonstracao.lista,
            )
        )
    )
