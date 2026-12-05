UPDATE ia_demo_resultado
SET idr_votos_lista = CASE
    WHEN idr_ano = 2025 AND idr_lista = 'Lista A' THEN 430
    WHEN idr_ano = 2025 AND idr_lista = 'Lista B' THEN 500
    WHEN idr_ano = 2025 AND idr_lista = 'Lista C' THEN 420
    WHEN idr_ano = 2026 AND idr_lista = 'Lista A' THEN 450
    WHEN idr_ano = 2026 AND idr_lista = 'Lista B' THEN 430
    WHEN idr_ano = 2026 AND idr_lista = 'Lista C' THEN 520
    WHEN idr_ano = 2027 AND idr_lista = 'Lista A' THEN 520
    WHEN idr_ano = 2027 AND idr_lista = 'Lista B' THEN 500
    WHEN idr_ano = 2027 AND idr_lista = 'Lista C' THEN 430
    WHEN idr_ano = 2028 AND idr_lista = 'Lista A' THEN 480
    WHEN idr_ano = 2028 AND idr_lista = 'Lista B' THEN 600
    WHEN idr_ano = 2028 AND idr_lista = 'Lista C' THEN 420
    ELSE idr_votos_lista
END
WHERE idr_ano IN (2025, 2026, 2027, 2028);
