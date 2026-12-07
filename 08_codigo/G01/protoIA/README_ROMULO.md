# Trabalho do Romulo - validação cronológica e apresentação da previsão

Este README descreve exclusivamente a implementação realizada pelo Romulo no
protótipo `G01/protoIA`. O ficheiro principal é [modelo.py](modelo.py).

O trabalho do Romulo combina a validação temporal do modelo, o cálculo das
métricas de erro, a ligação das etapas da previsão e a apresentação dos
resultados no terminal.

> Todos os dados utilizados são sintéticos. Este protótipo não representa
> resultados reais de eleições.

## Responsabilidade do Romulo

No `modelo.py`, a responsabilidade do Romulo está organizada nas secções:

| Secção | Função | Resultado |
|---|---|---|
| Validação cronológica | `validar_cronologicamente()` | Avalia o modelo ano a ano |
| Cálculo das métricas | Parte da função anterior | MAE, RMSE e margem aproximada |
| Ligação da previsão | `calcular_previsao()` | Reúne modelo, validação e estimativas |
| Segurança dos dados | `selecionar_origem()` | Autoriza apenas dados sintéticos |
| Apresentação | `executar()` | Formata e imprime o resultado |
| Entrada do programa | `main()` | Recebe o argumento `--origem` |
| Testes automatizados | `test_modelo.py` | Verifica dados, amostras e métricas |

O Romulo utiliza estruturas e funções criadas pelas restantes partes do projeto,
principalmente a regressão linear e a criação das características.

## Estrutura do ficheiro

```text
modelo.py
├── ValidacaoCronologica
│   ├── ano_treino_ate
│   ├── ano_testado
│   ├── mae
│   └── rmse
├── ResultadoPrevisao
│   ├── previsoes
│   ├── participacao_pct
│   ├── votos_validos
│   ├── folds
│   ├── mae
│   ├── rmse
│   └── intervalo_95_pp
├── validar_cronologicamente()
├── calcular_previsao()
├── selecionar_origem()
├── executar()
└── main()
```

As estruturas `ValidacaoCronologica` e `ResultadoPrevisao` foram implementadas
como `dataclass` congelada. Isto cria objetos simples e evita alterações
acidentais depois da criação.

## 1. Validação cronológica

A função principal desta parte é:

```python
validar_cronologicamente(eleicoes)
```

Ela devolve quatro resultados:

```python
folds, mae, rmse, intervalo_95
```

| Variável | Tipo | Função |
|---|---|---|
| `erros` | `list[float]` | Guarda todos os erros de todas as listas testadas |
| `folds` | `list[ValidacaoCronologica]` | Guarda o resultado de cada corte temporal |
| `corte` | `int` | Define a eleição reservada para teste |
| `caracteristicas` | `list[list[float]]` | Entradas da regressão linear |
| `alvos` | `list[float]` | Percentagens reais correspondentes às entradas |
| `indices` | `list[int]` | Liga cada amostra à respetiva eleição |
| `ultimo_indice` | `int` | Identifica a eleição reservada para teste |
| `treino` | `list[int]` | Posições das amostras anteriores ao corte |
| `teste` | `list[int]` | Posições das amostras da eleição atual |
| `modelo` | `RegressaoLinear` | Modelo treinado apenas com dados de treino |
| `previstos` | `list[float]` | Percentagens previstas e normalizadas para 100% |
| `reais` | `list[float]` | Percentagens reais da eleição testada |
| `erros_deste_teste` | `list[float]` | Diferenças reais menos previstas |

### Separação entre treino e teste

O ciclo começa em `range(2, len(eleicoes))`. São necessários dados anteriores
suficientes para criar pelo menos uma transição de treino.

```python
caracteristicas, alvos, indices = criar_amostras(
    eleicoes[: corte + 1]
)
```

O exemplo conhecido pela implementação atual é:

```text
treino até 2022 -> testar 2023
treino até 2023 -> testar 2024
treino até 2024 -> testar 2025
treino até 2025 -> testar 2026
treino até 2026 -> testar 2027
treino até 2027 -> testar 2028
```

Depois, o código separa as amostras pelo índice temporal:

```python
ultimo_indice = max(indices)
treino = [
    i for i, indice in enumerate(indices)
    if indice < ultimo_indice
]
teste = [
    i for i, indice in enumerate(indices)
    if indice == ultimo_indice
]
```

