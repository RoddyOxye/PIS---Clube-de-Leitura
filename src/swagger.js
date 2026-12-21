const camposLivro = {
    titulo: { type: 'string', minLength: 1, maxLength: 255 },
    isbn: { type: 'string', pattern: '^97[89][0-9]{10}$' },
    ano_publicacao: { type: 'integer', minimum: 1, maximum: 65535, nullable: true },
    sinopse: { type: 'string', nullable: true },
    numero_paginas: { type: 'integer', minimum: 1, maximum: 65535, nullable: true },
    capa_url: { type: 'string', format: 'uri', maxLength: 2048, nullable: true },
    autores: {
        type: 'array',
        minItems: 1,
        items: { type: 'integer', minimum: 1 }
    },
    generos: {
        type: 'array',
        minItems: 1,
        items: { type: 'integer', minimum: 1 }
    }
};

const parametroId = {
    name: 'id',
    in: 'path',
    required: true,
    schema: { type: 'integer', minimum: 1 },
    example: 1
};

module.exports = {
    openapi: '3.0.3',

    info: {
        title: 'API do Clube de Leitura',
        version: '1.0.0',
        description: 'API para gestão do Clube de Leitura'
    },

    paths: {

        // ESTADO DA API

        '/api/estado': {
            get: {
                summary: 'Verificar o estado da API',
                tags: ['Estado'],
                responses: {
                    '200': { description: 'API disponível.' }
                }
            }
        },

        // LIVROS

        '/api/livros': {
            get: {
                summary: 'Listar livros',
                tags: ['Livros'],
                responses: {
                    '200': { description: 'Lista de livros.' },
                    '500': { description: 'Erro ao consultar livros.' }
                }
            },

            post: {
                summary: 'Criar um livro',
                tags: ['Livros'],
                requestBody: {
                    required: true,
                    content: {
                        'application/json': {
                            schema: {
                                type: 'object',
                                required: ['titulo', 'isbn', 'autores', 'generos'],
                                properties: camposLivro
                            },
                            example: {
                                titulo: 'Livro de teste',
                                isbn: '9780000000026',
                                ano_publicacao: 2026,
                                sinopse: 'Sinopse de exemplo.',
                                numero_paginas: 200,
                                capa_url: null,
                                autores: [1],
                                generos: [1]
                            }
                        }
                    }
                },
                responses: {
                    '201': {
                        description: 'Livro criado com sucesso.',
                        content: {
                            'application/json': {
                                example: { id_livro: 5 }
                            }
                        }
                    },
                    '400': { description: 'Dados inválidos.' },
                    '409': { description: 'ISBN já existente.' },
                    '500': { description: 'Erro ao criar livro.' }
                }
            }
        },

        '/api/livros/{id}': {
            parameters: [parametroId],

            get: {
                summary: 'Consultar um livro pelo ID',
                tags: ['Livros'],
                responses: {
                    '200': { description: 'Livro encontrado.' },
                    '400': { description: 'ID inválido.' },
                    '404': { description: 'Livro não encontrado.' },
                    '500': { description: 'Erro ao consultar livro.' }
                }
            },

            patch: {
                summary: 'Editar um livro',
                tags: ['Livros'],
                requestBody: {
                    required: true,
                    content: {
                        'application/json': {
                            schema: {
                                type: 'object',
                                minProperties: 1,
                                properties: camposLivro
                            },
                            example: {
                                titulo: 'Livro editado',
                                ano_publicacao: 2025,
                                numero_paginas: 250
                            }
                        }
                    }
                },
                responses: {
                    '200': {
                        description: 'Livro atualizado com sucesso.',
                        content: {
                            'application/json': {
                                example: {
                                    mensagem: 'Livro atualizado com sucesso.'
                                }
                            }
                        }
                    },
                    '400': { description: 'Dados ou ID inválidos.' },
                    '404': { description: 'Livro não encontrado.' },
                    '409': { description: 'ISBN já existente.' },
                    '500': { description: 'Erro ao editar livro.' }
                }
            },

            delete: {
                summary: 'Apagar um livro',
                tags: ['Livros'],
                responses: {
                    '204': { description: 'Livro apagado.' },
                    '400': { description: 'ID inválido.' },
                    '404': { description: 'Livro não encontrado.' },
                    '409': { description: 'Livro associado a uma sessão.' },
                    '500': { description: 'Erro ao apagar livro.' }
                }
            }
        }
    }
};

// AUTORES E GÉNEROS

for (const { caminho, nome, tag, limite } of [
    { caminho: '/api/autores', nome: 'autor', tag: 'Autores', limite: 150 },
    { caminho: '/api/generos', nome: 'género', tag: 'Géneros', limite: 100 }
]) {

    const requestBody = {
        required: true,
        content: {
            'application/json': {
                schema: {
                    type: 'object',
                    required: ['nome'],
                    properties: {
                        nome: {
                            type: 'string',
                            minLength: 1,
                            maxLength: limite
                        }
                    }
                },
                example: {
                    nome: 'Nome de teste'
                }
            }
        }
    };

    const conflito = nome === 'género'
        ? { '409': { description: 'Género já existente.' } }
        : {};

    module.exports.paths[caminho] = {

        get: {
            summary: 'Listar ' + tag.toLowerCase(),
            tags: [tag],
            responses: {
                '200': { description: 'Lista devolvida com sucesso.' },
                '500': { description: 'Erro ao consultar registos.' }
            }
        },

        post: {
            summary: 'Criar ' + nome,
            tags: [tag],
            requestBody,
            responses: {
                '201': { description: 'Registo criado.' },
                '400': { description: 'Nome inválido.' },
                ...conflito,
                '500': { description: 'Erro ao criar registo.' }
            }
        }
    };

    module.exports.paths[caminho + '/{id}'] = {
        parameters: [parametroId],

        patch: {
            summary: 'Editar ' + nome,
            tags: [tag],
            requestBody,
            responses: {
                '200': { description: 'Registo atualizado.' },
                '400': { description: 'Dados inválidos.' },
                '404': { description: 'Registo não encontrado.' },
                ...conflito,
                '500': { description: 'Erro ao editar registo.' }
            }
        },

        delete: {
            summary: 'Apagar ' + nome,
            tags: [tag],
            responses: {
                '204': { description: 'Registo apagado.' },
                '400': { description: 'ID inválido.' },
                '404': { description: 'Registo não encontrado.' },
                '409': { description: 'Registo associado a um livro.' },
                '500': { description: 'Erro ao apagar registo.' }
            }
        }
    };
}