INSERT INTO ia_demo_resultado (
    idr_eleicao, idr_ano, idr_lista, idr_votos_lista,
    idr_votos_validos, idr_participacao_pct
) VALUES
    (1, 2021, 'Lista Aurora',    420, 1000, 48.00),
    (1, 2021, 'Lista Horizonte', 350, 1000, 48.00),
    (1, 2021, 'Lista Raiz',      230, 1000, 48.00),
    (2, 2022, 'Lista Aurora',    455, 1100, 51.50),
    (2, 2022, 'Lista Horizonte', 370, 1100, 51.50),
    (2, 2022, 'Lista Raiz',      275, 1100, 51.50),
    (3, 2023, 'Lista Aurora',    440, 1200, 55.00),
    (3, 2023, 'Lista Horizonte', 430, 1200, 55.00),
    (3, 2023, 'Lista Raiz',      330, 1200, 55.00),
    (4, 2024, 'Lista Aurora',    480, 1260, 57.00),
    (4, 2024, 'Lista Horizonte', 420, 1260, 57.00),
    (4, 2024, 'Lista Raiz',      360, 1260, 57.00),
    (5, 2025, 'Lista Aurora',    510, 1350, 60.00),
    (5, 2025, 'Lista Horizonte', 450, 1350, 60.00),
    (5, 2025, 'Lista Raiz',      390, 1350, 60.00),
    (6, 2026, 'Lista Aurora',    530, 1400, 62.00),
    (6, 2026, 'Lista Horizonte', 470, 1400, 62.00),
    (6, 2026, 'Lista Raiz',      400, 1400, 62.00),
    (7, 2027, 'Lista Aurora',    560, 1450, 64.00),
    (7, 2027, 'Lista Horizonte', 480, 1450, 64.00),
    (7, 2027, 'Lista Raiz',      410, 1450, 64.00),
    (8, 2028, 'Lista Aurora',    585, 1500, 66.00),
    (8, 2028, 'Lista Horizonte', 500, 1500, 66.00),
    (8, 2028, 'Lista Raiz',      415, 1500, 66.00)
ON CONFLICT (idr_eleicao, idr_lista) DO UPDATE SET
    idr_ano = EXCLUDED.idr_ano,
    idr_votos_lista = EXCLUDED.idr_votos_lista,
    idr_votos_validos = EXCLUDED.idr_votos_validos,
    idr_participacao_pct = EXCLUDED.idr_participacao_pct;