- `treino` contém apenas amostras anteriores ao corte.
- `teste` contém apenas a eleição que está a ser prevista.
- Nenhum dado futuro participa no treino desse corte.

Para cada corte é criado um modelo novo:

```python
modelo = RegressaoLinear().fit(
    [caracteristicas[i] for i in treino],
    [alvos[i] for i in treino],
)
```

Isto impede que um modelo treinado num corte anterior seja reutilizado com
informação acumulada no corte seguinte.

### Normalização das previsões

Depois da previsão, os valores passam pela normalização:

```python
previstos = normalizar_percentagens(...)
```

A normalização:

1. substitui valores negativos por zero;
2. soma todos os valores positivos;
3. recalcula cada valor para que a soma final seja 100%;
4. devolve uma lista vazia quando não existe uma soma válida.

É por isso que a distribuição apresentada para todas as listas mantém 100%.

## 2. Cálculo do erro

O erro de cada lista é:

```text
erro = percentagem real - percentagem prevista
```

Se o erro for positivo, o modelo ficou abaixo do valor real. Se for negativo,
ficou acima do valor real.

O código guarda um erro por lista testada:

```python
erros_deste_teste = [
    real - previsto
    for real, previsto in zip(reais, previstos)
]
```

Depois, todos os erros deste corte são adicionados a `erros`. Assim, as
métricas agregadas incluem todas as listas testadas em todos os anos.

## 3. MAE

`MAE` significa *Mean Absolute Error*, ou erro absoluto médio.

```python
mae = sum(abs(erro) for erro in erros) / len(erros)
```

O `MAE`:

- transforma todos os erros em valores positivos;
- calcula a média dos erros absolutos;
- representa o desvio médio em pontos percentuais;
- trata todos os erros de forma igual.

No conjunto atual, o MAE global é aproximadamente `3.35` pontos percentuais.

## 4. RMSE

`RMSE` significa *Root Mean Squared Error*, ou raiz do erro quadrático médio.

```python
rmse = sqrt(
    sum(erro * erro for erro in erros) / len(erros)
)
```

O cálculo eleva cada erro ao quadrado:

- erros grandes recebem uma penalização maior;
- diferenças pequenas continuam visíveis;
- a raiz final devolve o resultado à escala de pontos percentuais.

No conjunto atual, o RMSE global é aproximadamente `3.81` pontos percentuais.

Em geral, RMSE maior que MAE indica que existem alguns erros maiores que
influenciam a métrica.

## 5. Margem aproximada a 95%

A margem aproximada usa:

```python
media = sum(erros) / len(erros)
variancia = sum((erro - media) ** 2 for erro in erros) / len(erros)
intervalo_95 = 1.96 * sqrt(variancia)
```

| Variável | Função |
|---|---|
| `media` | Média dos erros realizados |
| `variancia` | Quanto os erros se afastam da média |
| `sqrt(variancia)` | Desvio-padrão aproximado dos erros |
| `1.96` | Fator aproximado usado para uma margem normal de 95% |
| `intervalo_95` | Margem final em pontos percentuais |

O conjunto atual produz aproximadamente `±7.47` pontos percentuais.

Esta margem é apenas uma indicação baseada nos erros de demonstração. Não é
um intervalo estatístico garantido e não deve ser interpretada como certeza
numa eleição real.

## 6. Ligação das etapas

A função `calcular_previsao()` reúne todo o fluxo:

```python
def calcular_previsao(
    resultados: list[ResultadoEleitoral],
) -> ResultadoPrevisao:
```

As suas principais variáveis são:

| Variável | Função |
|---|---|
| `eleicoes` | Lista agrupada e ordenada por eleição |
| `folds` | Resultados de cada validação cronológica |
| `mae` | MAE agregado |
| `rmse` | RMSE agregado |
| `intervalo_95` | Margem aproximada de 95% |
| `caracteristicas` | Entradas usadas no treino final |
| `alvos` | Percentagens reais usadas no treino final |
| `modelo` | Modelo treinado com todas as eleições disponíveis |
| `previsoes` | Distribuição prevista para a próxima eleição |
| `participacao` | Percentagem de participação prevista |
| `votos_validos` | Quantidade prevista de votos válidos |

O fluxo executado é:

