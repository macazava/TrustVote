-- Apenas para a base local de demonstração. Nunca inserir estes registos em eleicao/voto.
INSERT INTO ia_demo_resultado (
    idr_eleicao, idr_ano, idr_lista, idr_votos_lista,
    idr_votos_validos, idr_participacao_pct
) VALUES
    (1, 2021, 'Lista A', 420, 1000, 48.00),
    (1, 2021, 'Lista B', 350, 1000, 48.00),
    (1, 2021, 'Lista C', 230, 1000, 48.00),
    (2, 2022, 'Lista A', 395, 1100, 51.50),
    (2, 2022, 'Lista B', 420, 1100, 51.50),
    (2, 2022, 'Lista C', 285, 1100, 51.50),
    (3, 2023, 'Lista A', 390, 1200, 55.00),
    (3, 2023, 'Lista B', 370, 1200, 55.00),
    (3, 2023, 'Lista C', 440, 1200, 55.00),
    (4, 2024, 'Lista A', 450, 1260, 57.00),
    (4, 2024, 'Lista B', 430, 1260, 57.00),
    (4, 2024, 'Lista C', 380, 1260, 57.00),
    (5, 2025, 'Lista A', 510, 1350, 60.00),
    (5, 2025, 'Lista B', 450, 1350, 60.00),
    (5, 2025, 'Lista C', 390, 1350, 60.00),
    (6, 2026, 'Lista A', 530, 1400, 62.00),
    (6, 2026, 'Lista B', 470, 1400, 62.00),
    (6, 2026, 'Lista C', 400, 1400, 62.00),
    (7, 2027, 'Lista A', 560, 1450, 64.00),
    (7, 2027, 'Lista B', 480, 1450, 64.00),
    (7, 2027, 'Lista C', 410, 1450, 64.00),
    (8, 2028, 'Lista A', 585, 1500, 66.00),
    (8, 2028, 'Lista B', 500, 1500, 66.00),
    (8, 2028, 'Lista C', 415, 1500, 66.00)
ON CONFLICT (idr_eleicao, idr_lista) DO UPDATE SET
    idr_ano = EXCLUDED.idr_ano,
    idr_votos_lista = EXCLUDED.idr_votos_lista,
    idr_votos_validos = EXCLUDED.idr_votos_validos,
    idr_participacao_pct = EXCLUDED.idr_participacao_pct;
