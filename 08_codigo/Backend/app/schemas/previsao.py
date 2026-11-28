"""Esquemas da previsão de resultados eleitorais (IA)."""

from pydantic import BaseModel


class ListaPrevista(BaseModel):
    lista: str
    percentagem_prevista: float
    percentagem_anterior: float | None = None


class PrevisaoEleicaoResposta(BaseModel):
    disponivel: bool
    eleicoes_analisadas: int
    minimo_eleicoes: int = 3
    aviso: str | None = None
    erro_medio_abs: float | None = None
    eleicao_base_id: int | None = None
    eleicao_base_titulo: str | None = None
    previsoes: list[ListaPrevista] = []
