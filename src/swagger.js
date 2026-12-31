const id = {
    type: 'integer',
    minimum: 1
};

const parametroId = {
    name: 'id',
    in: 'path',
    required: true,
    schema: id
};

const parametroIdLivro = {
    name: 'id_livro',
    in: 'path',
    required: true,
    schema: id
};

const estadoLeitura = {
    type: 'string',
    enum: ['quero_ler', 'a_ler', 'lido']
};

const camposLivro = {
    titulo: { type: 'string', maxLength: 255 },
    isbn: { type: 'string', pattern: '^97[89][0-9]{10}$' },
    ano_publicacao: { type: 'integer', nullable: true },
    sinopse: { type: 'string', nullable: true },
    numero_paginas: { type: 'integer', minimum: 1, nullable: true },
    capa_url: { type: 'string', nullable: true },
    autores: {
        type: 'array',
        minItems: 1,
        items: id
    },
    generos: {
        type: 'array',
        minItems: 1,
        items: id
    }
};

const camposCritica = {
    classificacao: { type: 'integer', minimum: 1, maximum: 5 },
    texto: { type: 'string', minLength: 1 }
};

const camposClube = {
    nome: { type: 'string', maxLength: 150 },
    id_livro_atual: {
        ...id,
        nullable: true
    }
};

const camposSessao = {
    nome: { type: 'string', maxLength: 150 },
    id_livro: id,
    data_hora: {
        type: 'string',
        example: '2027-01-15 18:30:00'
    }
};

// Corpo dos pedidos

function body(properties, required = [], example) {
    return {
        required: true,
        content: {
            'application/json': {
                schema: {
                    type: 'object',
                    minProperties: 1,
                    properties,
                    required
                },
                example
            }
        }
    };
}

// Respostas HTTP

const respostasHTTP = {
    200: 'Pedido efetuado com sucesso.',
    201: 'Registo criado com sucesso.',
    204: 'Registo eliminado com sucesso.',
    400: 'Dados inválidos.',
    401: 'Token não fornecido, inválido ou expirado. Credenciais inválidas.',
    403: 'Não tens permissão para realizar esta operação.',
    404: 'Registo não encontrado ou inacessível.',
    409: 'Conflito com um registo existente ou regra de negócio.',
    429: 'Limite de pedidos atingido.',
    500: 'Erro interno do servidor.',
    502: 'Erro ao comunicar com a API externa.',
    504: 'A API externa demorou demasiado a responder.'
};

function operacao(tag, summary, codigos, opcoes = {}) {
    const responses = {};

    for (const codigo of codigos) {
        responses[codigo] = {
            description: respostasHTTP[codigo]
        };
    }

    return {
        tags: [tag],
        summary,
        responses,
        ...opcoes
    };
}

