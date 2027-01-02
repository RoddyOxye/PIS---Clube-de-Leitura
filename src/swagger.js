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

const isbn13 = {
    type: 'string',
    pattern: '^97[89][0-9]{10}$'
};

const listaIds = {
    type: 'array',
    minItems: 1,
    items: id
};

const ordenacaoLivros = {
    type: 'string',
    enum: [
        'titulo_asc',
        'titulo_desc',
        'ano_desc',
        'ano_asc',
        'classificacao_desc',
        'recentes'
    ],
    default: 'titulo_asc'
};

const camposLivro = {
    titulo: { type: 'string', maxLength: 255 },
    isbn: isbn13,
    ano_publicacao: { type: 'integer', nullable: true },
    sinopse: { type: 'string', nullable: true },
    numero_paginas: { type: 'integer', minimum: 1, nullable: true },
    capa_url: { type: 'string', nullable: true },
    autores: listaIds,
    generos: listaIds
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

const respostaPerfil = {
    description: 'Perfil do utilizador autenticado.',
    content: {
        'application/json': {
            schema: {
                type: 'object',
                properties: {
                    id_utilizador: id,
                    nome: { type: 'string' },
                    email: { type: 'string', format: 'email' },
                    perfil: {
                        type: 'string',
                        enum: ['leitor', 'administrador']
                    },
                    tem_password: {
                        type: 'boolean'
                    }
                }
            }
        }
    }
};

/* ==================== CORPO DOS PEDIDOS ==================== */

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

function bodyNome(maxLength, nome) {
    return body({
        nome: {
            type: 'string',
            maxLength
        }
    }, ['nome'], { nome });
}

const corpoPerfil = body({
    nome: {
        type: 'string',
        minLength: 1,
        maxLength: 120
    },
    password_atual: {
        type: 'string',
        format: 'password',
        minLength: 1,
        maxLength: 72
    },
    nova_password: {
        type: 'string',
        format: 'password',
        minLength: 8,
        maxLength: 72,
        description: 'Máximo de 72 bytes.'
    }
}, [], {
    nome: 'Novo nome'
});

const schemaPerfil =
    corpoPerfil.content['application/json'].schema;

schemaPerfil.additionalProperties = false;

schemaPerfil.oneOf = [
    {
        required: ['nome'],
        not: {
            anyOf: [
                { required: ['password_atual'] },
                { required: ['nova_password'] }
            ]
        }
    },
    {
        required: ['password_atual', 'nova_password']
    }
];

/* ==================== RESPOSTAS HTTP ==================== */

const respostasHTTP = {
    200: 'Pedido efetuado com sucesso.',
    201: 'Registo criado com sucesso.',
    204: 'Operação concluída sem conteúdo.',
    400: 'Dados inválidos.',
    401: 'Token não fornecido, inválido ou expirado. Credenciais inválidas.',
    403: 'Não tens permissão para realizar esta operação.',
    404: 'Registo não encontrado ou inacessível.',
    409: 'Conflito com um registo existente ou regra de negócio.',
    422: 'Dados insuficientes para concluir a operação.',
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
        ...opcoes,
        responses: {
            ...responses,
            ...opcoes.responses
        }
    };
}

function filtro(name, schema, description) {
    return {
        name,
        in: 'query',
        schema,
        description
    };
}

const apenasAdmin =
    'Operação exclusiva de administradores.';

const cabecalhosPaginacao = {
    'X-Total': {
        description: 'Número total de livros encontrados.',
        schema: {
            type: 'integer',
            minimum: 0
        }
    },

    'X-Pagina': {
        description: 'Página atual.',
        schema: {
            type: 'integer',
            minimum: 1
        }
    },

    'X-Limite': {
        description: 'Número máximo de livros por página.',
        schema: {
            type: 'integer',
            minimum: 1,
            maximum: 50
        }
    },

    'X-Total-Paginas': {
        description: 'Número total de páginas.',
        schema: {
            type: 'integer',
            minimum: 0
        }
    },

    'X-Tem-Mais': {
        description: 'Indica se existem mais resultados.',
        schema: {
            type: 'string',
            enum: ['true', 'false']
        }
    }
};

