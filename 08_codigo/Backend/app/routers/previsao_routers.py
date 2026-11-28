"""Endpoints de IA e previsão eleitoral (apenas administradores)."""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import obter_sessao
from app.schemas.previsao import PrevisaoEleicaoResposta
from app.security.dependencias import exigir_administrador
from app.services import previsao as servico

previsao_routers = APIRouter(
    prefix="/ia",
    tags=["ia"],
    dependencies=[Depends(exigir_administrador)],
)


@previsao_routers.get("/previsao-proxima", response_model=PrevisaoEleicaoResposta)
def previsao_proxima_eleicao(sessao: Session = Depends(obter_sessao)):
    """Estima a percentagem de votos por lista para a próxima eleição."""
    return servico.obter_previsao_proxima(sessao)
