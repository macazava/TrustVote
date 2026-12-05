"""Endpoints de IA e previsão eleitoral (apenas administradores)."""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import obter_sessao
from app.schemas.previsao import PrevisaoEleicaoResposta
from app.security.dependencias import auditor_administrador, exigir_administrador
from app.services.auditoria import Auditor
from app.services import previsao as servico

previsao_routers = APIRouter(
    prefix="/ia",
    tags=["ia"],
    dependencies=[Depends(exigir_administrador)],
)


@previsao_routers.get("/previsao-proxima", response_model=PrevisaoEleicaoResposta)
def previsao_proxima_eleicao(
    sessao: Session = Depends(obter_sessao),
    auditar: Auditor = Depends(auditor_administrador),
):
    """Mantém o nome antigo, mas executa apenas dados sintéticos."""
    resposta = servico.obter_previsao_demonstracao(sessao)
    auditar(
        "Previsão IA sintética executada",
        "ia",
        disponivel=resposta.disponivel,
        versao_modelo=resposta.versao_modelo,
        versao_dados=resposta.versao_dados,
        eleicoes_analisadas=resposta.eleicoes_analisadas,
    )
    return resposta


@previsao_routers.get(
    "/previsao-demonstracao", response_model=PrevisaoEleicaoResposta
)
def previsao_demonstracao(
    sessao: Session = Depends(obter_sessao),
    auditar: Auditor = Depends(auditor_administrador),
):
    """Executa a previsão com o conjunto sintético isolado de demonstração."""
    resposta = servico.obter_previsao_demonstracao(sessao)
    auditar(
        "Previsão IA sintética executada",
        "ia",
        disponivel=resposta.disponivel,
        versao_modelo=resposta.versao_modelo,
        versao_dados=resposta.versao_dados,
        eleicoes_analisadas=resposta.eleicoes_analisadas,
    )
    return resposta
