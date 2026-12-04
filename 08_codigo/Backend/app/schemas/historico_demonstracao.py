"""Esquemas do histórico eleitoral sintético de demonstração."""

from typing import Literal

from pydantic import BaseModel


class ListaHistoricoDemonstracao(BaseModel):
    nome: str
    votos: int


class EleicaoHistoricoDemonstracao(BaseModel):
    origem_dados: Literal["sinteticos"] = "sinteticos"
    ano: int
    votos_validos: int
    participacao_pct: float
    listas: list[ListaHistoricoDemonstracao]
