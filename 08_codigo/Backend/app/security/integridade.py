"""Selo de integridade dos votos (HMAC-SHA256).

O selo junta o id do voto, a ronda, o candidato e um valor aleatório, assinados
com um segredo que só o backend conhece. Quem altere um voto diretamente na BD
(por exemplo, trocar o candidato) ou insira um voto novo não consegue calcular
o selo certo, e o apuramento deixa de contar esse voto.

Segredo do selo (preparar(), chamado no arranque da API):
- VOTO_HMAC_SECRET, se existir;
- senão, derivado do JWT_SECRET do ambiente (é assim desde o início do projeto);
- senão, o ficheiro `voto_hmac` do volume de segredos (app/security/segredos.py),
  gerado ao acaso. Numa BD com votos selados pelo segredo público antigo, esses
  votos são selados de novo com o segredo novo (só os que tinham o selo certo:
  um voto adulterado continua inválido).
"""

import hashlib
import hmac
import secrets
import uuid

from sqlalchemy import text

from app.security import segredos

_segredo: bytes | None = None


def _derivado(segredo_jwt: str) -> str:
    return hmac.new(segredo_jwt.encode(), b"trustvote-voto", hashlib.sha256).hexdigest()


def _calcular(chave: bytes, voto_id, ronda_id: int, candidato_id: int | None, aleatorio: str) -> str:
    mensagem = f"{voto_id}|{ronda_id}|{candidato_id or 'branco'}|{aleatorio}"
    return hmac.new(chave, mensagem.encode(), hashlib.sha256).hexdigest()


def _novo_segredo(engine) -> str:
    """Gera o segredo do selo; volta a selar os votos que usavam o segredo público."""
    novo = secrets.token_hex(32)
    antigo = _derivado(segredos.JWT_PUBLICO).encode()
    with engine.begin() as ligacao:
        votos = ligacao.execute(
            text("SELECT vot_id, vot_ron_id, vot_cand_id, vot_hash, vot_integridade FROM voto")
        ).all()
        for voto_id, ronda_id, candidato_id, aleatorio, selo_atual in votos:
            if selo_atual and hmac.compare_digest(
                _calcular(antigo, voto_id, ronda_id, candidato_id, aleatorio), selo_atual
            ):
                ligacao.execute(
                    text("UPDATE voto SET vot_integridade = :selo WHERE vot_id = :id"),
                    {"selo": _calcular(novo.encode(), voto_id, ronda_id, candidato_id, aleatorio), "id": voto_id},
                )
    return novo


def preparar(engine=None) -> None:
    """Escolhe o segredo do selo (uma vez por processo)."""
    global _segredo
    if _segredo is not None:
        return
    valor = segredos.da_variavel("VOTO_HMAC_SECRET")
    if valor is None and (jwt_ambiente := segredos.da_variavel("JWT_SECRET")):
        valor = _derivado(jwt_ambiente)
    if valor is None:
        if engine is None:
            from app.database import engine
        valor = segredos.ler_ou_criar("voto_hmac", lambda: _novo_segredo(engine))
    _segredo = valor.encode()


def _chave() -> bytes:
    if _segredo is None:
        preparar()
    return _segredo


def selo(voto_id: uuid.UUID, ronda_id: int, candidato_id: int | None, aleatorio: str) -> str:
    return _calcular(_chave(), voto_id, ronda_id, candidato_id, aleatorio)


def selo_valido(voto) -> bool:
    """Diz se o voto (modelo Voto) tem o selo que o backend lhe deu."""
    if not voto.integridade:
        return False
    esperado = selo(voto.id, voto.ronda_id, voto.candidato_id, voto.hash)
    return hmac.compare_digest(esperado, voto.integridade)
