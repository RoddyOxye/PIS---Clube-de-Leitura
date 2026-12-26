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
const http = require('http');
const app = express();
const server = http.createServer(app);
iniciarChat(server);
const porta = 3000;
const host = '127.0.0.1';

app.use(express.json());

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
app.use('/api-docs', swaggerUI.serve, swaggerUI.setup(swaggerDocument));

server.listen(porta, host, () => {
    console.log(`Servidor disponível em http://${host}:${porta}`);
});