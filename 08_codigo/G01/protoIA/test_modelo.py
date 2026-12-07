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
        # Executado uma vez para a classe; evita reler o CSV em cada teste.
        cls.resultados = carregar_resultados()
        # Cada item é (id da eleição, resultados dessa eleição), por ordem de ano.
        cls.eleicoes = agrupar_por_eleicao(cls.resultados)

    def test_csv_usa_o_conjunto_sintetico_do_backend(self):
        # Garante que o CSV contém os oito anos de dados necessários ao protótipo.
        self.assertEqual(
            [eleicao[1][0].ano for eleicao in self.eleicoes],
            list(range(2021, 2029)),
        )
        # Um conjunto de valores facilita confirmar listas presentes sem duplicados.
        self.assertEqual(
            {resultado.lista for resultado in self.resultados},
            {"Lista A", "Lista B", "Lista C"},
        )
        # A previsão demonstrativa não deve incluir dados reais nem misturados.
        self.assertTrue(
            all(resultado.origem == "sintetico" for resultado in self.resultados)
        )

    def test_amostras_reproduzem_as_seis_caracteristicas_do_backend(self):
        # "caracteristicas" são as entradas do modelo; "alvos" são percentagens reais.
        # "indices" identifica a eleição a que pertence cada amostra.
        caracteristicas, alvos, indices = criar_amostras(self.eleicoes)

        # Há 7 transições de ano (2021->2022 ... 2027->2028), com 3 listas cada.
        self.assertEqual(len(caracteristicas), 21)
        # Entradas, alvos e índices devem manter correspondência posição a posição.
        self.assertEqual(len(alvos), 21)
        self.assertEqual(len(indices), 21)
        # Ordem: percentagem anterior, lista nova, participação,
        # número de listas atual, número anterior, intervalo entre anos.
        self.assertEqual(len(caracteristicas[0]), 6)
        # Compara a primeira linha com os valores esperados para a Lista A em 2022.
        self.assertEqual(
            caracteristicas[0],
            [42.0, 0.0, 48.0, 3.0, 3.0, 1.0],
        )
        # O alvo é a percentagem real: 395 votos de um total de 1100 válidos.
        self.assertAlmostEqual(alvos[0], 395 / 1100 * 100)

    def test_previsao_repete_as_metricas_e_o_periodo_de_validacao_do_backend(self):
        # "previsao" contém as previsões futuras e os resultados da validação.
        previsao = calcular_previsao(self.resultados)

        # Os anos anteriores servem para iniciar o treino; os seguintes são testados
        # em sequência, sem usar informação de eleições futuras.
        self.assertEqual(
            [fold.ano_testado for fold in previsao.folds],
            [2023, 2024, 2025, 2026, 2027, 2028],
        )
        # Confirma que o erro e a margem calculados continuam iguais aos esperados.
        self.assertAlmostEqual(previsao.mae, 3.35, places=2)
        self.assertAlmostEqual(previsao.rmse, 3.81, places=2)
        self.assertAlmostEqual(previsao.intervalo_95_pp, 7.47, places=2)
        # As percentagens previstas representam a distribuição total dos votos.
        self.assertAlmostEqual(
            sum(percentagem for _, percentagem in previsao.previsoes),
            100.0,
            places=2,
        )
        # Participação é uma percentagem, por isso tem de ficar entre 0 e 100.
        self.assertGreaterEqual(previsao.participacao_pct, 0)
        self.assertLessEqual(previsao.participacao_pct, 100)
        # Uma contagem de votos não pode ser negativa.
        self.assertGreaterEqual(previsao.votos_validos, 0)


if __name__ == "__main__":
    unittest.main()
