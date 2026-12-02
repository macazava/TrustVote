"""Segredos da API (assinatura dos tokens e selo dos votos) sem nada no repositório.

Ordem: variável de ambiente (JWT_SECRET / VOTO_HMAC_SECRET) → ficheiro na pasta
SEGREDOS_DIR (no Docker é o volume `segredos`, partilhado pelas duas instâncias).
Se o ficheiro ainda não existir, a primeira instância a arrancar cria-o com um valor
aleatório; a criação é exclusiva (O_EXCL), por isso as duas ficam com o mesmo valor.

O valor JWT_PUBLICO esteve no repositório: quem o conhecesse podia forjar tokens de
administrador. Nunca é aceite, nem vindo de um .env antigo.
"""

import os
import secrets
import time
from collections.abc import Callable
from pathlib import Path

PASTA = Path(os.getenv("SEGREDOS_DIR", "/segredos"))
JWT_PUBLICO = "trustvote-segredo-local-desenvolvimento"
MINIMO_CARACTERES = 16


def da_variavel(nome: str) -> str | None:
    """Valor da variável de ambiente, ignorando o vazio e o segredo público antigo."""
    valor = os.getenv(nome, "").strip()
    return valor if valor and valor != JWT_PUBLICO else None


def ler_ou_criar(nome: str, gerar: Callable[[], str]) -> str:
    """Lê PASTA/nome; se não existir, cria-o com gerar() (só uma instância o faz)."""
    caminho = PASTA / nome
    try:
        descritor = os.open(caminho, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
    except FileExistsError:
        # Outra instância está a criá-lo: espera que o valor apareça.
        for _ in range(100):
            valor = caminho.read_text(encoding="utf-8").strip()
            if valor:
                return valor
            time.sleep(0.1)
        raise RuntimeError(f"O segredo {caminho} existe mas está vazio: apague-o e reinicie a API.")
    except (FileNotFoundError, PermissionError) as erro:
        raise RuntimeError(
            f"Sem {nome.upper()} no ambiente e sem acesso à pasta de segredos {PASTA}. "
            "Fora do Docker, apague o Backend/.env e corra `python main.py` com o Docker ligado."
        ) from erro

    with os.fdopen(descritor, "w", encoding="utf-8") as ficheiro:
        try:
            valor = gerar()
            ficheiro.write(valor)
        except BaseException:
            # Não deixar um ficheiro vazio que bloqueava os arranques seguintes.
            caminho.unlink(missing_ok=True)
            raise
    return valor


def jwt() -> str:
    """Segredo que assina os tokens."""
    valor = da_variavel("JWT_SECRET") or ler_ou_criar("jwt", lambda: secrets.token_urlsafe(48))
    if len(valor) < MINIMO_CARACTERES:
        raise RuntimeError(f"O JWT_SECRET tem de ter pelo menos {MINIMO_CARACTERES} caracteres.")
    return valor
