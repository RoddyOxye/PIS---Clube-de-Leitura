const express = require('express');
const swaggerUI = require('swagger-ui-express');
const swaggerDocument = require('./swagger');
const livros = require('./livros');
const autores = require('./autores');
const generos = require('./generos');
const utilizadores = require('./utilizadores');
const criticas = require('./criticas');
const biblioteca = require('./biblioteca');
const listas = require('./listas');
const clubes = require('./clubes');
const sessoes = require('./sessoes');
const iniciarChat = require('./chat');
const openlibrary = require('./openlibrary');
const http = require('http');
const app = express();
const server = http.createServer(app);
iniciarChat(server);
const porta = 3000;
const host = '127.0.0.1';
const path = require('path');

app.use(express.json());
app.use(express.static(path.join(__dirname, '../public')));

app.get('/api/estado', (req, res) => {
    res.json({
        mensagem: 'API do Clube de Leitura a funcionar!'
    });
});

app.use('/api/livros', livros);
app.use('/api/autores', autores);
app.use('/api/generos', generos);
app.use('/api/utilizadores', utilizadores);
app.use('/api/criticas', criticas);
app.use('/api/biblioteca', biblioteca);
app.use('/api/listas', listas);
app.use('/api/sessoes', sessoes);
app.use('/api/clubes', clubes);
app.use('/api/openlibrary', openlibrary);
app.use('/api-docs', swaggerUI.serve, swaggerUI.setup(swaggerDocument));

app.use('/api', (req, res) => {
    res.status(404).json({
        mensagem: 'Rota não encontrada.'
    });
});

app.use((erro, req, res, next) => {
    if (res.headersSent) {
        return next(erro);
    }

    if (erro.type === 'entity.parse.failed') {
        return res.status(400).json({
            mensagem: 'JSON inválido.'
        });
    }

    if (erro.type === 'entity.too.large') {
        return res.status(413).json({
            mensagem: 'Pedido demasiado grande.'
        });
    }

    console.error(erro);

    res.status(500).json({
        mensagem: 'Erro interno do servidor.'
    });
});

server.listen(porta, host, () => {
    console.log(`Servidor disponível em http://${host}:${porta}`);
});