```text
1. Agrupar resultados por eleição
2. Confirmar que existem pelo menos oito eleições
3. Executar a validação cronológica
4. Criar todas as amostras disponíveis
5. Treinar o modelo final
6. Prever as listas da próxima eleição
7. Prever participação e votos válidos
8. Devolver um objeto ResultadoPrevisao
```

O mínimo de eleições é definido por:

```python
MINIMO_ELEICOES = 8
```

Se existirem menos de oito eleições, o cálculo termina com `ValueError`.

## 7. Validação da origem dos dados

A função `selecionar_origem()` impede o protótipo de usar dados reais:

```python
origens_disponiveis = {
    resultado.origem for resultado in resultados
}
```

O conjunto contém apenas os valores únicos da coluna `origem`.

- `{"sintetico"}` é a única origem aceita.
- `{"real"}` é rejeitado.
- `{"sintetico", "real"}` é rejeitado.
- Outra origem pedida pelo utilizador é rejeitada.

Também existe a restrição no argumento de linha de comandos:

```python
parser.add_argument(
    "--origem",
    choices=("sintetico",),
)
```

Isto garante que `modelo.py` continua identificado como demonstração sintética.

## 8. Impressão no terminal

A função `executar()` coordena toda a apresentação.

### Variáveis

| Variável | Função |
|---|---|
| `origem_pedida` | Valor recebido pelo argumento `--origem` |
| `resultados_csv` | Lista carregada do ficheiro `dados.csv` |
| `origem` | Origem confirmada como sintética |
| `resultados` | Dados validados por `selecionar_origem()` |
| `previsao` | Objeto com todas as estimativas e métricas |
| `periodo` | Intervalo do primeiro ao último ano |
| `fold` | Resultado de um corte individual |
| `lista` | Nome da lista eleitoral |
| `percentagem` | Percentagem prevista dessa lista |

### Informação apresentada

O comando:

```powershell
python modelo.py
```

apresenta:

- aviso de dados sintéticos;
- período histórico;
- número de eleições;
- cada corte cronológico;
- MAE e RMSE por corte;
- métricas agregadas;
- margem aproximada a 95%;
- participação estimada;
- votos válidos estimados;
- percentagem prevista para cada lista.

O formato `.2f` apresentado nas mensagens mostra cada valor com duas casas
decimais.

## 9. Testes automatizados

Os testes do Romulo estão em [test_modelo.py](test_modelo.py).

Os testes verificam:

| Teste | Validação |
|---|---|
| `test_csv_usa_o_conjunto_sintetico_do_backend` | Confirma oito anos, três listas e origem sintética |
| `test_amostras_reproduzem_as_seis_caracteristicas_do_backend` | Confirma 21 amostras e seis características |
| `test_previsao_repete_as_metricas_e_o_periodo_de_validacao_do_backend` | Confirma seis testes e os valores das métricas |

O teste usa [dados.csv](dados.csv) como fonte. A primeira amostra existente
começa pela Lista A de 2022 e corresponde à característica:

```text
[42.0, 0.0, 48.0, 3.0, 3.0, 1.0]
```

Significado:

- `42.0`: percentagem da Lista A na eleição anterior;
- `0.0`: a lista não é nova;
- `48.0`: participação anterior;
- `3.0`: três listas na eleição atual;
- `3.0`: três listas na eleição anterior;
- `1.0`: intervalo de um ano.

## Como executar

A partir da pasta `G01/protoIA`:

```powershell
python -m pip install -r requirements.txt
python dados.py
python modelo.py
python -m unittest -v test_modelo.py
```

Também é possível executar com origem explícita:

```powershell
python modelo.py --origem sintetico
```

## Dependência

A única dependência Python deste protótipo é o NumPy:

```text
numpy==2.5.5
```

O NumPy é utilizado para:

- criar matrizes;
- adicionar a coluna de intercepto;
- resolver os mínimos quadrados;
- multiplicar matrizes pelos coeficientes;
- calcular arrays de previsões.

## Limitações da implementação

- usa apenas dados sintéticos;
- possui apenas oito eleições no conjunto atual;
- valida todos os cortes com modelos de regressão simples;
- assume tendências lineares;
- não considera sondagens, cenários ou fatores externos;
- trata a entrada de novas listas de forma simplificada;
- considera a margem de 95% uma aproximação baseada nos erros;
- não deve ser usada para decisões eleitorais reais.
