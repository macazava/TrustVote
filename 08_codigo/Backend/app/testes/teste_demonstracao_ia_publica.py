"""Teste da rota pública de demonstração de IA, sem credenciais."""

import unittest
from unittest.mock import patch

from app.routers.votacao_routers import (
    obter_demonstracao_ia_publica,
    votacao_routers,
)
from app.schemas.previsao import PrevisaoEleicaoResposta
from app.security.dependencias import exigir_administrador
from app.services import previsao


class TestDemonstracaoIAPublica(unittest.TestCase):
    def test_rota_publica_nao_exige_administrador_e_usa_dados_sinteticos(self):
        rota = next(
            rota
            for rota in votacao_routers.routes
            if rota.path == "/publico/ia-demonstracao"
        )
        dependencias = {
            dependencia.call for dependencia in rota.dependant.dependencies
        }
        self.assertNotIn(exigir_administrador, dependencias)

        resposta = PrevisaoEleicaoResposta(
            disponivel=False,
            eleicoes_analisadas=0,
            aviso="Demonstração sintética de teste.",
        )
        with patch.object(
            previsao, "obter_previsao_demonstracao", return_value=resposta
        ) as obter_demonstracao:
            resposta_rota = obter_demonstracao_ia_publica(sessao=None)

        obter_demonstracao.assert_called_once_with(None)
        self.assertEqual(resposta_rota.origem_dados, "sinteticos")


if __name__ == "__main__":
    unittest.main()
