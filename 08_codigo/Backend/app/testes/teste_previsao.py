"""Testes do comportamento da previsão com histórico eleitoral limitado."""

import unittest
from types import SimpleNamespace
from unittest.mock import patch

import numpy as np

from app.schemas.previsao import PrevisaoEleicaoResposta
from app.services import previsao


def _criar_eleicoes(total: int) -> list[previsao._EleicaoAgregada]:
    return [
        previsao._EleicaoAgregada(
            eleicao_id=indice,
            titulo=f"Eleição {indice}",
            ano=2020 + indice,
            participacao_pct=40.0 + indice,
            votos_validos=1000 + indice * 100,
            listas=[
                previsao._ResultadoLista("Lista A", 60.0 - indice),
                previsao._ResultadoLista("Lista B", 40.0 + indice),
            ],
        )
        for indice in range(1, total + 1)
    ]


class TestPrevisaoComHistoricoLimitado(unittest.TestCase):
    def test_sete_eleicoes_nao_geram_previsao(self):
        with patch.object(
            previsao, "_extrair_eleicoes_demonstracao", return_value=_criar_eleicoes(7)
        ):
            resposta = previsao.obter_previsao_proxima(None)

        self.assertIsInstance(resposta, PrevisaoEleicaoResposta)
        self.assertFalse(resposta.disponivel)
        self.assertEqual(resposta.eleicoes_analisadas, 7)
        self.assertEqual(resposta.minimo_eleicoes, 8)
        self.assertIn("Sintéticas", resposta.aviso.replace("sintéticas", "Sintéticas"))

    def test_oito_eleicoes_geram_estimativa_com_metricas(self):
        class ModeloFalso:
            def fit(self, caracteristicas, alvos):
                return self

            def predict(self, caracteristicas):
                return np.ones(len(caracteristicas), dtype=float)

        with (
            patch.object(
                previsao, "_extrair_eleicoes_demonstracao", return_value=_criar_eleicoes(8)
            ),
            patch.object(previsao.cache, "obter_json", return_value=None),
            patch.object(previsao.cache, "guardar_json"),
            patch.object(previsao, "_RegressaoLinear", ModeloFalso),
        ):
            resposta = previsao.obter_previsao_demonstracao(None)

        self.assertTrue(resposta.disponivel)
        self.assertEqual(resposta.eleicoes_analisadas, 8)
        self.assertEqual(resposta.origem_dados, "sinteticos")
        self.assertIn("SINTÉTICA", resposta.aviso)
        self.assertIsNotNone(resposta.rmse)
        self.assertIsNotNone(resposta.validacao)
        self.assertIsNotNone(resposta.versao_dados)
        self.assertAlmostEqual(
            sum(item.percentagem_prevista for item in resposta.previsoes), 100.0
        )

    def test_demonstracao_usa_tabela_sintetica_isolada(self):
        linhas = [
            SimpleNamespace(
                eleicao_id=eleicao,
                ano=2020 + eleicao,
                lista=lista,
                votos_lista=votos,
                votos_validos=total,
                participacao_pct=participacao,
            )
            for eleicao, total, participacao, votos_por_lista in [
                (1, 1000, 48.0, (420, 350, 230)),
                (2, 1100, 51.5, (455, 370, 275)),
                (3, 1200, 55.0, (440, 430, 330)),
                (4, 1260, 57.0, (480, 420, 360)),
                (5, 1350, 60.0, (510, 450, 390)),
                (6, 1400, 62.0, (530, 470, 400)),
                (7, 1450, 64.0, (560, 480, 410)),
                (8, 1500, 66.0, (585, 500, 415)),
            ]
            for lista, votos in zip(
                ("Lista A", "Lista B", "Lista C"),
                votos_por_lista,
            )
        ]

        class ModeloFalso:
            def fit(self, caracteristicas, alvos):
                return self

            def predict(self, caracteristicas):
                return np.ones(len(caracteristicas), dtype=float)

        with (
            patch.object(
                previsao.repositorio_previsao_demo,
                "listar",
                return_value=linhas,
            ),
            patch.object(previsao.cache, "obter_json", return_value=None),
            patch.object(previsao.cache, "guardar_json"),
            patch.object(previsao, "_RegressaoLinear", ModeloFalso),
        ):
            resposta = previsao.obter_previsao_demonstracao(None)

        self.assertTrue(resposta.disponivel)
        self.assertEqual(resposta.origem_dados, "sinteticos")
        self.assertIn("DEMONSTRAÇÃO", resposta.aviso)
        self.assertEqual(len(resposta.previsoes), 3)
        self.assertEqual(
            {item.lista for item in resposta.previsoes},
            {"Lista A", "Lista B", "Lista C"},
        )


if __name__ == "__main__":
    unittest.main()
