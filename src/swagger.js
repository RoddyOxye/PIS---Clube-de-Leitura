const { response } = require("express");

module.exports = {
    openapi: '3.0.3',
    info: {
        title: 'Clube de Leitura',
        version: '1.0.0',
        description: 'API para o Clube de Leitura'
    },
    paths: {
        '/api/livros': {
            get: {
                summary: 'Listar livros',
                tags: ['Livros'],
                responses: {
                    '200' : {
                        description: 'Lista de livros devolvida em JSON',
                    },
                    '500' : {
                        description: 'Erro ao consultar livros',
                    },
                },
            },
            post: {
                summary: 'Criar um livro',
                tags: ['Livros'],
                requestBody: {
                    required: true,
                    content:{
                        'application/json': {
                            schema: {
                                type: 'object',
                                required: [ 'titulo', 'isbn', 'autores', 'generos' ],
                                properties: {
                                    titulo : { type: 'string', maxLength: 255 },
                                    isbn : { type: 'string', pattern:'^97[89][0-9]{10}$' },
                                    autores : {
                                        type: 'array', minItems:1, items: {
                                            type: 'integer', minimum: 1
                                        },
                                    },
                                    generos : {
                                        type: 'array',
                                        minItems:1, 
                                        items: { type: 'integer', minimum: 1 },
                                    },
                                },
                            },
                            example: {
                                titulo:'Livro de teste',
                                isbn: '9780000000002', 
                                autores: [1],
                                generos: [1],
                            },
                        },
                    },
                },
                responses: {
                    '201': { description: 'Livro criado. Devolve o ID do livro criado.'},
                    '400': { description: 'Dados inválidos ou autor ou género inexistentes.'},
                    '409': { description: 'Livro com o mesmo ISBN já existe.'},
                    '500': { description: 'Erro ao criar livro.'},
                },
            },
        },
        '/api/livros/{id}': {
            parameters: [
                    {
                        name: 'id',
                        in: 'path',
                        required: true,
                        schema: { type: 'integer', minimum: 1 },
                        example: 1,
                    },
                ],

            get: {
                summary: 'Consultar livro pelo ID',
                tags: ['Livros'],
                responses: {
                    '200': { description: 'Livro encontrado.'},
                    '400': { description: 'ID inválido.'},
                    '404': { description: 'Livro não encontrado.'},
                    '500': { description: 'Erro ao consultar livro.'},
                },
            },

            patch: {
                summary : 'Atualizar informações de um livro',
                tags: ['Livros'],
                requestBody : {
                    required : true,
                    content : {
                        'application/json' : {
                            schema: {
                                type: 'object',
                                required: ['titulo'],
                                properties: {
                                    titulo : { type: 'string', minLength: 1 , maxLength: 255 },
                                },
                            },
                            example: { titulo: 'Livro de teste editado'},
                        },
                    },
                },
                responses: {
                    '200' : { description : 'Livro editado com sucesso.'},
                    '400' : { description : 'ID ou titulo inválido!'},
                    '404' : { description : 'Livro não encontrado'},
                    '500' : { description : 'Não é possivel encontrar o Livro'},
                },
            },

            delete : {
                summary : 'Apagar um Livro',
                tags : ['Livros'],
                responses : {
                    '204' : { description : 'Livro apagado com sucesso.'},
                    '400' : { description : 'ID inválido!'},
                    '404' : { description : 'Livro não encontrado'},
                    '409' : { description : 'Livro associado a uma sessão!'},
                    '500' : { description : 'Não foi possivel apagar o Livro'},
                },
            },
            
        },
    },
};