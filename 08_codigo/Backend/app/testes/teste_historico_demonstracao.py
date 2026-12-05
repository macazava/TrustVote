"""Testes do histórico sintético separado das eleições reais."""

import unittest
from types import SimpleNamespace
from unittest.mock import patch

from app.services import historico_demonstracao


class TestHistoricoDemonstracao(unittest.TestCase):
    def test_devolve_apenas_2021_a_2025_por_ordem_decrescente(self):
        votos_por_ano = {
            2021: (("Lista A", 420), ("Lista B", 350), ("Lista C", 230)),
            2022: (("Lista A", 395), ("Lista B", 420), ("Lista C", 285)),
            2023: (("Lista A", 390), ("Lista B", 370), ("Lista C", 440)),
            2024: (("Lista A", 450), ("Lista B", 430), ("Lista C", 380)),
            2025: (("Lista A", 430), ("Lista B", 500), ("Lista C", 420)),
        }
        votos_validos_por_ano = {
            2021: 1000,
            2022: 1100,
            2023: 1200,
            2024: 1260,
            2025: 1350,
        }
        participacao_por_ano = {
            2021: 48,
            2022: 51.5,
            2023: 55,
            2024: 57,
            2025: 60,
        }
        linhas = [
            SimpleNamespace(
                eleicao_id=ano,
                ano=ano,
                lista=nome,
                votos_lista=votos,
                votos_validos=votos_validos_por_ano.get(ano, 1000),
                participacao_pct=participacao_por_ano.get(ano, 50),
            )
            for ano in (2021, 2022, 2023, 2024, 2025, 2028)
            for nome, votos in votos_por_ano.get(
                ano, (("Lista A", 600), ("Lista B", 400), ("Lista C", 0))
            )
        ]

        with patch.object(
            historico_demonstracao.repositorio, "listar", return_value=linhas
        ):
            historico = historico_demonstracao.obter_historico(None)

        self.assertEqual(
            [eleicao.ano for eleicao in historico], [2025, 2024, 2023, 2022, 2021]
        )
        self.assertEqual(historico[0].origem_dados, "sinteticos")
        self.assertEqual(
            (historico[0].votos_validos, historico[0].participacao_pct),
            (1350, 60),
        )
        self.assertEqual(
            [(lista.nome, lista.votos) for lista in historico[0].listas],
            [("Lista A", 430), ("Lista B", 500), ("Lista C", 420)],
        )
        vencedoras = [
            max(eleicao.listas, key=lambda lista: lista.votos).nome
            for eleicao in historico
        ]
        self.assertEqual(
            vencedoras, ["Lista B", "Lista A", "Lista C", "Lista B", "Lista A"]
        )


if __name__ == "__main__":
    unittest.main()
