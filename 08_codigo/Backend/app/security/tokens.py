"""Tokens de acesso: criação e leitura (JWT assinado com HS256).

O segredo vem de JWT_SECRET ou, sem ela, do volume de segredos, onde é gerado
uma vez ao acaso (app/security/segredos.py). Um segredo conhecido permitiria forjar
tokens, por isso o valor que esteve no repositório nunca é aceite.

Cada token tem um `jti` aleatório; o logout guarda-o no Redis até o token
expirar (app/cache.py), para deixar de ser aceite.
"""

import os
import secrets
from datetime import datetime, timedelta, timezone

import jwt
from dotenv import load_dotenv

from app.models.utilizador import Utilizador

load_dotenv()

from app.security import segredos  # noqa: E402 (depois do load_dotenv: lê o .env local)

ALGORITMO = "HS256"
SEGREDO = segredos.jwt()
MINUTOS_VALIDADE = int(os.getenv("JWT_MINUTOS_VALIDADE", "60"))


class TokenInvalidoError(Exception):
    """O token falta, expirou ou tem uma assinatura inválida."""


def criar_token(utilizador: Utilizador) -> str:
    """Devolve um token que identifica o utilizador durante MINUTOS_VALIDADE."""
    agora = datetime.now(timezone.utc)
    conteudo = {
        "sub": str(utilizador.id),
        "nome_utilizador": utilizador.nome_utilizador,
        "perfil": utilizador.perfil,
        "iat": agora,
        "exp": agora + timedelta(minutes=MINUTOS_VALIDADE),
        "jti": secrets.token_hex(16),
    }
    return jwt.encode(conteudo, SEGREDO, algorithm=ALGORITMO)


def ler_token(token: str) -> dict:
    """Valida o token e devolve o seu conteúdo."""
    try:
        return jwt.decode(token, SEGREDO, algorithms=[ALGORITMO])
    except jwt.PyJWTError as erro:
        raise TokenInvalidoError("Token inválido ou expirado.") from erro


def segundos_restantes(conteudo: dict) -> int:
    """Quanto falta para o token expirar (usado para o guardar como revogado)."""
    return max(0, int(conteudo["exp"] - datetime.now(timezone.utc).timestamp()))
