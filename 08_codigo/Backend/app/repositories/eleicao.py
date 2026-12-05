"""Acesso à tabela de eleições."""

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.eleicao import Eleicao


def criar(
    sessao: Session,
    titulo: str,
    descricao: str | None,
    criador_id: int,
    quorum: float = 0,
    encerramento_automatico: bool = True,
) -> Eleicao:
    eleicao = Eleicao(
        titulo=titulo,
        descricao=descricao,
        criador_id=criador_id,
        quorum=quorum,
        encerramento_automatico=encerramento_automatico,
    )
    sessao.add(eleicao)
    sessao.commit()
    sessao.refresh(eleicao)
    return eleicao


def obter_por_id(sessao: Session, eleicao_id: int) -> Eleicao | None:
    return sessao.get(Eleicao, eleicao_id)


def listar(
    sessao: Session, estado: str | None = None, limite: int = 100
) -> list[Eleicao]:
    consulta = select(Eleicao)
    if estado is not None:
        consulta = consulta.where(Eleicao.estado == estado)
    return list(sessao.scalars(consulta.order_by(Eleicao.id).limit(limite)))


def listar_publicadas(
    sessao: Session, estado: str | None = None, limite: int = 100
) -> list[Eleicao]:
    """Eleições visíveis a qualquer eleitor: todas menos as que estão em rascunho."""
    consulta = select(Eleicao).where(Eleicao.estado != "rascunho")
    if estado is not None:
        consulta = consulta.where(Eleicao.estado == estado)
    return list(sessao.scalars(consulta.order_by(Eleicao.id).limit(limite)))
