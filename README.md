# PIS - Clube de Leitura
Projeto desenvolvido no âmbito da unidade curricular de PIS, do CTeSP de Programação de Sistemas Informáticos, no Instituto Politécnico de Setúbal.

O Clube de Leitura é uma aplicação que permite aos utilizadores descobrir livros, organizar a sua biblioteca pessoal, publicar críticas e participar em clubes de leitura, sessões e conversas em tempo real.

## Funcionalidades

- Registo e autenticação de utilizadores;
- Autenticação através do Google;
- Autorização por perfil de utilizador;
- Gestão de livros, autores e géneros;
- Pesquisa e filtragem de livros;
- Críticas e classificações de livros;
- Gestão da biblioteca pessoal;
- Criação de listas de leitura;
- Criação e participação em clubes de leitura;
- Gestão de sessões de leitura;
- Inscrições em sessões;
- Chat em tempo real entre membros dos clubes;
- Documentação da API através do Swagger.

## Tecnologias utilizadas

| Tecnologia | Finalidade |
|---|---|
| Node.js | Desenvolvimento do backend |
| Express.js | Criação da API REST |
| MySQL | Base de dados relacional |
| MySQL2 | Ligação à base de dados |
| JWT | Autenticação |
| Bcrypt | Proteção das palavras-passe |
| Google OAuth | Autenticação com Google |
| Socket.IO | Comunicação em tempo real |
| Swagger | Documentação da API |
| Postman | Testes da API |
| Dotenv | Gestão de variáveis de ambiente |

## Estrutura do projeto

```text
PIS---Clube-de-Leitura/
│
├── database/
│   └── clube_leitura.sql
│
├── docs/
├── postman/
│
├── src/
│   ├── middleware/
│   │   ├── autenticacao.js
│   │   └── autorizacao.js
│   │
│   ├── autores.js
│   ├── biblioteca.js
│   ├── chat.js
│   ├── clubes.js
│   ├── criticas.js
│   ├── db.js
│   ├── generos.js
│   ├── listas.js
│   ├── livros.js
│   ├── server.js
│   ├── sessoes.js
│   ├── swagger.js
│   └── utilizadores.js
│
├── .env.example
├── .gitignore
├── package.json
├── package-lock.json
└── README.md
```

## Pré-requisitos

Antes de executar o projeto, é necessário ter instalado:

- Node.js (recomenda-se a versão 22 ou superior);
- NPM;
- MySQL 8;
- Git.

Opcionalmente:

- MySQL Workbench;
- Postman.

## Instalação e configuração

### 1. Clonar o repositório

```bash
git clone https://github.com/RoddyOxye/PIS---Clube-de-Leitura.git
```

```bash
cd PIS---Clube-de-Leitura
```

### 2. Instalar as dependências

```bash
npm install
```

### 3. Configurar a base de dados

Executar o ficheiro:

```text
database/clube_leitura.sql
```

Este ficheiro cria a base de dados `clube_leitura`, as respetivas tabelas, relações e alguns dados iniciais.

Pode ser executado através do MySQL Workbench.

### 4. Configurar as variáveis de ambiente

Criar um ficheiro `.env` na raiz do projeto, utilizando o `.env.example` como modelo.

```env
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USERNAME=utilizador_mysql
DB_PASSWORD=palavra_passe_mysql
DB_DATABASE=clube_leitura

JWT_SECRET=segredo_longo_e_aleatorio

GOOGLE_CLIENT_ID=id_do_cliente_google
```

Substituir os valores pelos dados correspondentes ao ambiente local.

Para gerar uma chave JWT aleatória, executar:

