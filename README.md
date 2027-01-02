# Clube de Leitura

Aplicação web desenvolvida no âmbito da unidade curricular de Programação de Sistemas Informáticos (PIS), do Instituto Politécnico de Setúbal.

O projeto tem como objetivo criar uma plataforma onde os utilizadores podem descobrir livros, organizar as suas leituras, partilhar opiniões e participar em clubes de leitura.

## 1. Funcionalidades

### Autenticação e utilizadores

- Registo de utilizadores.
- Login com email e palavra-passe.
- Login com uma conta Google.
- Autenticação através de JWT.
- Gestão da sessão e logout.
- Autorização por perfil.
- Consulta e edição do perfil pessoal.
- Alteração da palavra-passe.
- Consulta dos clubes aos quais o utilizador pertence.

### Catálogo de livros

- Consulta de livros.
- Pesquisa por título.
- Filtros por autor e género.
- Integração com a API externa Open Library.
- Pesquisa automática durante a introdução de texto.
- Cache de resultados para melhorar o desempenho.
- Carregamento de resultados adicionais.
- Recomendações de livros.
- Importação automática de livros quando necessário.
- Consulta dos detalhes de cada livro:
  - Capa;
  - Título;
  - Autores;
  - Géneros;
  - ISBN;
  - Ano de publicação;
  - Número de páginas, quando disponível;
  - Sinopse.

### Biblioteca pessoal

- Adicionar livros à biblioteca pessoal.
- Alterar o estado de leitura.
- Remover livros da biblioteca.
- Consultar livros organizados por estado:
  - Quero ler;
  - A ler;
  - Lido.

### Críticas e classificações

- Publicar críticas sobre livros.
- Classificar livros de 1 a 5 estrelas.
- Editar e eliminar críticas próprias.
- Consultar críticas de outros utilizadores.
- Consultar a classificação média de cada livro.

### Listas de leitura

- Criar listas personalizadas.
- Alterar o nome das listas.
- Eliminar listas.
- Adicionar livros às listas.
- Remover livros das listas.

### Clubes de leitura

- Criar clubes de leitura.
- Consultar clubes existentes.
- Aderir e sair de clubes.
- Consultar os membros de um clube.
- Definir o livro atual do clube.
- Gerir clubes criados pelo próprio utilizador.
- Consultar a página individual de cada clube.

### Sessões de leitura

- Criar sessões de leitura.
- Definir o livro, nome, data e hora da sessão.
- Consultar sessões.
- Editar e eliminar sessões pelo responsável do clube.
- Inscrever-se em sessões.
- Cancelar inscrições.
- Consultar participantes.

### Chat em tempo real

- Chat individual para cada clube.
- Comunicação em tempo real através de Socket.IO.
- Consulta do histórico de mensagens.
- Identificação do autor de cada mensagem.
- Armazenamento das mensagens na base de dados.
- Acesso ao chat limitado aos membros do clube.

### Administração

- Perfil de administrador.
- Middleware de autorização por perfil.
- Gestão de livros, autores e géneros através da API.
- Script para criação segura do primeiro administrador.

A interface gráfica de administração encontra-se em desenvolvimento.

---

## 2. Tecnologias utilizadas

### Backend

- Node.js
- Express.js
- MySQL
- MySQL2
- JSON Web Token (JWT)
- bcrypt
- Socket.IO
- Google Authentication
- dotenv

### Frontend

- HTML5
- CSS3
- JavaScript
- Fetch API
- Socket.IO Client

### Serviços externos

- Open Library API
- Open Library Covers API
- Google Identity Services

### Documentação e testes

- Swagger / OpenAPI
- Postman
- Git
- GitHub

---

## 3. Estrutura do projeto

```text
PIS---Clube-de-Leitura/
│
├── database/
│   └── clube_leitura.sql
│
├── docs/
├── postman/
│
├── public/
│   ├── css/
│   ├── js/
│   ├── index.html
│   ├── login.html
│   ├── registo.html
│   ├── livros.html
│   ├── livro.html
│   ├── biblioteca.html
│   ├── listas.html
│   ├── clubes.html
│   ├── clube.html
│   ├── sessoes.html
│   └── perfil.html
│
├── scripts/
│   └── criar-admin.js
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
│   ├── openlibrary.js
│   ├── server.js
│   ├── sessoes.js
│   ├── swagger.js
│   └── utilizadores.js
│
├── .env
├── .env.example
├── .gitignore
├── package.json
├── package-lock.json
└── README.md
```

### Organização

