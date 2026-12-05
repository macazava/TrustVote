CREATE TABLE ia_demo_resultado (
    idr_eleicao SMALLINT NOT NULL,
    idr_ano SMALLINT NOT NULL,
    idr_lista VARCHAR(100) NOT NULL,
    idr_votos_lista INTEGER NOT NULL,
    idr_votos_validos INTEGER NOT NULL,
    idr_participacao_pct NUMERIC(5, 2) NOT NULL,
    PRIMARY KEY (idr_eleicao, idr_lista),
    CONSTRAINT idr_ck_votos_lista CHECK (
        idr_votos_lista >= 0 AND idr_votos_lista <= idr_votos_validos
    ),
    CONSTRAINT idr_ck_votos_validos CHECK (idr_votos_validos > 0),
    CONSTRAINT idr_ck_participacao CHECK (
        idr_participacao_pct BETWEEN 0 AND 100
    )
);
