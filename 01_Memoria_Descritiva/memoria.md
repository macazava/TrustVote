MEMÓRIA DESCRITIVA

TrustVote — Sistema Distribuído de Votação Online

1. Identificação

Nome do projeto: TrustVote — Sistema Distribuído de Votação Online
Curso: Licenciatura em Engenharia Informática
Ano letivo: 2026/2027
Semestre: 5.º Semestre

Unidades Curriculares:

* Projeto de Desenvolvimento de Software;
* Engenharia de Software;
* Segurança Informática;
* Sistemas Distribuídos;
* Inteligência Artificial.

Docentes: Miguel Boavida; Rui Ramos; Sérgio Nunes; Pedro Rosa; Samuel Gomes.

Elementos do grupo:

* Fábio Alexandre Rómulo Teixeira — 20241821
* Feliciano Batila Barata — 20240722
* Maria Camila Zamorano Vargas — 20240999
* Taha-Wur Abbass Faquir Pereira — 20241694

Palavras-chave: Votação Online; Sistemas Distribuídos; Segurança Informática; Tolerância a Falhas; Inteligência Artificial; Regressão Linear; Análise Preditiva; Criptografia; Integridade de Dados; Auditoria; Docker; Python; PostgreSQL; Redis.

⸻

2. Resumo

O TrustVote é uma plataforma distribuída de votação online, desenvolvida no âmbito da Licenciatura em Engenharia Informática, com o objetivo de disponibilizar um sistema de eleições académicas fictícias através de uma aplicação web.

A plataforma permite organizar e gerir processos eleitorais, possibilitando que os eleitores participem nas votações e que os administradores configurem e acompanhem as respetivas eleições.

O principal foco do projeto consiste no desenvolvimento de uma arquitetura distribuída capaz de assegurar disponibilidade, fiabilidade e tolerância a falhas. Para tal, são considerados diferentes serviços e instâncias, mecanismos de redundância e estratégias de recuperação perante possíveis interrupções. A solução procura ainda garantir a integridade dos votos, impedir participações duplicadas, proteger a informação e manter um registo auditável das operações realizadas.

O desenvolvimento recorre a Python para a implementação dos serviços e da lógica de backend, HTML, CSS e JavaScript para a interface web, PostgreSQL para o armazenamento persistente de dados, Redis para a gestão de informação temporária e Docker para a criação e gestão dos diferentes componentes da arquitetura.

O TrustVote integra também uma componente de Inteligência Artificial, baseada num modelo de Regressão Linear. Este modelo utiliza dados históricos para identificar tendências e produzir previsões relacionadas com possíveis resultados eleitorais. Esta funcionalidade permite explorar a aplicação de técnicas de aprendizagem automática na análise de informação, mantendo-se independente do processo de votação e da contabilização dos votos reais.

Desta forma, o TrustVote procura demonstrar a aplicação prática de conhecimentos de Engenharia de Software, Sistemas Distribuídos, Segurança Informática e Inteligência Artificial numa solução tecnológica integrada.

⸻

3. Contexto e Enquadramento

A crescente digitalização dos serviços tem contribuído para o desenvolvimento de plataformas online destinadas à realização de diferentes atividades, incluindo processos de participação e votação.

Apesar das vantagens associadas à utilização destas soluções, os sistemas de votação online apresentam desafios importantes relacionados com a segurança da informação, a integridade dos dados, a disponibilidade dos serviços e a prevenção de operações não autorizadas.

Num sistema distribuído, estes desafios tornam-se particularmente relevantes, uma vez que os diferentes componentes podem funcionar em instâncias distintas e comunicar entre si através de uma rede. Uma falha num dos serviços não deverá necessariamente comprometer o funcionamento de toda a plataforma.

É neste contexto que surge o TrustVote, um projeto que procura desenvolver uma plataforma de votação online baseada numa arquitetura distribuída, utilizando mecanismos de redundância, tolerância a falhas e auditoria.

O projeto tem como cenário de aplicação eleições académicas fictícias, permitindo explorar os desafios técnicos associados à organização e execução de processos eleitorais num ambiente controlado.

Adicionalmente, a integração de uma componente de Inteligência Artificial permite explorar a utilização de dados históricos para identificar padrões e antecipar possíveis tendências eleitorais, acrescentando uma dimensão de análise preditiva à plataforma.

O seu desenvolvimento permite aplicar conhecimentos adquiridos ao longo do curso, procurando conciliar diferentes áreas da Engenharia Informática numa única solução.

⸻

4. Objetivos do Projeto

O principal objetivo do TrustVote consiste em desenvolver uma plataforma de votação online assente numa arquitetura distribuída, capaz de assegurar um funcionamento fiável e seguro.

Como objetivos específicos, destacam-se:

* Desenvolver uma aplicação web que permita a criação, gestão e participação em eleições.
* Implementar uma arquitetura distribuída com diferentes instâncias de serviços.
* Garantir a disponibilidade da plataforma através de mecanismos de redundância.
* Desenvolver mecanismos de tolerância a falhas e recuperação dos serviços.
* Proteger a comunicação entre os diferentes componentes através de HTTPS.
* Garantir a integridade dos dados e prevenir a submissão de votos duplicados.
* Implementar mecanismos de autenticação e controlo de acessos.
* Manter registos de auditoria das operações relevantes do sistema.
* Integrar um modelo de Regressão Linear para analisar dados históricos e produzir previsões eleitorais.
* Demonstrar a aplicação de técnicas de Inteligência Artificial na análise de tendências e padrões.

⸻

5. Processo de Desenvolvimento

O desenvolvimento do TrustVote foi organizado de forma progressiva, começando pela definição do problema, identificação dos requisitos e planeamento da solução tecnológica.

Numa primeira fase, foram estabelecidos os objetivos do projeto, os diferentes perfis de utilização, as funcionalidades pretendidas e os requisitos funcionais e não funcionais.

Posteriormente, foi definida a arquitetura tecnológica, tendo em consideração as necessidades de distribuição dos serviços, comunicação entre componentes, armazenamento de dados e tolerância a falhas.

A implementação foi organizada em diferentes componentes:

Backend e serviços: Desenvolvidos em Python, responsáveis pela lógica da aplicação, processamento dos pedidos, autenticação e gestão das operações eleitorais.

Frontend: Desenvolvido com HTML, CSS e JavaScript, permitindo a interação dos utilizadores com a plataforma através de uma interface web.

Base de dados: PostgreSQL, utilizado para o armazenamento persistente da informação relativa aos utilizadores, eleições e operações do sistema.

Gestão de informação temporária: Redis, utilizado para mecanismos de cache e gestão de informação temporária.

Infraestrutura distribuída: Docker, utilizado para criar, executar e gerir os diferentes serviços e respetivas instâncias, facilitando a configuração e reprodução do ambiente de execução.

Componente de Inteligência Artificial: Implementada através de um modelo de Regressão Linear, desenvolvido para analisar dados históricos e produzir previsões relacionadas com tendências eleitorais.

Para a organização do trabalho, a equipa recorreu ao GitHub, para controlo de versões e colaboração no desenvolvimento, e ao ClickUp, para planeamento, distribuição e acompanhamento das tarefas.

Esta abordagem permitiu organizar o desenvolvimento em componentes distintas, facilitando a integração progressiva dos diferentes elementos da solução.

⸻

6. Arquitetura e Tecnologias

A arquitetura do TrustVote foi concebida segundo um modelo distribuído, no qual os diferentes componentes da aplicação funcionam como serviços independentes, comunicando entre si para executar as operações necessárias.

A utilização de múltiplas instâncias permite reduzir a dependência de um único componente e criar condições para a continuidade do serviço perante determinadas falhas.

As principais tecnologias selecionadas foram:

Tecnologia	Finalidade
Python	Desenvolvimento do backend, serviços e componente de Inteligência Artificial
HTML	Estrutura da interface web
CSS	Estilização da interface
JavaScript	Interatividade e comunicação com o backend
PostgreSQL	Armazenamento persistente de dados
Redis	Cache e informação temporária
Docker	Containerização e gestão dos serviços
GitHub	Controlo de versões e colaboração
ClickUp	Organização e acompanhamento das tarefas

A seleção destas tecnologias teve em consideração a necessidade de desenvolver uma solução modular, distribuída e de fácil configuração, permitindo testar os diferentes componentes em ambientes controlados.

⸻

7. Segurança Informática e Tolerância a Falhas

A segurança constitui uma das principais preocupações do TrustVote, uma vez que a plataforma trabalha com informação relacionada com utilizadores e processos eleitorais.

Neste sentido, foram considerados diferentes mecanismos e requisitos de proteção:

* Autenticação: identificação dos utilizadores antes de permitir o acesso às funcionalidades correspondentes.
* Controlo de acessos: separação das permissões entre eleitores e administradores.
* Comunicação segura: utilização de HTTPS para proteger a comunicação entre clientes e serviços.
* Integridade dos dados: prevenção de alterações não autorizadas à informação armazenada.
* Prevenção de votos duplicados: implementação de mecanismos que impedem que um eleitor participe mais do que uma vez na mesma eleição.
* Auditoria: registo das operações relevantes para permitir o acompanhamento e a análise de acontecimentos no sistema.

Relativamente à tolerância a falhas, a arquitetura distribuída procura assegurar que a indisponibilidade de uma instância não comprometa necessariamente toda a aplicação.

A existência de diferentes instâncias permite testar cenários de interrupção de serviços, verificar o comportamento dos restantes componentes e avaliar a capacidade de recuperação do sistema.

