"""Esquemas da previsão de resultados eleitorais (IA)."""

from typing import Literal

from pydantic import BaseModel, Field


class ListaPrevista(BaseModel):
    lista: str
    percentagem_prevista: float
    percentagem_anterior: float | None = None
    intervalo_95_min: float | None = None
    intervalo_95_max: float | None = None


class ListaHistoricoSintetico(BaseModel):
    lista: str
    votos: int
    percentagem: float


class EleicaoHistoricoSintetico(BaseModel):
    ano: int
    participacao_pct: float
    votos_validos: int
    listas: list[ListaHistoricoSintetico]


class ListaValidacaoCronologica(BaseModel):
    lista: str
    percentagem_prevista: float
    percentagem_observada: float
    erro_pp: float


class FoldValidacaoCronologica(BaseModel):
    ano_treino_ate: int
    ano_testado: int
    erro_medio_abs: float
    rmse: float
    listas: list[ListaValidacaoCronologica]


class ValidacaoModelo(BaseModel):
    folds_cronologicos: int
    mae: float
    rmse: float
    intervalo_95_pp: float
    detalhes_cronologicos: list[FoldValidacaoCronologica] = Field(default_factory=list)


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
    historico_sintetico: list[EleicaoHistoricoSintetico] = Field(default_factory=list)
