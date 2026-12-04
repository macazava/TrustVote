"""Esquemas da previsão de resultados eleitorais (IA)."""

from typing import Literal

from pydantic import BaseModel


class ListaPrevista(BaseModel):
    lista: str
    percentagem_prevista: float
    percentagem_anterior: float | None = None
    intervalo_95_min: float | None = None
    intervalo_95_max: float | None = None


class ValidacaoModelo(BaseModel):
    folds_cronologicos: int
    mae: float
    rmse: float
    intervalo_95_pp: float


class PrevisaoEleicaoResposta(BaseModel):
    disponivel: bool
    eleicoes_analisadas: int
    minimo_eleicoes: int = 8
    origem_dados: Literal["sinteticos"] = "sinteticos"
    aviso: str | None = None
    erro_medio_abs: float | None = None
    rmse: float | None = None
    intervalo_95_pp: float | None = None
    validacao: ValidacaoModelo | None = None
    versao_modelo: str | None = None
    versao_dados: str | None = None
    periodo_sintetico: str | None = None
    participacao_prevista_pct: float | None = None
    votos_validos_previstos: int | None = None
    eleicao_base_id: int | None = None
    eleicao_base_titulo: str | None = None
    previsoes: list[ListaPrevista] = []