| Diretório | Descrição |
|---|---|
| `database/` | Estrutura e dados iniciais da base de dados. |
| `docs/` | Documentação do projeto. |
| `postman/` | Testes e coleções da API. |
| `public/` | Páginas, estilos e scripts do frontend. |
| `scripts/` | Scripts auxiliares de administração. |
| `src/` | Implementação do backend. |
| `src/middleware/` | Autenticação e autorização. |

---

## 4. Requisitos

Para executar o projeto é necessário ter instalado:

- Node.js 22 ou superior.
- npm.
- MySQL 8.
- Git.

Opcionalmente:

- Visual Studio Code.
- MySQL Workbench.
- Postman.

---

## 5. Instalação

### 5.1. Clonar o repositório

```bash
git clone https://github.com/RoddyOxye/PIS---Clube-de-Leitura.git
```

Entrar na pasta do projeto:

```bash
cd PIS---Clube-de-Leitura
```

### 5.2. Instalar as dependências

```bash
npm install
```

### 5.3. Configurar a base de dados

Abrir o MySQL Workbench ou outro cliente MySQL.

Executar o ficheiro:

```text
database/clube_leitura.sql
```

Este ficheiro cria a base de dados `clube_leitura`, as respetivas tabelas, relações, restrições e dados iniciais.

### 5.4. Configurar as variáveis de ambiente

Criar um ficheiro `.env` na raiz do projeto, utilizando o ficheiro `.env.example` como referência.

```env
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USERNAME=root
DB_PASSWORD=a_tua_password
DB_DATABASE=clube_leitura

JWT_SECRET=o_teu_segredo_jwt

GOOGLE_CLIENT_ID=o_teu_client_id
```

| Variável | Descrição |
|---|---|
| `DB_HOST` | Endereço do servidor MySQL. |
| `DB_PORT` | Porta do servidor MySQL. |
| `DB_USERNAME` | Nome do utilizador MySQL. |
| `DB_PASSWORD` | Palavra-passe do utilizador MySQL. |
| `DB_DATABASE` | Nome da base de dados. |
| `JWT_SECRET` | Segredo utilizado na assinatura dos tokens JWT. |
| `GOOGLE_CLIENT_ID` | Identificador da aplicação Google OAuth. |

Para gerar um segredo JWT aleatório, pode ser utilizado o seguinte comando:

```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

O ficheiro `.env` contém informações sensíveis e não deve ser enviado para o GitHub.

---

## 6. Executar a aplicação

Na raiz do projeto, executar:

```bash
npm start
```

A aplicação ficará disponível em:

```text
http://127.0.0.1:3000
```

O frontend e o backend são disponibilizados pelo mesmo servidor Express.

Não é necessário iniciar um servidor separado para o frontend.

### Verificar o estado da API

```http
GET /api/estado
```

Resposta esperada:

```json
{
    "mensagem": "API do Clube de Leitura a funcionar!"
}
```

---

## 7. Configuração do login com Google

Para utilizar a autenticação através de uma conta Google:

1. Aceder à Google Cloud Console.
2. Criar ou selecionar um projeto.
3. Configurar a aplicação OAuth.
4. Criar um OAuth Client ID do tipo aplicação Web.
5. Adicionar a seguinte origem JavaScript autorizada:

```text
http://127.0.0.1:3000
```

6. Copiar o Client ID obtido.
7. Adicionar o Client ID ao ficheiro `.env`:

```env
GOOGLE_CLIENT_ID=o_teu_client_id
```

8. Reiniciar o servidor.

A configuração do Google é necessária apenas para utilizar esta modalidade de autenticação.

O registo e login tradicionais continuam disponíveis.

---

## 8. Autenticação e autorização

A autenticação da aplicação é realizada através de JSON Web Tokens (JWT).

Após um login válido, o servidor devolve um token que permite ao utilizador aceder às funcionalidades protegidas.

Os pedidos autenticados devem incluir o seguinte cabeçalho:

```http
Authorization: Bearer TOKEN
```

Os tokens têm uma validade de uma hora.

### Palavras-passe

As palavras-passe:

- Devem conter pelo menos 8 caracteres.
- São protegidas através de hashing com bcrypt.
- Não são armazenadas em texto simples na base de dados.
- Nunca são devolvidas nas respostas da API.

A alteração da palavra-passe exige a confirmação da palavra-passe atual.

As contas criadas exclusivamente através do Google não possuem uma palavra-passe local.

### Perfis de utilizador

Existem dois perfis na aplicação:

| Funcionalidade | Leitor | Administrador |
|---|:---:|:---:|
| Consultar e pesquisar livros | Sim | Sim |
| Gerir biblioteca pessoal | Sim | Sim |
| Publicar críticas | Sim | Sim |
| Gerir listas pessoais | Sim | Sim |
| Participar em clubes | Sim | Sim |
| Participar em sessões | Sim | Sim |
| Utilizar o chat | Sim | Sim |
| Gerir o próprio perfil | Sim | Sim |
| Administrar livros | Não | Sim |
| Administrar autores | Não | Sim |
| Administrar géneros | Não | Sim |

Os novos utilizadores são registados automaticamente com o perfil de leitor.

As permissões são verificadas no backend, independentemente dos elementos apresentados no frontend.

---

## 9. Criação do primeiro administrador

Por motivos de segurança, não existe uma opção pública de registo como administrador.

O primeiro administrador deve ser configurado através de um script executado localmente.

### Passo 1 — Criar uma conta

Registar normalmente uma conta através da aplicação.

Por exemplo:

```text
admin@example.com
```

A conta será inicialmente criada com o perfil de leitor.

### Passo 2 — Executar o script

Na raiz do projeto, executar:

```bash
npm run criar-admin -- admin@example.com
```

Substituir o email de exemplo pelo email da conta que se pretende promover.

O comando está definido no ficheiro `package.json`:

```json
"criar-admin": "node scripts/criar-admin.js"
```

### Passo 3 — Iniciar sessão

Terminar a sessão atual, caso exista, e iniciar sessão novamente com a conta promovida.

O utilizador terá agora o perfil de administrador.

### Regras de segurança

- A conta deve existir previamente.
- O script destina-se à criação do primeiro administrador.
- O script impede a promoção de outra conta caso já exista um administrador.
- Não existem credenciais de administrador predefinidas.
- Não existe um endpoint público para promover utilizadores.
- O perfil é verificado pelo backend nas operações protegidas.

---

## 10. Documentação da API

A API REST está documentada através de Swagger.

Após iniciar o servidor, a documentação encontra-se disponível em:

```text
http://127.0.0.1:3000/api-docs
```

O Swagger permite:

- Consultar os endpoints disponíveis.
- Identificar os parâmetros necessários.
- Consultar os formatos dos pedidos e respostas.
- Verificar os códigos de estado HTTP.
- Executar pedidos diretamente.
- Testar endpoints protegidos com um token JWT.

### Principais endpoints

| Recurso | Endpoint |
|---|---|
| Estado da API | `/api/estado` |
| Registo | `/api/utilizadores/registo` |
| Login | `/api/utilizadores/login` |
| Login Google | `/api/utilizadores/google` |
| Configuração Google | `/api/utilizadores/google/config` |
| Perfil | `/api/utilizadores/perfil` |
| Clubes do utilizador | `/api/utilizadores/perfil/clubes` |
| Livros | `/api/livros` |
| Autores | `/api/autores` |
| Géneros | `/api/generos` |
| Open Library | `/api/openlibrary` |
| Importação de livros | `/api/openlibrary/importar` |
| Biblioteca pessoal | `/api/biblioteca` |
| Críticas | `/api/criticas` |
| Listas | `/api/listas` |
| Clubes | `/api/clubes` |
| Sessões | `/api/sessoes` |

### Métodos HTTP

| Método | Finalidade |
|---|---|
| `GET` | Consultar informações. |
| `POST` | Criar recursos. |
| `PATCH` | Atualizar recursos existentes. |
| `DELETE` | Eliminar recursos. |

### Códigos de estado HTTP

| Código | Descrição |
|---|---|
| `200` | Pedido efetuado com sucesso. |
| `201` | Recurso criado com sucesso. |
| `204` | Operação concluída sem conteúdo na resposta. |
| `400` | Pedido inválido. |
| `401` | Autenticação necessária ou token inválido. |
| `403` | Permissões insuficientes. |
| `404` | Recurso não encontrado. |
| `409` | Conflito com um recurso existente. |
| `500` | Erro interno do servidor. |

A documentação completa dos endpoints, parâmetros e respostas está disponível no Swagger.

---

## 11. Integração com a Open Library

A aplicação utiliza a API pública da Open Library para permitir a descoberta de livros que ainda não existem na base de dados local.

Documentação oficial:

https://openlibrary.org/developers/api

### Pesquisa de livros

Exemplo de pesquisa:

```http
GET /api/openlibrary?pesquisa=harry%20potter&pagina=1
```

O catálogo apresenta resultados da base de dados local e da Open Library.

### Importação automática

Não é necessário importar previamente todos os livros para a base de dados.

Os dados podem ser pesquisados e apresentados através da Open Library.

Quando um livro externo é necessário para uma funcionalidade que depende da base de dados local, é importado automaticamente.

Por exemplo:

- Adicionar à biblioteca pessoal.
- Adicionar a uma lista de leitura.
- Publicar uma crítica.
- Selecionar um livro para um clube ou sessão.

O ISBN é utilizado para identificar as edições dos livros e evitar a duplicação do mesmo ISBN na base de dados.

### Capas dos livros

As capas são disponibilizadas através da Open Library Covers API.

```text
https://covers.openlibrary.org/
```

### Otimização da pesquisa

Para melhorar a experiência do utilizador, foram implementados:

- Cache de resultados.
- Pesquisa automática com um pequeno intervalo entre pedidos.
- Carregamento progressivo dos resultados.
- Paginação da pesquisa externa.
- Carregamento inicial de até 15 resultados externos.
- Botão para encontrar mais livros.

A disponibilidade e o tempo de resposta dos resultados externos dependem também da Open Library.

Alguns livros podem não possuir capa, sinopse, géneros ou outros campos disponíveis.

---

## 12. Chat em tempo real

O chat dos clubes é implementado através de Socket.IO.

A comunicação entre o cliente e o servidor é realizada através de eventos em tempo real.

### Autenticação

O cliente estabelece a ligação utilizando o seu token JWT.

```javascript
const socket = io({
    auth: {
        token: token
    }
});
```

O servidor verifica a validade do token e a associação do utilizador ao clube.

### Eventos

| Evento | Descrição |
|---|---|
| `historico` | Solicita o histórico de mensagens de um clube. |
| `enviarMensagem` | Envia uma nova mensagem. |
| `novaMensagem` | Recebe uma mensagem em tempo real. |

### Regras

- Apenas utilizadores autenticados podem utilizar o chat.
- Apenas membros do clube podem consultar e enviar mensagens.
- As mensagens são armazenadas na base de dados.
- Cada mensagem tem um limite de 2000 caracteres.
- O histórico permite consultar as 100 mensagens mais recentes.
- As novas mensagens são disponibilizadas aos membros do clube em tempo real.

---

## 13. Base de dados

A aplicação utiliza uma base de dados relacional MySQL denominada `clube_leitura`.

### Tabelas

| Tabela | Finalidade |
|---|---|
| `utilizador` | Contas, credenciais e perfis. |
| `autor` | Autores dos livros. |
| `genero` | Géneros literários. |
| `livro` | Informações sobre livros. |
| `livro_autor` | Associação entre livros e autores. |
| `livro_genero` | Associação entre livros e géneros. |
| `critica` | Críticas e classificações. |
| `estado_leitura` | Biblioteca pessoal dos utilizadores. |
| `lista` | Listas de leitura personalizadas. |
| `lista_livro` | Livros associados às listas. |
| `clube` | Clubes de leitura. |
| `membro_clube` | Membros dos clubes. |
| `sessao` | Sessões de leitura. |
| `inscricao_sessao` | Inscrições nas sessões. |
| `mensagem` | Mensagens dos clubes. |

### Views

| View | Finalidade |
|---|---|
| `classificacao_livro` | Calcula a classificação média e o número de críticas de cada livro. |

### Regras de integridade

A base de dados utiliza:

- Chaves primárias.
- Chaves estrangeiras.
- Restrições de unicidade.
- Restrições CHECK.
- Índices para otimização de consultas.
- Eliminação em cascata quando aplicável.
- Restrições de eliminação para proteger relações existentes.
- Transações em operações que envolvem vários registos.

---

## 14. Segurança

Foram implementadas as seguintes medidas de segurança:

- Autenticação através de JWT.
- Hashing de palavras-passe com bcrypt.
- Autorização baseada no perfil do utilizador.
- Verificação de propriedade dos recursos.
- Validação dos dados recebidos.
- Utilização de consultas SQL parametrizadas.
- Proteção contra SQL Injection através da parametrização.
- Configuração de credenciais através de variáveis de ambiente.
- Verificação da associação aos clubes.
- Autenticação das ligações Socket.IO.
- Restrição do acesso aos dados pessoais.
- Criação controlada do primeiro administrador.
- Exclusão do ficheiro `.env` do controlo de versões.

---

## 15. Testes

Os testes da aplicação são realizados manualmente através de:

- Postman.
- Swagger.
- Navegador.

### Testes do backend

- Registo e login de utilizadores.
- Autenticação através de JWT.
- Autorização por perfil.
- Operações sobre livros, autores e géneros.
- Pesquisa e importação de livros externos.
- Gestão da biblioteca pessoal.
- Gestão de críticas.
- Gestão de listas.
- Gestão de clubes.
- Gestão de sessões e inscrições.
- Gestão do perfil.
- Validação de pedidos inválidos.
- Verificação de acessos não autorizados.

### Testes do frontend

- Registo e login.
- Login com Google.
- Gestão da sessão e logout.
- Navegação entre páginas.
- Pesquisa, filtros e carregamento de livros.
- Consulta de detalhes.
- Importação automática de livros.
- Gestão da biblioteca.
- Gestão de listas.
- Publicação e edição de críticas.
- Participação em clubes.
- Inscrição e cancelamento de sessões.
- Atualização do perfil e da palavra-passe.

### Testar o chat

Para testar a comunicação em tempo real:

1. Criar duas contas diferentes.
2. Iniciar sessão em dois navegadores ou numa janela privada.
3. Aderir ao mesmo clube com ambas as contas.
4. Abrir a página individual do clube.
5. Enviar uma mensagem através de uma das contas.
6. Verificar se a outra conta recebe a mensagem em tempo real.
7. Atualizar a página e verificar se o histórico é mantido.

Atualmente, o projeto não possui uma suíte de testes automatizados implementada.

---

## 16. Estado do desenvolvimento

### Backend

- [x] Estrutura da base de dados.
- [x] API REST.
- [x] Gestão de livros.
- [x] Gestão de autores e géneros.
- [x] Registo e login.
- [x] Autenticação JWT.
- [x] Autorização por perfil.
- [x] Login Google.
- [x] Biblioteca pessoal.
- [x] Críticas e classificações.
- [x] Listas de leitura.
- [x] Clubes de leitura.
- [x] Sessões e inscrições.
- [x] Chat com Socket.IO.
- [x] Integração Open Library.
- [x] Importação automática de livros.
- [x] Cache de pesquisa externa.
- [x] Gestão do perfil.
- [x] Alteração da palavra-passe.
- [x] Script de criação do primeiro administrador.
- [x] Documentação Swagger.
- [ ] Paginação e ordenação do catálogo local.

### Frontend

- [x] Página de login.
- [x] Página de registo.
- [x] Login com Google.
- [x] Gestão da sessão e logout.
- [x] Header e navegação.
- [x] Página inicial.
- [x] Catálogo de livros.
- [x] Pesquisa e filtros.
- [x] Integração Open Library.
- [x] Página de detalhes dos livros.
- [x] Biblioteca pessoal.
- [x] Críticas e classificações.
- [x] Listas de leitura.
- [x] Página de clubes.
- [x] Página individual dos clubes.
- [x] Gestão de sessões e inscrições.
- [x] Chat em tempo real.
- [x] Página de perfil.
- [x] Edição do perfil e da palavra-passe.
- [ ] Backoffice de administração.
- [ ] Paginação e ordenação do catálogo local.
- [ ] Opção de importação manual no detalhe de livros externos.

### Revisão final

- [ ] Revisão da interface e responsividade.
- [ ] Revisão das validações e mensagens de erro.
- [ ] Testes finais de integração.
- [ ] Revisão da documentação.

---

## 17. Melhorias futuras

- Personalização da fotografia de perfil.
- Recuperação de palavra-passe.
- Notificações de novas sessões.
- Recomendações personalizadas com base no histórico de leitura.
- Testes automatizados.
- Melhorias de acessibilidade.
- Implementação de mecanismos adicionais de segurança.
- Disponibilização da aplicação num ambiente de produção.

---

## 18. Referências

- [Node.js](https://nodejs.org/)
- [Express.js](https://expressjs.com/)
- [MySQL](https://www.mysql.com/)
- [JWT](https://jwt.io/)
- [Socket.IO](https://socket.io/)
- [Swagger](https://swagger.io/)
- [Open Library](https://openlibrary.org/)
- [Google Identity Services](https://developers.google.com/identity)

---

## 19. Contexto académico

Projeto desenvolvido no âmbito da unidade curricular de Programação de Sistemas Informáticos.

**Curso:** CTeSP em Programação de Sistemas Informáticos.

**Instituição:** Instituto Politécnico de Setúbal.

**Ano letivo:** 2026/2027.