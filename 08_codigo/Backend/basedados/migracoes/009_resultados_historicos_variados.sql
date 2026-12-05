UPDATE ia_demo_resultado
SET idr_votos_lista = CASE
    WHEN idr_ano = 2022 AND idr_lista = 'Lista A' THEN 395
    WHEN idr_ano = 2022 AND idr_lista = 'Lista B' THEN 420
    WHEN idr_ano = 2022 AND idr_lista = 'Lista C' THEN 285
    WHEN idr_ano = 2023 AND idr_lista = 'Lista A' THEN 390
    WHEN idr_ano = 2023 AND idr_lista = 'Lista B' THEN 370
    WHEN idr_ano = 2023 AND idr_lista = 'Lista C' THEN 440
    WHEN idr_ano = 2024 AND idr_lista = 'Lista A' THEN 450
    WHEN idr_ano = 2024 AND idr_lista = 'Lista B' THEN 430
    WHEN idr_ano = 2024 AND idr_lista = 'Lista C' THEN 380
    ELSE idr_votos_lista
END
WHERE idr_ano IN (2022, 2023, 2024);