/* ==================== SWAGGER ==================== */

module.exports = {
    openapi: '3.0.3',

    info: {
        title: 'API do Clube de Leitura',
        version: '1.0.0',

        description: `
API para gestão do Clube de Leitura.

A autenticação é realizada através de JWT.

### Perfis de utilizador

- Leitor: acesso às funcionalidades de leitura e participação.
- Administrador: acesso adicional à gestão de livros, autores e géneros.

### Backoffice de administração

Disponível em /admin.html.

Permite criar, editar, pesquisar e eliminar livros,
autores e géneros, reutilizando os endpoints existentes.

As operações administrativas são protegidas através
do middleware de autorização por perfil.

O primeiro administrador é configurado através do comando:

npm run criar-admin -- email@example.com

### Catálogo local

Permite pesquisar, filtrar, paginar e ordenar livros
existentes na base de dados.

A paginação é opcional para manter a compatibilidade
com as restantes funcionalidades da aplicação.

Quando são utilizados os parâmetros pagina ou limite,
a API devolve um array de livros e cabeçalhos HTTP
com informações sobre a paginação.

### Open Library

Pesquisa e importação automática de livros através
da API externa Open Library.

Qualquer utilizador autenticado pode importar um livro
pelo ISBN. Caso já exista, é devolvido o ID do livro.

Os livros importados são inicialmente associados
ao género Por classificar.

### Chat em tempo real (Socket.IO)

O chat utiliza uma ligação Socket.IO autenticada
através de auth.token.

Eventos disponíveis:

- historico: consulta as últimas 100 mensagens do clube.
- enviarMensagem: recebe um objeto com id_clube e texto.
- novaMensagem: envia mensagens aos membros do clube.

Apenas membros do clube podem enviar e consultar mensagens.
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
                    description:
                        'Os novos utilizadores são registados como leitores.',

                    requestBody: body({
                        nome: {
                            type: 'string',
                            maxLength: 120
                        },
                        email: {
                            type: 'string',
                            format: 'email'
                        },
                        password: {
                            type: 'string',
                            minLength: 8,
                            maxLength: 72,
                            description: 'Máximo de 72 bytes.'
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
                        email: {
                            type: 'string',
                            format: 'email'
                        },
                        password: {
                            type: 'string'
                        }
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
                    description: 'Devolve o Client ID público.',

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
                [200, 401, 500],
                {
                    responses: {
                        200: respostaPerfil
                    }
                }
            ),

            patch: operacao(
                'Utilizadores', 'Atualizar perfil',
                [200, 400, 401, 403, 404, 409, 500],
                {
                    description:
                        'Permite alterar o nome e/ou a palavra-passe do próprio utilizador. A alteração da palavra-passe exige a palavra-passe atual e não está disponível para contas exclusivamente Google.',

                    requestBody: corpoPerfil,

                    responses: {
                        200: respostaPerfil,
                        400: {
                            description:
                                'Dados inválidos ou palavra-passe atual incorreta.'
                        },
                        403: {
                            description:
                                'Conta sem palavra-passe própria.'
                        }
                    }
                }
            )
        },

        '/api/utilizadores/perfil/clubes': {
            get: operacao(
                'Utilizadores', 'Consultar os meus clubes',
                [200, 401, 500],
                {
                    description:
                        'Devolve os clubes a que o utilizador autenticado pertence.',

                    responses: {
                        200: {
                            description: 'Lista de clubes pessoais.',

                            content: {
                                'application/json': {
                                    schema: {
                                        type: 'array',
                                        items: {
                                            type: 'object',
                                            properties: {
                                                id_clube: id,
                                                nome: {
                                                    type: 'string'
                                                },
                                                id_criador: id,
                                                total_membros: {
                                                    type: 'integer'
                                                }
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

        // ==================== LIVROS ====================

        '/api/livros': {
            get: operacao(
                'Livros', 'Listar, pesquisar e ordenar livros',
                [200, 400, 401, 500],
                {
                    description: `
Disponível para todos os utilizadores autenticados.

Permite pesquisar por título, ISBN ou autor,
filtrar por género e autor e ordenar os resultados.

Sem os parâmetros pagina e limite são devolvidos
todos os livros correspondentes à pesquisa.

Quando é indicado um destes parâmetros,
a paginação é ativada.

Valores utilizados quando a paginação está ativa:

- Página: 1, caso não seja indicada.
- Limite: 15, caso não seja indicado.

As informações adicionais são devolvidas
através dos cabeçalhos HTTP.
                    `,

                    parameters: [
                        filtro('pesquisa', {
                            type: 'string',
                            maxLength: 255
                        }, 'Título, ISBN ou autor'),

                        filtro(
                            'genero',
                            id,
                            'ID do género'
                        ),

                        filtro(
                            'autor',
                            id,
                            'ID do autor'
                        ),

                        filtro('pagina', {
                            type: 'integer',
                            minimum: 1,
                            maximum: 100000
                        }, 'Número da página'),

                        filtro('limite', {
                            type: 'integer',
                            minimum: 1,
                            maximum: 50
                        }, 'Número máximo de livros por página'),

                        filtro(
                            'ordenacao',
                            ordenacaoLivros,
                            'Ordenação dos resultados'
                        )
                    ],

                    responses: {
                        200: {
                            description:
                                'Lista de livros. Os cabeçalhos de paginação são devolvidos apenas quando a paginação está ativa.',

                            headers: cabecalhosPaginacao,

                            content: {
                                'application/json': {
                                    schema: {
                                        type: 'array',
                                        items: {
                                            type: 'object'
                                        }
                                    }
                                }
                            }
                        },

                        400: {
                            description:
                                'Pesquisa, filtro, página, limite ou ordenação inválidos.'
                        }
                    }
                }
            ),

            post: operacao(
                'Livros', 'Criar livro',
                [201, 400, 401, 403, 409, 500],
                {
                    description: apenasAdmin,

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
                    description:
                        'Devolve os detalhes, autores, géneros e classificações.'
                }
            ),

            patch: operacao(
                'Livros', 'Editar livro',
                [200, 400, 401, 403, 404, 409, 500],
                {
                    description: apenasAdmin,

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
                    description:
                        'Apenas administradores. A eliminação remove também as críticas, estados de leitura e associações às listas. Não é possível eliminar livros associados a sessões.'
                }
            )
        },

        // ==================== OPEN LIBRARY ====================

        '/api/openlibrary': {
            get: operacao(
                'Open Library', 'Pesquisar livros externos',
                [200, 400, 401, 429, 500, 502, 504],
                {
                    description:
                        'Pesquisa até 15 livros por página na Open Library.',

                    parameters: [
                        {
                            ...filtro('pesquisa', {
                                type: 'string',
                                minLength: 2,
                                maxLength: 255
                            }, 'Título, autor ou ISBN'),

                            required: true,
                            example: 'Harry Potter'
                        },

                        filtro('pagina', {
                            type: 'integer',
                            minimum: 1,
                            maximum: 100,
                            default: 1
                        }, 'Página de resultados')
                    ],

                    responses: {
                        200: {
                            description:
                                'Lista de livros da página solicitada.',

                            headers: {
                                'X-Tem-Mais': {
                                    description:
                                        'Indica se existem mais páginas disponíveis.',

                                    schema: {
                                        type: 'string',
                                        enum: ['true', 'false']
                                    }
                                }
                            },

                            content: {
                                'application/json': {
                                    schema: {
                                        type: 'array',
                                        items: {
                                            type: 'object'
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            )
        },

        '/api/openlibrary/importar': {
            post: operacao(
                'Open Library', 'Importar automaticamente um livro',
                [200, 201, 400, 401, 404, 422, 429, 500, 502, 504],
                {
                    description:
                        'Importa um livro pelo ISBN ou devolve o ID do livro existente. Disponível para todos os utilizadores autenticados.',

                    requestBody: body({
                        isbn: isbn13
                    }, ['isbn'], {
                        isbn: '9780140328721'
                    }),

                    responses: {
                        200: {
                            description:
                                'Livro já disponível no catálogo.',

                            content: {
                                'application/json': {
                                    example: {
                                        id_livro: 5,
                                        titulo: 'Fantastic Mr. Fox',
                                        importado: false,
                                        mensagem: 'Livro já disponível no catálogo.'
                                    }
                                }
                            }
                        },

                        201: {
                            description:
                                'Livro importado com sucesso.',

                            content: {
                                'application/json': {
                                    example: {
                                        id_livro: 5,
                                        titulo: 'Fantastic Mr. Fox',
                                        importado: true,
                                        mensagem: 'Livro importado com sucesso.'
                                    }
                                }
                            }
                        }
                    }
                }
            )
        },

        // ==================== AUTORES ====================

        '/api/autores': {
            get: operacao(
                'Autores', 'Listar autores',
                [200, 401, 500],
                {
                    description:
                        'Disponível para todos os utilizadores autenticados.'
                }
            ),

            post: operacao(
                'Autores', 'Criar autor',
                [201, 400, 401, 403, 500],
                {
                    description: apenasAdmin,

                    requestBody: bodyNome(
                        150,
                        'Autor de teste'
                    )
                }
            )
        },

        '/api/autores/{id}': {
            parameters: [parametroId],

            patch: operacao(
                'Autores', 'Editar autor',
                [200, 400, 401, 403, 404, 500],
                {
                    description: apenasAdmin,

                    requestBody: bodyNome(
                        150,
                        'Autor editado'
                    )
                }
            ),

            delete: operacao(
                'Autores', 'Apagar autor',
                [204, 400, 401, 403, 404, 409, 500],
                {
                    description:
                        'Apenas administradores. Não é possível eliminar autores associados a livros.'
                }
            )
        },

        // ==================== GÉNEROS ====================

        '/api/generos': {
            get: operacao(
                'Géneros', 'Listar géneros',
                [200, 401, 500],
                {
                    description:
                        'Disponível para todos os utilizadores autenticados.'
                }
            ),

            post: operacao(
                'Géneros', 'Criar género',
                [201, 400, 401, 403, 409, 500],
                {
                    description: apenasAdmin,

                    requestBody: bodyNome(
                        100,
                        'Mistério'
                    )
                }
            )
        },

        '/api/generos/{id}': {
            parameters: [parametroId],

            patch: operacao(
                'Géneros', 'Editar género',
                [200, 400, 401, 403, 404, 409, 500],
                {
                    description: apenasAdmin,

                    requestBody: bodyNome(
                        100,
                        'Género editado'
                    )
                }
            ),

            delete: operacao(
                'Géneros', 'Apagar género',
                [204, 400, 401, 403, 404, 409, 500],
                {
                    description:
                        'Apenas administradores. Não é possível eliminar géneros associados a livros.'
                }
            )
        },

        // ==================== CRÍTICAS ====================

        '/api/criticas': {
            get: operacao(
                'Críticas', 'Listar críticas',
                [200, 400, 401, 500],
                {
                    parameters: [
                        filtro('id_livro', id, 'ID do livro')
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
                    description:
                        'Permite editar uma crítica do próprio utilizador.',

                    requestBody: body(camposCritica, [], {
                        classificacao: 4,
                        texto: 'Crítica atualizada.'
                    })
                }
            ),

            delete: operacao(
                'Críticas', 'Apagar crítica',
                [204, 400, 401, 404, 500],
                {
                    description:
                        'Permite eliminar uma crítica do próprio utilizador.'
                }
            )
        },

        // ==================== BIBLIOTECA ====================

        '/api/biblioteca': {
            get: operacao(
                'Biblioteca', 'Consultar biblioteca pessoal',
                [200, 400, 401, 500],
                {
                    parameters: [
                        filtro(
                            'estado',
                            estadoLeitura,
                            'Estado de leitura'
                        )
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
                    requestBody: bodyNome(
                        120,
                        'Os meus favoritos'
                    )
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
                    requestBody: bodyNome(
                        120,
                        'Lista editada'
                    )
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
            parameters: [
                parametroId,
                parametroIdLivro
            ],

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
                    description:
                        'O criador não pode abandonar o clube.'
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
                        filtro('id_clube', id, 'ID do clube')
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
                    }, [
                        'id_clube',
                        'id_livro',
                        'nome',
                        'data_hora'
                    ], {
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