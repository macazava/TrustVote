# Protótipo de IA — previsão demonstrativa do TrustVote

Este diretório contém uma reprodução independente, em linha de comandos, da
previsão eleitoral sintética utilizada pelo projeto TrustVote.

O protótipo permite estudar e demonstrar o modelo sem iniciar a API, o frontend
ou a base de dados. **Todos os dados são fictícios** e não devem ser usados para
prever ou interpretar eleições reais.

## Objetivo

Com base em oito eleições sintéticas consecutivas, o protótipo:

- prepara transições cronológicas entre eleições;
- treina uma regressão linear com NumPy;
- valida o modelo sem utilizar dados futuros no treino;
- estima a distribuição de votos para a próxima eleição;
- estima, separadamente, a participação e os votos válidos.

Os resultados e as métricas são exclusivos para demonstração académica e visual.
Não representam opinião pública, intenção de voto ou capacidade preditiva real.

## Ficheiros

| Ficheiro | Responsabilidade |
|---|---|
| `dados.csv` | Histórico sintético de 2021 a 2028, em formato tabular |
| `dados.py` | Carrega e valida o CSV |
| `modelo.py` | Executa a validação cronológica e calcula as previsões |
| `test_modelo.py` | Verifica os dados, as características e as métricas esperadas |
| `requirements.txt` | Dependência Python do protótipo (`NumPy`) |
| `Relatorio_Milestone3_IA_TrustVote.pdf` | Relatório detalhado da Milestone 3 |

## Dados utilizados

`dados.csv` contém três listas fictícias — **Lista A, Lista B e Lista C** — em oito
eleições, identificadas pelos anos de **2021 a 2028**.

Cada linha representa uma lista numa eleição e inclui:

- ano e identificador da eleição;
- nome da lista;
- votos da lista e votos válidos;
- participação em percentagem;
- origem e fonte do registo.

A percentagem de votos de uma lista é calculada como:

```text
votos da lista / votos válidos * 100
```

As verificações de `dados.py` rejeitam valores inválidos, anos inferiores a 1900,
percentagens fora de 0–100%, votos superiores aos votos válidos, listas repetidas
na mesma eleição e resultados que não estejam marcados como `sintetico`.

> `dados.csv` é uma cópia dos dados sintéticos usados pelo Backend. Quando os
> dados da tabela `ia_demo_resultado` forem alterados, esta cópia deverá ser
> atualizada manualmente para manter os dois resultados equivalentes.

## Pré-requisitos

- Windows 10 ou 11;
- Python 3.12 ou superior;
- `pip` disponível no ambiente Python;
- ligação à Internet apenas para instalar o NumPy, caso ainda não esteja instalado.

Não são necessários Docker, PostgreSQL, Redis, FastAPI ou o frontend.

## Instalação e execução

A partir da raiz do projeto `08_codigo`, abra um terminal PowerShell e execute:

```powershell
cd ".\G01\G01\protoIA"
python -m pip install -r requirements.txt
python dados.py
python modelo.py
python -m unittest -v test_modelo.py
```

Também é possível executar os scripts pela raiz do repositório sem alterar o
diretório do terminal:

```powershell
python ".\G01\G01\protoIA\dados.py"
python ".\G01\G01\protoIA\modelo.py"
```

## Comandos disponíveis

| Comando | Resultado |
|---|---|
| `python dados.py` | Lista o número de eleições carregadas e os resultados por ano |
| `python modelo.py` | Executa a validação, apresenta as métricas e calcula a estimativa seguinte |
| `python modelo.py --origem sintetico` | Executa explicitamente para a única origem suportada |
| `python -m unittest -v test_modelo.py` | Executa os três testes automatizados do protótipo |

## Saída esperada

`modelo.py` apresenta:

- o período histórico analisado;
- o número de eleições utilizadas;
- os anos usados em cada passo da validação cronológica;
- MAE e RMSE em pontos percentuais;
- uma margem aproximada de 95%;
- a participação estimada;
- os votos válidos estimados;
- a estimativa percentual de cada lista.

A soma das percentagens previstas é sempre normalizada para 100%. Os valores
negativos são removidos antes desta normalização.

Os resultados esperados para o conjunto atual incluem:

- testes em 2023, 2024, 2025, 2026, 2027 e 2028;
- MAE aproximado de 3,35 pontos percentuais;
- RMSE aproximado de 3,81 pontos percentuais;
- margem aproximada a 95% de ±7,47 pontos percentuais.

## Como funciona o modelo

### 1. Construção das amostras

Para cada par de eleições consecutivas, o protótipo gera uma amostra por cada
lista presente na eleição seguinte. São utilizadas seis características:

| Índice | Característica |
|---|---|
| 1 | Percentagem da lista na eleição anterior |
| 2 | Indicador de lista nova |
| 3 | Participação na eleição anterior |
| 4 | Número de listas na eleição atual |
| 5 | Número de listas na eleição anterior |
| 6 | Intervalo em anos entre as eleições |

O alvo de cada amostra é a percentagem da lista na eleição seguinte. Para uma
lista que não existia na eleição anterior, é usada uma percentagem base igual à
participação média teórica entre todas as listas da eleição anterior.

### 2. Regressão linear

O protótipo implementa uma regressão linear por mínimos quadrados com intercepto,
usando apenas:

```python
numpy.linalg.lstsq(...)
```

Não utiliza `scikit-learn`, embora o cálculo seja equivalente à regressão linear
de mínimos quadrados no contexto deste protótipo.

### 3. Validação cronológica

A validação avança temporalmente e nunca permite que dados futuros sejam usados
no treino:

```text
treino até 2022 -> testar 2023
treino até 2023 -> testar 2024
treino até 2024 -> testar 2025
treino até 2025 -> testar 2026
treino até 2026 -> testar 2027
treino até 2027 -> testar 2028
```

Os erros são medidos em pontos percentuais. São apresentados:

- **MAE**: média do erro absoluto;
- **RMSE**: raiz do erro quadrático médio;
- **Margem aproximada a 95%**: dispersão calculada a partir dos erros.

Esta margem é uma medida aproximada da validação; não constitui um intervalo
estatístico garantido nem deve ser apresentada como certeza para uma eleição real.

### 4. Estimativa seguinte

Depois da validação, o modelo é treinado novamente com todas as oito eleições.
Para prever a próxima eleição, o protótipo assume que:

- concorrem as mesmas listas da última eleição;
- não há novas listas;
- o intervalo temporal é de um ano.

A participação e os votos válidos são estimados por duas regressões lineares
independentes em função do índice temporal das eleições.

## Relação com o Backend

O protótipo reproduz o comportamento de
`Backend/app/services/previsao.py`:

- mesmas seis características;
- mínimos quadrados por NumPy;
- validação cronológica;
- normalização das percentagens;
- estimativa separada de participação e votos válidos.

O protótipo não é importado pelo Backend. Ambos os componentes possuem o
algoritmo duplicado de forma controlada para permitir uma validação independente.
No Backend, os dados são obtidos da tabela sintética isolada
`ia_demo_resultado`, sem utilizar candidatos ou votos reais.

Os testes em `test_modelo.py` garantem que:

- existem oito eleições, de 2021 a 2028;
- existem apenas três listas fictícias;
- todas as linhas têm origem sintética;
- cada amostra possui exatamente seis características;
- a validação testa os seis anos esperados;
- a soma das previsões é 100%;
- as métricas correspondem ao conjunto sintético atual.

## Limitações

- O modelo não usa dados reais;
- o histórico contém apenas oito observações;
- o conjunto sintético pode ser pequeno demais para generalização;
- novas listas são tratadas de forma simplificada;
- não são considerados cenários, sondagens ou fatores externos;
- o modelo assume tendências lineares que podem não refletir comportamentos reais;
- os resultados não podem apoiar decisões eleitorais.

## Alteração dos dados

Ao atualizar `dados.csv`:

1. mantenha todas as colunas obrigatórias;
2. use somente `sintetico` na coluna `origem`;
3. mantenha um ano e uma participação consistentes para todas as listas da mesma eleição;
4. garanta que os votos da lista não excedem os votos válidos;
5. execute `python dados.py`;
6. execute `python -m unittest -v test_modelo.py`;
7. atualize os valores documentados caso as métricas esperadas sejam alteradas.