```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

O `GOOGLE_CLIENT_ID` é necessário para utilizar a autenticação através do Google.

O ficheiro `.env` não deve ser enviado para o repositório.

### 5. Executar o servidor

```bash
npm start
```

O servidor ficará disponível em:

```text
http://127.0.0.1:3000
```

Para confirmar o funcionamento da API:

```text
http://127.0.0.1:3000/api/estado
```

## Documentação da API

A documentação da API está disponível através do Swagger:

http://127.0.0.1:3000/api-docs

O Swagger permite consultar os endpoints, os parâmetros, os corpos dos pedidos e os códigos de resposta HTTP, bem como testar as operações disponíveis.

### Principais endpoints

| Recurso | Endpoint |
|---|---|
| Estado da API | `/api/estado` |
| Utilizadores | `/api/utilizadores` |
| Livros | `/api/livros` |
| Autores | `/api/autores` |
| Géneros | `/api/generos` |
| Críticas | `/api/criticas` |
| Biblioteca | `/api/biblioteca` |
| Listas | `/api/listas` |
| Clubes | `/api/clubes` |
| Sessões | `/api/sessoes` |

### Autenticação

Para iniciar sessão, utilizar:

```http
POST /api/utilizadores/login
```

Corpo do pedido:

```json
{
    "email": "utilizador@example.com",
    "password": "PalavraPasse123!"
}
```

Após uma autenticação bem-sucedida, a API devolve um token JWT.

Este token deve ser enviado no cabeçalho dos pedidos protegidos:

```http
Authorization: Bearer TOKEN_JWT
```

Os tokens têm uma validade de uma hora.

### Perfis de utilizador

| Funcionalidade | Leitor | Administrador |
|---|---|---|
| Consultar e pesquisar livros | Sim | Sim |
| Gerir biblioteca pessoal | Sim | Sim |
| Publicar críticas | Sim | Sim |
| Criar listas de leitura | Sim | Sim |
| Participar em clubes | Sim | Sim |
| Participar em sessões | Sim | Sim |
| Utilizar o chat | Sim | Sim |
| Gerir livros | Não | Sim |
| Gerir autores | Não | Sim |
| Gerir géneros | Não | Sim |

A criação, edição e eliminação de clubes e sessões também depende das respetivas regras de propriedade.

Os novos utilizadores são registados com o perfil de leitor.

### Pesquisa de livros

Exemplos de pesquisa e filtragem:

```http
GET /api/livros?pesquisa=Hobbit
GET /api/livros?pesquisa=Tolkien
GET /api/livros?genero=1
GET /api/livros?autor=1
GET /api/livros?pesquisa=Hobbit&genero=1
```

Os filtros podem ser utilizados individualmente ou em conjunto.

## Chat em tempo real

O chat dos clubes utiliza Socket.IO, permitindo que os membros comuniquem em tempo real.

A ligação é autenticada através de um token JWT.

### Eventos disponíveis

| Evento | Finalidade |
|---|---|
| `connection` | Estabelecer ligação ao servidor |
| `historico` | Consultar o histórico de mensagens |
| `enviarMensagem` | Enviar uma mensagem |
| `novaMensagem` | Receber uma nova mensagem |
| `disconnect` | Terminar a ligação |

Exemplo de dados enviados no evento `enviarMensagem`:

```json
{
    "id_clube": 1,
    "texto": "Olá a todos!"
}
```

As mensagens são guardadas na base de dados.

Apenas membros do respetivo clube podem enviar e consultar mensagens.

Cada mensagem pode conter até 2000 caracteres e o histórico devolve as últimas 100 mensagens.

## Base de dados

A base de dados relacional é composta pelas seguintes tabelas:

- `utilizador`
- `livro`
- `autor`
- `genero`
- `livro_autor`
- `livro_genero`
- `critica`
- `estado_leitura`
- `lista`
- `lista_livro`
- `clube`
- `membro_clube`
- `sessao`
- `inscricao_sessao`
- `mensagem`

Inclui também a vista `classificacao_livro`, responsável pelo cálculo da classificação média e do número de críticas de cada livro.

## Segurança

O backend implementa os seguintes mecanismos:

- Proteção das palavras-passe através de Bcrypt;
- Autenticação através de JWT;
- Validação dos tokens de autenticação;
- Autorização por perfil;
- Validação dos dados recebidos;
- Consultas SQL parametrizadas;
- Verificação da propriedade dos recursos;
- Verificação da pertença aos clubes;
- Gestão de credenciais através de variáveis de ambiente;
- Tratamento global de erros.

## Testes

Foram realizados testes manuais através do Postman, Swagger e de uma página de teste do chat.

Os testes incluem:

- Operações CRUD;
- Autenticação e autorização;
- Validação de dados;
- Pesquisa e filtragem;
- Gestão de clubes e sessões;
- Inscrições em sessões;
- Envio e receção de mensagens em tempo real;
- Verificação dos códigos de resposta HTTP.

## Estado do projeto

- [x] Modelação da base de dados
- [x] Implementação da API REST
- [x] Autenticação e autorização
- [x] Implementação do chat
- [x] Documentação Swagger
- [x] Testes manuais do backend
- [ ] Desenvolvimento do frontend

## Contexto académico

Projeto desenvolvido no âmbito do CTeSP de Programação de Sistemas Informáticos.

Instituto Politécnico de Setúbal — IPS.
