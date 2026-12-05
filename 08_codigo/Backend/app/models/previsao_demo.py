"""Resultado sintético isolado, usado apenas para demonstrar a integração da IA."""

from decimal import Decimal

from sqlalchemy import Integer, Numeric, SmallInteger, String
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class ResultadoDemonstracao(Base):
    __tablename__ = "ia_demo_resultado"

    eleicao_id: Mapped[int] = mapped_column(
        "idr_eleicao", SmallInteger, primary_key=True
    )
    ano: Mapped[int] = mapped_column("idr_ano", SmallInteger)
    lista: Mapped[str] = mapped_column(
        "idr_lista", String(100), primary_key=True
    )
    votos_lista: Mapped[int] = mapped_column("idr_votos_lista", Integer)
    votos_validos: Mapped[int] = mapped_column("idr_votos_validos", Integer)
    participacao_pct: Mapped[Decimal] = mapped_column(
        "idr_participacao_pct", Numeric(5, 2)
    )