Desta forma, o projeto procura demonstrar a importância da redundância, da monitorização e da recuperação de serviços no desenvolvimento de sistemas distribuídos.

⸻

8. Componente de Inteligência Artificial

O TrustVote integra uma componente de Inteligência Artificial baseada na aplicação de um modelo de Regressão Linear, cujo objetivo é analisar dados históricos e produzir previsões relacionadas com possíveis tendências eleitorais.

A Regressão Linear é uma técnica de aprendizagem supervisionada que permite identificar relações entre variáveis através do ajustamento de uma função matemática aos dados disponíveis. A partir dessa relação, o modelo consegue estimar valores e produzir previsões com base em novos dados de entrada.

No contexto do TrustVote, o modelo utiliza informação histórica de processos eleitorais como base para a análise e aprendizagem. Através desses dados, procura identificar tendências e estabelecer relações que permitam estimar possíveis resultados de futuras eleições.

O processo envolve a utilização de dados históricos para treinar o modelo, identificar padrões e gerar previsões que podem ser apresentadas aos utilizadores como informação complementar.

Esta funcionalidade pretende demonstrar a aplicação prática de técnicas de aprendizagem automática na análise de dados eleitorais, permitindo explorar a capacidade de previsão da Regressão Linear.

É importante salientar que as previsões produzidas pelo modelo têm um caráter meramente estimativo. Não representam resultados oficiais, não determinam o vencedor de uma eleição e não interferem com o processo de votação nem com a contabilização dos votos reais.

A componente de Inteligência Artificial funciona, assim, de forma independente do mecanismo principal de votação, preservando a integridade e a fiabilidade dos resultados eleitorais.

⸻

9. Resultados e Validação

O desenvolvimento do TrustVote permitiu estruturar uma solução que integra diferentes áreas da Engenharia Informática, com especial destaque para a arquitetura distribuída, segurança informática e Inteligência Artificial.

A solução foi organizada em componentes independentes, permitindo separar as responsabilidades da interface web, dos serviços de backend, do armazenamento de dados e da componente de análise preditiva.

Uma das vertentes fundamentais do projeto consiste na validação do comportamento da arquitetura perante diferentes situações de funcionamento e falha.

Para esse efeito, são considerados cenários de teste que permitem avaliar:

* A criação e configuração de uma eleição.
* O acesso dos utilizadores e a participação no processo de votação.
* A prevenção de submissões de votos duplicados.
* A indisponibilidade de uma instância de serviço.
* A continuidade das operações através das instâncias disponíveis.
* A integridade dos dados após a ocorrência de falhas.
* A existência e consistência dos registos de auditoria.

Relativamente à componente de Inteligência Artificial, a validação passa pela utilização de dados históricos para treinar o modelo de Regressão Linear e avaliar as previsões produzidas.

Esta análise permite verificar a capacidade do modelo para identificar tendências nos dados e produzir estimativas, tendo em consideração que a qualidade das previsões depende da qualidade, quantidade e representatividade dos dados utilizados.

Através destes diferentes cenários, pretende-se avaliar se a solução responde aos requisitos definidos e identificar eventuais limitações que possam ser corrigidas.

⸻

10. Reflexão e Trabalho Futuro

O desenvolvimento do TrustVote representa uma oportunidade de aplicar, de forma integrada, os conhecimentos adquiridos ao longo da Licenciatura em Engenharia Informática.

Um dos principais desafios do projeto consiste em conciliar diferentes áreas tecnológicas numa única solução, garantindo que os componentes desenvolvidos funcionam de forma coerente e respeitam os requisitos definidos.

A arquitetura distribuída exige particular atenção à comunicação entre serviços, à gestão de falhas e à consistência da informação. Por outro lado, a componente de segurança implica considerar mecanismos de proteção que garantam a fiabilidade das operações e a integridade dos dados.

A integração da Regressão Linear permitiu também explorar a utilização de Inteligência Artificial num contexto prático, demonstrando como os dados históricos podem ser utilizados para identificar tendências e produzir previsões. Esta componente evidencia a importância da análise de dados como complemento aos sistemas de informação.

O projeto permitiu ainda compreender a importância da organização do trabalho em equipa, da divisão de responsabilidades e da utilização de ferramentas de colaboração e controlo de versões.

Como trabalho futuro, considera-se relevante aprofundar os mecanismos de tolerância a falhas, melhorar os processos de monitorização e recuperação dos serviços, reforçar os testes de segurança e desempenho e aperfeiçoar a componente de Inteligência Artificial através da utilização de mais dados históricos e da avaliação da precisão das previsões.

Em conclusão, o TrustVote procura demonstrar como diferentes tecnologias e conceitos da Engenharia Informática podem ser combinados para desenvolver uma plataforma de votação online distribuída, com especial atenção à segurança, disponibilidade, integridade e fiabilidade da informação, complementada por uma componente de Inteligência Artificial orientada para a análise e previsão de tendências eleitorais.
