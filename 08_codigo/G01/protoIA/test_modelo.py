"""Testes da reprodução independente do modelo de previsão do Backend."""

import unittest

from dados import carregar_resultados
from modelo import (
    agrupar_por_eleicao,
    calcular_previsao,
    criar_amostras,
)


# PARTE DO ROMULO - testes automatizados do protótipo
class TestModeloProtoIA(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.resultados = carregar_resultados()
        cls.eleicoes = agrupar_por_eleicao(cls.resultados)

    def test_csv_usa_o_conjunto_sintetico_do_backend(self):
        self.assertEqual(
            [eleicao[1][0].ano for eleicao in self.eleicoes],
            list(range(2021, 2029)),
        )
        self.assertEqual(
            {resultado.lista for resultado in self.resultados},
            {"Lista A", "Lista B", "Lista C"},
        )
        self.assertTrue(
            all(resultado.origem == "sintetico" for resultado in self.resultados)
        )

    def test_amostras_reproduzem_as_seis_caracteristicas_do_backend(self):
        caracteristicas, alvos, indices = criar_amostras(self.eleicoes)

        self.assertEqual(len(caracteristicas), 21)
        self.assertEqual(len(alvos), 21)
        self.assertEqual(len(indices), 21)
        self.assertEqual(len(caracteristicas[0]), 6)
        self.assertEqual(
            caracteristicas[0],
            [42.0, 0.0, 48.0, 3.0, 3.0, 1.0],
        )
        self.assertAlmostEqual(alvos[0], 395 / 1100 * 100)

    def test_previsao_repete_as_metricas_e_o_periodo_de_validacao_do_backend(self):
        previsao = calcular_previsao(self.resultados)

        self.assertEqual(
            [fold.ano_testado for fold in previsao.folds],
            [2023, 2024, 2025, 2026, 2027, 2028],
        )
        self.assertAlmostEqual(previsao.mae, 3.35, places=2)
        self.assertAlmostEqual(previsao.rmse, 3.81, places=2)
        self.assertAlmostEqual(previsao.intervalo_95_pp, 7.47, places=2)
        self.assertAlmostEqual(
            sum(percentagem for _, percentagem in previsao.previsoes),
            100.0,
            places=2,
        )
        self.assertGreaterEqual(previsao.participacao_pct, 0)
        self.assertLessEqual(previsao.participacao_pct, 100)
        self.assertGreaterEqual(previsao.votos_validos, 0)


if __name__ == "__main__":
    unittest.main()
