-- A funcionalidade de sondagem foi removida (commit 53f26bc). Numa BD criada antes disso
-- as tabelas ainda existem; numa BD nova já não são criadas (IF EXISTS cobre os dois casos).
DROP TABLE IF EXISTS sondagem_resposta;
DROP TABLE IF EXISTS sondagem_participacao;
