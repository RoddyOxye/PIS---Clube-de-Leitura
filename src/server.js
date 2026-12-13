const express = require('express');
const app = express();
const port = 3000;
const db = require('./db');

app.get('/api/estado', (req, res) => {
    res.json({ mensagem: 'API do Clube de Leitura está a funcionar!' });
});

app.get('/api/livros', async (req, res) => {
    try {
        const [livros] = await db.execute(
            'SELECT id_livro, titulo, isbn, ano_publicacao, capa_url FROM livro ORDER BY titulo'
        );
        res.json(livros);
    } catch (error) {
        console.error('Erro ao consultar livros:', error);
        res.status(500).json({ mensagem: 'Não foi possivel carregar os livros.' });
    }
});

app.listen(port, () => {
    console.log('Servidor disponível em http://localhost:' + port);
})