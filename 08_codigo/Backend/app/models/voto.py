"""Modelo SQLAlchemy do voto: EM QUEM se votou, sem dizer quem votou.

Tabela `voto` do trustvote.sql. Não tem ligação ao utilizador nem data, e o id é
um UUID aleatório, para não ser possível cruzar votos com participações.
"""

import uuid

from sqlalchemy import BigInteger, CHAR, Uuid
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class Voto(Base):
    __tablename__ = "voto"

    id: Mapped[uuid.UUID] = mapped_column(
        "vot_id", Uuid, primary_key=True, default=uuid.uuid4
    )
    ronda_id: Mapped[int] = mapped_column("vot_ron_id", BigInteger)
    # None = voto em branco.
    candidato_id: Mapped[int | None] = mapped_column("vot_cand_id", BigInteger)
    # Valor aleatório de 64 hex que entra no selo HMAC (não é mostrado a ninguém).
    hash: Mapped[str] = mapped_column("vot_hash", CHAR(64))
    # HMAC do voto (ver app/security/integridade.py).
    integridade: Mapped[str | None] = mapped_column("vot_integridade", CHAR(64))
