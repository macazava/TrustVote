# Protótipo IA — regressão linear do TrustVote

Este diretório contém uma versão de linha de comandos, independente da API, que
reproduz a lógica de previsão do Backend. Serve para estudar e defender o modelo
sem executar a aplicação web.

## Dados

`dados.csv` contém os mesmos resultados sintéticos de 2021–2028 usados pela
tabela `ia_demo_resultado` do Backend. As listas são Lista A, Lista B e Lista C.
O CSV é uma cópia para permitir executar o protótipo sem ligação à base de
dados; se os valores no Backend mudarem, esta cópia deve ser atualizada também.

Todos os valores são fictícios e destinam-se apenas a testes. Os anos 2026–2028
também são parte do conjunto sintético; não representam resultados reais nem
previsões de eleições reais.

## Executar no Windows

A partir da raiz `08_codigo`:

```powershell
Set-Location .\G01\G01\protoIA
python -m pip install -r requirements.txt
python dados.py
python modelo.py
python -m unittest -v test_modelo.py
```

O protótipo usa NumPy, tal como o Backend, e não usa scikit-learn. O Backend
continua a ler os dados da base de dados; este protótipo lê o CSV local.

## Como funciona

1. Cada linha do CSV representa uma lista numa eleição. A percentagem é
   calculada como `votos_lista / votos_validos * 100`.
2. O treino cria exemplos com pares de eleições consecutivas. Para cada lista,
   usa seis características: percentagem anterior, indicador de lista nova,
   participação anterior, número de listas atual e anterior e intervalo em
   anos. O alvo é a percentagem de votos da lista na eleição seguinte.
3. A regressão linear ajusta os coeficientes por mínimos quadrados com
   intercepto, usando `numpy.linalg.lstsq`.
4. A validação é cronológica: treina apenas com eleições anteriores e testa na
   eleição seguinte. Com os oito anos disponíveis, são testados 2023–2028.
5. Depois da validação, o modelo é treinado novamente com todos os dados para
   estimar a eleição seguinte, assumindo que concorrem as mesmas listas.
   As percentagens são normalizadas para somarem 100%.
6. Participação e votos válidos são estimados por regressões lineares separadas
   em função da ordem temporal das eleições.

O erro é apresentado em pontos percentuais (p.p.). A margem aproximada a 95%
resume a dispersão dos erros da validação; não é uma garantia estatística de
que o intervalo contenha o resultado de uma eleição real.

## Relação com o Backend

`modelo.py` espelha o algoritmo de
`Backend/app/services/previsao.py`: mesmas seis características, regressão por
mínimos quadrados, validação cronológica, normalização das percentagens e
estimativas separadas para participação e votos válidos. O teste
`test_modelo.py` verifica os anos e as métricas esperadas para este conjunto.

O protótipo não é importado pelo Backend nem altera o funcionamento do site.