module.exports = {
    openapi: '3.0.3',

    info: {
        title: 'API do Clube de Leitura',
        version: '1.0.0',
        description: `
API para gestão do Clube de Leitura.

A autenticação é realizada através de JWT.

### Open Library

Integração com a API externa Open Library para pesquisa
de livros, autores e ISBN.

### Chat em tempo real (Socket.IO)

O chat utiliza uma ligação Socket.IO autenticada através
de auth.token.

Eventos disponíveis:

- historico: recebe o ID do clube e devolve as últimas 100 mensagens.
- enviarMensagem: recebe um objeto com id_clube e texto.
- novaMensagem: envia uma nova mensagem aos membros do clube.

Apenas membros do clube podem enviar e consultar mensagens.
O chat é testado separadamente das rotas REST.
        `
    },

    servers: [
        {
            url: 'http://127.0.0.1:3000',
            description: 'Servidor local'
        }
    ],

    components: {
        securitySchemes: {
            bearerAuth: {
                type: 'http',
                scheme: 'bearer',
                bearerFormat: 'JWT'
            }
        }
    },

    security: [
        { bearerAuth: [] }
    ],

    tags: [
        { name: 'Estado' },
        { name: 'Utilizadores' },
        { name: 'Livros' },
        { name: 'Open Library' },
        { name: 'Autores' },
        { name: 'Géneros' },
        { name: 'Críticas' },
        { name: 'Biblioteca' },
        { name: 'Listas' },
        { name: 'Clubes' },
        { name: 'Sessões' }
    ],

    paths: {

        // ==================== ESTADO ====================

        '/api/estado': {
            get: operacao(
                'Estado', 'Verificar estado da API',
                [200],
                { security: [] }
            )
        },

        // ==================== UTILIZADORES ====================

        '/api/utilizadores/registo': {
            post: operacao(
                'Utilizadores', 'Registar utilizador',
                [201, 400, 409, 500],
                {
                    security: [],
                    requestBody: body({
                        nome: { type: 'string', maxLength: 120 },
                        email: { type: 'string', format: 'email' },
                        password: {
                            type: 'string',
                            minLength: 15,
                            maxLength: 72
                        }
                    }, ['nome', 'email', 'password'], {
                        nome: 'Utilizador Teste',
                        email: 'teste@example.com',
                        password: 'PasswordTeste123!'
                    })
                }
            )
        },

        '/api/utilizadores/login': {
            post: operacao(
                'Utilizadores', 'Iniciar sessão',
                [200, 400, 401, 500],
                {
                    security: [],
                    requestBody: body({
                        email: { type: 'string', format: 'email' },
                        password: { type: 'string' }
                    }, ['email', 'password'], {
                        email: 'teste@example.com',
                        password: 'PasswordTeste123!'
                    })
                }
            )
        },

        '/api/utilizadores/google': {
            post: operacao(
                'Utilizadores', 'Iniciar sessão com Google',
                [200, 400, 401, 409, 500],
                {
                    security: [],
                    requestBody: body({
                        idToken: { type: 'string' }
                    }, ['idToken'])
                }
            )
        },

        '/api/utilizadores/google/config': {
            get: operacao(
                'Utilizadores', 'Consultar configuração do Google',
                [200],
                {
                    security: [],
                    description: 'Devolve o Client ID público utilizado pelo frontend.',
                    responses: {
                        200: {
                            description: 'Configuração do Google.',
                            content: {
                                'application/json': {
                                    schema: {
                                        type: 'object',
                                        properties: {
                                            clientId: {
                                                type: 'string',
                                                nullable: true
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            )
        },

        '/api/utilizadores/perfil': {
            get: operacao(
                'Utilizadores', 'Consultar perfil',
                [200, 401, 500]
            )
        },

        // ==================== LIVROS ====================

        '/api/livros': {
            get: operacao(
                'Livros', 'Listar e pesquisar livros',
                [200, 400, 401, 500],
                {
                    parameters: [
                        {
                            name: 'pesquisa',
                            in: 'query',
                            schema: {
                                type: 'string',
                                maxLength: 255
                            },
                            description: 'Pesquisar por título, ISBN ou autor'
                        },
                        {
                            name: 'genero',
                            in: 'query',
                            schema: id,
                            description: 'Filtrar pelo ID do género'
                        },
                        {
                            name: 'autor',
                            in: 'query',
                            schema: id,
                            description: 'Filtrar pelo ID do autor'
                        }
                    ]
                }
            ),

            post: operacao(
                'Livros', 'Criar livro',
                [201, 400, 401, 403, 409, 500],
                {
                    description: 'Apenas administradores.',
                    requestBody: body(
                        camposLivro,
                        ['titulo', 'isbn', 'autores', 'generos'],
                        {
                            titulo: 'Livro de teste',
                            isbn: '9780000000026',
                            ano_publicacao: 2026,
                            sinopse: 'Sinopse de exemplo.',
                            numero_paginas: 200,
                            capa_url: null,
                            autores: [1],
                            generos: [1]
                        }
                    )
                }
            )
        },

        '/api/livros/{id}': {
            parameters: [parametroId],

            get: operacao(
                'Livros', 'Consultar livro',
                [200, 400, 401, 404, 500],
                {
                    description: 'Devolve os detalhes do livro, autores, géneros e classificações.'
                }
            ),

            patch: operacao(
                'Livros', 'Editar livro',
                [200, 400, 401, 403, 404, 409, 500],
                {
                    description: 'Apenas administradores.',
                    requestBody: body(camposLivro, [], {
                        titulo: 'Livro editado',
                        numero_paginas: 250
                    })
                }
            ),

            delete: operacao(
                'Livros', 'Apagar livro',
                [204, 400, 401, 403, 404, 409, 500],
                {
                    description: 'Apenas administradores.'
                }
            )
        },

        // ==================== OPEN LIBRARY ====================

        '/api/openlibrary': {
            get: operacao(
                'Open Library', 'Pesquisar livros externos',
                [200, 400, 401, 429, 500, 502, 504],
                {
                    description: 'Pesquisa até 15 livros na API externa Open Library.',
                    parameters: [
                        {
                            name: 'pesquisa',
                            in: 'query',
                            required: true,
                            schema: {
                                type: 'string',
                                minLength: 2,
                                maxLength: 255
                            },
                            description: 'Título, autor ou ISBN',
                            example: 'Harry Potter'
                        }
                    ]
                }
            )
        },

        // ==================== AUTORES ====================

        '/api/autores': {
            get: operacao(
                'Autores', 'Listar autores',
                [200, 401, 500]
            ),

            post: operacao(
                'Autores', 'Criar autor',
                [201, 400, 401, 403, 500],
                {
                    requestBody: body({
                        nome: { type: 'string', maxLength: 150 }
                    }, ['nome'], {
                        nome: 'Autor de teste'
                    })
                }
            )
        },

        '/api/autores/{id}': {
            parameters: [parametroId],

            patch: operacao(
                'Autores', 'Editar autor',
                [200, 400, 401, 403, 404, 500],
                {
                    requestBody: body({
                        nome: { type: 'string', maxLength: 150 }
                    }, ['nome'])
                }
            ),

            delete: operacao(
                'Autores', 'Apagar autor',
                [204, 400, 401, 403, 404, 409, 500]
            )
        },

        // ==================== GÉNEROS ====================

        '/api/generos': {
            get: operacao(
                'Géneros', 'Listar géneros',
                [200, 401, 500]
            ),

            post: operacao(
                'Géneros', 'Criar género',
                [201, 400, 401, 403, 409, 500],
                {
                    requestBody: body({
                        nome: { type: 'string', maxLength: 100 }
                    }, ['nome'], {
                        nome: 'Mistério'
                    })
                }
            )
        },

        '/api/generos/{id}': {
            parameters: [parametroId],

            patch: operacao(
                'Géneros', 'Editar género',
                [200, 400, 401, 403, 404, 409, 500],
                {
                    requestBody: body({
                        nome: { type: 'string', maxLength: 100 }
                    }, ['nome'])
                }
            ),

            delete: operacao(
                'Géneros', 'Apagar género',
                [204, 400, 401, 403, 404, 409, 500]
            )
        },

        // ==================== CRÍTICAS ====================

        '/api/criticas': {
            get: operacao(
                'Críticas', 'Listar críticas',
                [200, 400, 401, 500],
                {
                    parameters: [
                        {
                            name: 'id_livro',
                            in: 'query',
                            schema: id
                        }
                    ]
                }
            ),

            post: operacao(
                'Críticas', 'Criar crítica',
                [201, 400, 401, 404, 409, 500],
                {
                    requestBody: body({
                        id_livro: id,
                        ...camposCritica
                    }, ['id_livro', 'classificacao', 'texto'], {
                        id_livro: 1,
                        classificacao: 5,
                        texto: 'Gostei muito deste livro!'
                    })
                }
            )
        },

        '/api/criticas/{id}': {
            parameters: [parametroId],

            patch: operacao(
                'Críticas', 'Editar crítica',
                [200, 400, 401, 404, 500],
                {
                    requestBody: body(camposCritica, [], {
                        classificacao: 4,
                        texto: 'Crítica atualizada.'
                    })
                }
            ),

            delete: operacao(
                'Críticas', 'Apagar crítica',
                [204, 400, 401, 404, 500]
            )
        },

        // ==================== BIBLIOTECA ====================

        '/api/biblioteca': {
            get: operacao(
                'Biblioteca', 'Consultar biblioteca pessoal',
                [200, 400, 401, 500],
                {
                    parameters: [
                        {
                            name: 'estado',
                            in: 'query',
                            schema: estadoLeitura
                        }
                    ]
                }
            ),

            post: operacao(
                'Biblioteca', 'Adicionar livro à biblioteca',
                [201, 400, 401, 404, 409, 500],
                {
                    requestBody: body({
                        id_livro: id,
                        estado: estadoLeitura
                    }, ['id_livro', 'estado'], {
                        id_livro: 1,
                        estado: 'quero_ler'
                    })
                }
            )
        },

        '/api/biblioteca/{id}': {
            parameters: [
                {
                    ...parametroId,
                    description: 'ID do livro'
                }
            ],

            patch: operacao(
                'Biblioteca', 'Alterar estado de leitura',
                [200, 400, 401, 404, 500],
                {
                    requestBody: body({
                        estado: estadoLeitura
                    }, ['estado'], {
                        estado: 'lido'
                    })
                }
            ),

            delete: operacao(
                'Biblioteca', 'Remover livro da biblioteca',
                [204, 400, 401, 404, 500]
            )
        },

        // ==================== LISTAS ====================

        '/api/listas': {
            get: operacao(
                'Listas', 'Consultar listas pessoais',
                [200, 401, 500]
            ),

            post: operacao(
                'Listas', 'Criar lista',
                [201, 400, 401, 500],
                {
                    requestBody: body({
                        nome: { type: 'string', maxLength: 120 }
                    }, ['nome'], {
                        nome: 'Os meus favoritos'
                    })
                }
            )
        },

        '/api/listas/{id}': {
            parameters: [parametroId],

            get: operacao(
                'Listas', 'Consultar lista e respetivos livros',
                [200, 400, 401, 404, 500]
            ),

            patch: operacao(
                'Listas', 'Editar lista',
                [200, 400, 401, 404, 500],
                {
                    requestBody: body({
                        nome: { type: 'string', maxLength: 120 }
                    }, ['nome'])
                }
            ),

            delete: operacao(
                'Listas', 'Apagar lista',
                [204, 400, 401, 404, 500]
            )
        },

        '/api/listas/{id}/livros': {
            parameters: [parametroId],

            post: operacao(
                'Listas', 'Adicionar livro à lista',
                [201, 400, 401, 404, 409, 500],
                {
                    requestBody: body({
                        id_livro: id
                    }, ['id_livro'], {
                        id_livro: 1
                    })
                }
            )
        },

        '/api/listas/{id}/livros/{id_livro}': {
            parameters: [parametroId, parametroIdLivro],

            delete: operacao(
                'Listas', 'Remover livro da lista',
                [204, 400, 401, 404, 500]
            )
        },

        // ==================== CLUBES ====================

        '/api/clubes': {
            get: operacao(
                'Clubes', 'Listar clubes',
                [200, 401, 500]
            ),

            post: operacao(
                'Clubes', 'Criar clube',
                [201, 400, 401, 404, 500],
                {
                    requestBody: body(camposClube, ['nome'], {
                        nome: 'Clube de Fantasia',
                        id_livro_atual: 1
                    })
                }
            )
        },

        '/api/clubes/{id}': {
            parameters: [parametroId],

            get: operacao(
                'Clubes', 'Consultar clube',
                [200, 400, 401, 404, 500]
            ),

            patch: operacao(
                'Clubes', 'Editar clube',
                [200, 400, 401, 404, 500],
                {
                    description: 'Apenas o criador do clube.',
                    requestBody: body(camposClube, [], {
                        nome: 'Clube atualizado',
                        id_livro_atual: 2
                    })
                }
            ),

            delete: operacao(
                'Clubes', 'Apagar clube',
                [204, 400, 401, 404, 500],
                {
                    description: 'Apenas o criador do clube.'
                }
            )
        },

        '/api/clubes/{id}/membros': {
            parameters: [parametroId],

            get: operacao(
                'Clubes', 'Consultar membros do clube',
                [200, 400, 401, 404, 500]
            ),

            post: operacao(
                'Clubes', 'Aderir ao clube',
                [201, 400, 401, 404, 409, 500]
            ),

            delete: operacao(
                'Clubes', 'Sair do clube',
                [204, 400, 401, 404, 409, 500],
                {
                    description: 'O criador não pode abandonar o clube.'
                }
            )
        },

        // ==================== SESSÕES ====================

        '/api/sessoes': {
            get: operacao(
                'Sessões', 'Listar sessões',
                [200, 400, 401, 500],
                {
                    parameters: [
                        {
                            name: 'id_clube',
                            in: 'query',
                            schema: id,
                            description: 'Filtrar sessões pelo clube'
                        }
                    ]
                }
            ),

            post: operacao(
                'Sessões', 'Criar sessão',
                [201, 400, 401, 404, 500],
                {
                    description: 'Apenas o criador do clube.',
                    requestBody: body({
                        id_clube: id,
                        ...camposSessao
                    }, ['id_clube', 'id_livro', 'nome', 'data_hora'], {
                        id_clube: 1,
                        id_livro: 1,
                        nome: 'Discussão do primeiro capítulo',
                        data_hora: '2027-01-15 18:30:00'
                    })
                }
            )
        },

        '/api/sessoes/{id}': {
            parameters: [parametroId],

            get: operacao(
                'Sessões', 'Consultar sessão',
                [200, 400, 401, 404, 500]
            ),

            patch: operacao(
                'Sessões', 'Editar sessão',
                [200, 400, 401, 404, 500],
                {
                    description: 'Apenas o criador do clube.',
                    requestBody: body(camposSessao, [], {
                        nome: 'Sessão atualizada',
                        data_hora: '2027-01-16 19:00:00'
                    })
                }
            ),

            delete: operacao(
                'Sessões', 'Apagar sessão',
                [204, 400, 401, 404, 500],
                {
                    description: 'Apenas o criador do clube.'
                }
            )
        },

        '/api/sessoes/{id}/inscricoes': {
            parameters: [parametroId],

            get: operacao(
                'Sessões', 'Consultar participantes',
                [200, 400, 401, 404, 500]
            ),

            post: operacao(
                'Sessões', 'Inscrever-se na sessão',
                [201, 400, 401, 404, 409, 500]
            ),

            delete: operacao(
                'Sessões', 'Cancelar inscrição',
                [204, 400, 401, 404, 500]
            )
        }
    }
};