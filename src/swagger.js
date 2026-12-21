const idsAssociados = {
  type: 'array',
  minItems: 1,
  items: { type: 'integer', minimum: 1, maximum: 4294967295 },
};

const campos = {
  titulo: { type: 'string', minLength: 1, maxLength: 255 },
  isbn: {
    type: 'string',
    description: 'ISBN-10 ou ISBN-13 válido. A API guarda o valor em ISBN-13 sem hífenes.',
  },
  ano_publicacao: { type: 'integer', minimum: 1, maximum: 65535, nullable: true },
  sinopse: { type: 'string', nullable: true, description: 'Até 65 535 bytes em UTF-8.' },
  numero_paginas: { type: 'integer', minimum: 1, maximum: 65535, nullable: true },
  capa_url: {
    type: 'string',
    format: 'uri',
    maxLength: 2048,
    nullable: true,
    description: 'URL HTTP ou HTTPS da capa.',
  },
  autores: { ...idsAssociados, description: 'IDs dos autores escolhidos.' },
  generos: { ...idsAssociados, description: 'IDs dos géneros escolhidos.' },
};

const idLivro = { type: 'integer', minimum: 1, maximum: 4294967295 };
const camposObrigatorios = ['titulo', 'isbn', 'autores', 'generos'];
const erroJson = {
  type: 'object',
  required: ['mensagem'],
  properties: { mensagem: { type: 'string' } },
};

function respostaErro(descricao) {
  return {
    description: descricao,
    content: { 'application/json': { schema: erroJson } },
  };
}

const escritaLivros = {
  post: {
    summary: 'Criar um livro',
    tags: ['Livros'],
    requestBody: {
      required: true,
      content: {
        'application/json': {
          schema: {
            type: 'object',
            additionalProperties: false,
            required: camposObrigatorios,
            properties: campos,
          },
          example: {
            titulo: 'Livro de teste',
            isbn: '9780000000019',
            ano_publicacao: 2020,
            sinopse: 'Sinopse de exemplo.',
            numero_paginas: 250,
            capa_url: null,
            autores: [1],
            generos: [1],
          },
        },
      },
    },
    responses: {
      '201': {
        description: 'Livro criado.',
        headers: {
          Location: { description: 'Endereço do livro criado.', schema: { type: 'string' } },
        },
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['id_livro'],
              properties: { id_livro: idLivro },
            },
          },
        },
      },
      '400': respostaErro('Dados inválidos ou autor ou género inexistente.'),
      '409': respostaErro('Já existe um livro com esse ISBN.'),
      '500': respostaErro('Não foi possível criar o livro.'),
    },
  },
  patch: {
    summary: 'Editar os dados de um livro',
    description: 'Envia os campos a alterar. Se incluíres autores ou géneros, a lista enviada substitui a lista atual desse campo.',
    tags: ['Livros'],
    requestBody: {
      required: true,
      content: {
        'application/json': {
          schema: {
            type: 'object',
            minProperties: 1,
            additionalProperties: false,
            properties: campos,
          },
          example: {
            ano_publicacao: 2021,
            numero_paginas: 280,
            autores: [1, 2],
          },
        },
      },
    },
    responses: {
      '200': {
        description: 'Livro atualizado com os IDs dos autores e dos géneros.',
        content: {
          'application/json': {
            schema: {
              type: 'object',
              required: ['id_livro', ...Object.keys(campos)],
              properties: { id_livro: idLivro, ...campos },
            },
          },
        },
      },
      '400': respostaErro('ID ou dados inválidos, ou autor ou género inexistente.'),
      '404': respostaErro('Livro não encontrado.'),
      '409': respostaErro('Já existe um livro com esse ISBN.'),
      '500': respostaErro('Não foi possível editar o livro.'),
    },
  },
};

const parametroId = {
  name: 'id',
  in: 'path',
  required: true,
  schema: idLivro,
  example: 1,
};

function respostaJson(descricao, schema) {
  return {
    description: descricao,
    content: { 'application/json': { schema } },
  };
}

const propriedadesResumoLivro = {
  id_livro: idLivro,
  titulo: campos.titulo,
  isbn: campos.isbn,
  ano_publicacao: campos.ano_publicacao,
  capa_url: campos.capa_url,
};
const propriedadesDetalheLivro = {
  ...propriedadesResumoLivro,
  sinopse: campos.sinopse,
  numero_paginas: campos.numero_paginas,
};
const resumoLivro = {
  type: 'object',
  required: Object.keys(propriedadesResumoLivro),
  properties: propriedadesResumoLivro,
};
const detalheLivro = {
  type: 'object',
  required: Object.keys(propriedadesDetalheLivro),
  properties: propriedadesDetalheLivro,
};

