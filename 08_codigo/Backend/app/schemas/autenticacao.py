"""Esquemas de validação dos pedidos de autenticação."""

from datetime import datetime

from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, computed_field


# Validação simples, sem dependências extra (o projeto não usa email-validator).
EMAIL_PATTERN = r"^[^@\s]+@[^@\s]+\.[^@\s]+$"
NOME_UTILIZADOR_PATTERN = r"^[A-Za-z0-9_.-]+$"
NUM_ESTUDANTE_PATTERN = r"^[A-Za-z0-9]{4,20}$"


class UtilizadorCriar(BaseModel):
    """Dados recebidos em POST /auth/register."""

    nome_utilizador: str = Field(
        min_length=3, max_length=50, pattern=NOME_UTILIZADOR_PATTERN
    )
    email: str = Field(min_length=5, max_length=255, pattern=EMAIL_PATTERN)
    num_estudante: str = Field(pattern=NUM_ESTUDANTE_PATTERN)
    curso: str = Field(min_length=1, max_length=150, pattern=r"\S")
    password: str = Field(min_length=8, max_length=128)


class UtilizadorResposta(BaseModel):
    """Dados devolvidos pela API; nunca inclui a password nem o seu hash."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    nome_utilizador: str
    email: str
    num_estudante: str
    curso: str | None
    criado_em: datetime


class UtilizadorDetalhe(UtilizadorResposta):
    """Dados da conta usados pelas áreas reservadas do frontend."""

    perfil: str
    ativo: bool
    totp_ativo: bool

    @computed_field
    @property
    def nome(self) -> str:
        return self.nome_utilizador

    @computed_field
    @property
    def data_registo(self) -> datetime:
        return self.criado_em


class UtilizadorAlterar(BaseModel):
    """Dados recebidos em PATCH /utilizadores/{id}."""

    ativo: bool | None = None
    perfil: Literal["eleitor", "administrador"] | None = None


class LoginPedido(BaseModel):
    """Dados recebidos em POST /auth/login."""

    email: str = Field(min_length=5, max_length=255, pattern=EMAIL_PATTERN)
    password: str = Field(min_length=8, max_length=128)
    # Só é pedido a quem tem a autenticação de dois fatores ativa.
    codigo: str | None = Field(default=None, pattern=r"^[0-9]{6}$")


class TokenResposta(BaseModel):
    """Token de acesso devolvido pelo login."""

    access_token: str
    token_type: str = "bearer"
    expires_in: int


class AlterarPassword(BaseModel):
    """Dados recebidos em POST /auth/password."""

    atual: str = Field(min_length=8, max_length=128)
    nova: str = Field(min_length=8, max_length=128)


class PasswordTemporaria(BaseModel):
    """Devolvida uma única vez ao administrador que repôs a palavra-passe."""

    password_temporaria: str


class TotpCodigoPedido(BaseModel):
    """Código de 6 dígitos da aplicação autenticadora."""

    codigo: str = Field(pattern=r"^[0-9]{6}$")


class TotpConfiguracaoResposta(BaseModel):
    """Segredo e URI otpauth:// devolvidos ao iniciar a configuração do TOTP."""

    segredo: str
    uri: str


class TotpEstadoResposta(BaseModel):
    """Estado da autenticação de dois fatores depois de ativar ou desativar."""

    totp_ativo: bool
