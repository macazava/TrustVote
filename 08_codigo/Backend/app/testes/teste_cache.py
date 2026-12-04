"""Testes de comportamento seguro quando o Redis não está disponível."""

import asyncio
import unittest
from unittest.mock import Mock, patch

import redis
from fastapi import FastAPI
from starlette.requests import Request

from app import cache
from app.erros import DependenciaIndisponivelError, registar_tratadores


class TestCacheAutenticacao(unittest.TestCase):
    def test_autenticacao_falha_se_redis_nao_estiver_configurado(self):
        with patch.object(cache, "_cliente", None):
            with self.assertRaises(DependenciaIndisponivelError):
                cache.token_revogado("token-id")

    def test_autenticacao_falha_se_redis_estiver_indisponivel(self):
        cliente = Mock()
        cliente.exists.side_effect = redis.ConnectionError("indisponível")

        with (
            patch.object(cache, "_cliente", cliente),
            patch.object(cache, "_marcar_em_baixo"),
        ):
            with self.assertRaises(DependenciaIndisponivelError):
                cache.token_revogado("token-id")

    def test_cache_opcional_mantem_valor_degradado(self):
        with patch.object(cache, "_cliente", None):
            self.assertIsNone(cache.obter_json("previsao"))

    def test_dependencia_indisponivel_responde_503(self):
        app = FastAPI()
        registar_tratadores(app)

        @app.get("/protegido")
        def protegido():
            raise DependenciaIndisponivelError("Redis indisponível.")

        handler = app.exception_handlers[DependenciaIndisponivelError]
        pedido = Request(
            {
                "type": "http",
                "method": "GET",
                "path": "/protegido",
                "headers": [],
                "query_string": b"",
                "server": ("test", 80),
                "client": ("test", 1),
                "scheme": "http",
                "http_version": "1.1",
            }
        )
        resposta = asyncio.run(
            handler(pedido, DependenciaIndisponivelError("Redis indisponível."))
        )

        self.assertEqual(resposta.status_code, 503)
        self.assertIn("Redis indisponível.", resposta.body.decode())


if __name__ == "__main__":
    unittest.main()
