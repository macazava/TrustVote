"""Testes do comportamento da previsão com histórico eleitoral limitado."""

import unittest
from types import SimpleNamespace
from unittest.mock import patch

import numpy as np

from app.schemas.previsao import PrevisaoEleicaoResposta
from app.services import previsao


def _criar_eleicoes(total: int) -> list[previsao._EleicaoAgregada]:
    eleicoes = []
    for indice in range(1, total + 1):
        votos_validos = 1000 + indice * 100
        percentagem_a = 60.0 - indice
        percentagem_b = 40.0 + indice
        eleicoes.append(
            previsao._EleicaoAgregada(
                eleicao_id=indice,
                titulo=f"Eleição {indice}",
                ano=2020 + indice,
                participacao_pct=40.0 + indice,
                votos_validos=votos_validos,
                listas=[
                    previsao._ResultadoLista(
                        "Lista A",
                        percentagem_a,
                        round(votos_validos * percentagem_a / 100),
                    ),
                    previsao._ResultadoLista(
                        "Lista B",
                        percentagem_b,
                        round(votos_validos * percentagem_b / 100),
                    ),
                ],
            )
        )
    return eleicoes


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
        self.assertEqual(len(resposta.historico_sintetico), 7)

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
        self.assertEqual(len(resposta.validacao.detalhes_cronologicos), 6)
        self.assertEqual(
            [fold.ano_testado for fold in resposta.validacao.detalhes_cronologicos],
            [2023, 2024, 2025, 2026, 2027, 2028],
        )
        self.assertTrue(
            all(
                sum(lista.percentagem_prevista for lista in fold.listas) == 100
                for fold in resposta.validacao.detalhes_cronologicos
            )
        )
        self.assertEqual(len(resposta.historico_sintetico), 8)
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
                (2, 1100, 51.5, (395, 420, 285)),
                (3, 1200, 55.0, (390, 370, 440)),
                (4, 1260, 57.0, (450, 430, 380)),
                (5, 1350, 60.0, (430, 500, 420)),
                (6, 1400, 62.0, (450, 430, 520)),
                (7, 1450, 64.0, (520, 500, 430)),
                (8, 1500, 66.0, (480, 600, 420)),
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
        vencedoras = [
            max(eleicao.listas, key=lambda lista: lista.votos).lista
            for eleicao in resposta.historico_sintetico
        ]
        self.assertEqual(
            vencedoras,
            [
                "Lista A",
                "Lista B",
                "Lista C",
                "Lista A",
                "Lista B",
                "Lista C",
                "Lista A",
                "Lista B",
            ],
        )


if __name__ == "__main__":
    unittest.main()
