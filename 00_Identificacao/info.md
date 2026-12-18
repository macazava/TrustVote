# Informação - Metadados do Projeto

## Título do projeto  

TrustVote - Plataforma Distribuída para Votação Online 

## Ano letivo  

2026/2027 

## Semestre  

5to semestre 

## Curso envolvidos 

LEIF 

## Unidades curriculares  

Projeto de Desenvolvimento de Software; Engenharia de Software; Segurança Informática; Sistemas Distribuídos; Inteligência Artificial 

## Docentes 

Miguel Boavida; Rui Ramos; Sérgio Nunes; Pedro Rosa; Samuel Gomes 

## Estudantes participantes 

Fábio Alexandre Rómulo Teixeira - 20241821 – LEIF – D02 - 26/27 - 20241821@iade.pt; 

Feliciano Batila Barata - 20240722 - LEIF – D02 - 26/27 - 20240722@iade.pt; 

Maria Camila Zamorano Vargas - 20240999 - LEIF – D02 - 26/27 - 20240999@iade.pt; 

Taha-Wur Abbass Faquir Pereira - 20241694 - LEIF – D02 - 26/27 - 20241694@iade.pt 

## Palavras-chave 

Votação Online; Eleições Presidenciais; Sistemas Distribuídos; Segurança Informática; Tolerância a Falhas; Inteligência Artificial; Criptografia; Autenticação; Integridade de Dados; Auditoria; Python; PostgreSQL; Redis; Docker 

## Tecnologias utilizadas 

**Backend:** Python, FastAPI, Uvicorn, SQLAlchemy, psycopg2 

**Frontend:** HTML5, CSS3, JavaScript 

**Base de Dados:** PostgreSQL 16 (replicação em streaming) 

**Cache e Filas:** Redis 7.4 

**Infraestrutura:** Docker, Docker Compose, Nginx (TLS e balanceamento de carga), monitor de failover 

**Segurança e Criptografia:** JWT (HS256), Argon2, TOTP (2FA), HMAC-SHA256, TLS 1.2/1.3 

## Resumo

O TrustVote é um sistema distribuído de votação online desenvolvido no âmbito do Projeto de Desenvolvimento de Software da Licenciatura em Engenharia Informática. A solução pretende disponibilizar uma plataforma de votação segura, fiável e tolerante a falhas, permitindo a autenticação de utilizadores e a participação em processos eleitorais fictícios através de uma aplicação web. A arquitetura será distribuída, recorrendo a múltiplas instâncias de serviços e mecanismos de redundância, de forma a reduzir pontos únicos de falha e manter a disponibilidade do sistema. A solução contempla mecanismos de segurança para proteger as comunicações e os dados, garantir a integridade dos votos, prevenir votos duplicados e permitir a auditoria das operações relevantes. O projeto integra ainda uma componente de Inteligência Artificial e é desenvolvido utilizando tecnologias como Python, FastAPI, PostgreSQL, Redis e Docker.