function documentarCatalogo({ caminho, nome, grupo, campoId, limiteNome, nomeUnico }) {
  const nomeDoRegisto = { type: 'string', minLength: 1, maxLength: limiteNome };
  const registo = {
    type: 'object',
    required: [campoId, 'nome'],
    properties: {
      [campoId]: idLivro,
      nome: nomeDoRegisto,
    },
  };
  const requestBody = {
    required: true,
    content: {
      'application/json': {
        schema: {
          type: 'object',
          required: ['nome'],
          properties: { nome: nomeDoRegisto },
        },
        example: { nome: 'Nome de teste' },
      },
    },
  };
  const conflitoDeNome = nomeUnico
    ? { '409': respostaErro('Já existe um género com esse nome.') }
    : {};

  return {
    [caminho]: {
      get: {
        summary: 'Listar ' + grupo.toLowerCase(),
        tags: [grupo],
        responses: {
          '200': respostaJson('Lista devolvida.', { type: 'array', items: registo }),
          '500': respostaErro('Não foi possível carregar a lista.'),
        },
      },
      post: {
        summary: 'Criar ' + nome,
        tags: [grupo],
        requestBody,
        responses: {
          '201': respostaJson('Registo criado.', registo),
          '400': respostaErro('Nome inválido.'),
          ...conflitoDeNome,
          '500': respostaErro('Não foi possível criar o registo.'),
        },
      },
    },
    [caminho + '/{id}']: {
      parameters: [parametroId],
      patch: {
        summary: 'Editar ' + nome,
        tags: [grupo],
        requestBody,
        responses: {
          '200': respostaJson('Registo atualizado.', registo),
          '400': respostaErro('ID ou nome inválido.'),
          '404': respostaErro('Registo não encontrado.'),
          ...conflitoDeNome,
          '500': respostaErro('Não foi possível editar o registo.'),
        },
      },
      delete: {
        summary: 'Apagar ' + nome,
        tags: [grupo],
        responses: {
          '204': { description: 'Registo apagado. A resposta vem vazia.' },
          '400': respostaErro('ID inválido.'),
          '404': respostaErro('Registo não encontrado.'),
          '409': respostaErro('O registo está associado a um livro.'),
          '500': respostaErro('Não foi possível apagar o registo.'),
        },
      },
    },
  };
}

module.exports = {
  openapi: '3.0.3',
  info: {
    title: 'API do Clube de Leitura',
    version: '1.0.0',
  },
  tags: [
    { name: 'Livros' },
    { name: 'Autores' },
    { name: 'Géneros' },
    { name: 'Estado da API' },
  ],
  paths: {
    '/api/estado': {
      get: {
        summary: 'Verificar o estado da API',
        tags: ['Estado da API'],
        responses: {
          '200': respostaJson('API disponível.', {
            type: 'object',
            required: ['mensagem'],
            properties: { mensagem: { type: 'string' } },
          }),
        },
      },
    },
    '/api/livros': {
      get: {
        summary: 'Listar livros',
        tags: ['Livros'],
        responses: {
          '200': respostaJson('Lista de livros devolvida.', {
            type: 'array',
            items: resumoLivro,
          }),
          '500': respostaErro('Não foi possível carregar os livros.'),
        },
      },
      post: escritaLivros.post,
    },
    '/api/livros/{id}': {
      parameters: [parametroId],
      get: {
        summary: 'Consultar um livro pelo ID',
        tags: ['Livros'],
        responses: {
          '200': respostaJson('Livro encontrado.', detalheLivro),
          '400': respostaErro('ID inválido.'),
          '404': respostaErro('Livro não encontrado.'),
          '500': respostaErro('Não foi possível carregar o livro.'),
        },
      },
      patch: escritaLivros.patch,
      delete: {
        summary: 'Apagar um livro',
        tags: ['Livros'],
        responses: {
          '204': { description: 'Livro apagado. A resposta vem vazia.' },
          '400': respostaErro('ID inválido.'),
          '404': respostaErro('Livro não encontrado.'),
          '409': respostaErro('O livro está associado a uma sessão.'),
          '500': respostaErro('Não foi possível apagar o livro.'),
        },
      },
    },
    ...documentarCatalogo({
      caminho: '/api/autores',
      nome: 'autor',
      grupo: 'Autores',
      campoId: 'id_autor',
      limiteNome: 150,
      nomeUnico: false,
    }),
    ...documentarCatalogo({
      caminho: '/api/generos',
      nome: 'género',
      grupo: 'Géneros',
      campoId: 'id_genero',
      limiteNome: 100,
      nomeUnico: true,
    }),
  },
};