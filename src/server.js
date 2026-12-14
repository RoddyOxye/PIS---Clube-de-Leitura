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

app.get('/api/livros/:id', async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id) || id < 1) {
        return res.status(400).json({ mensagem: 'ID inválido.'});
    }
    try {
        const [livro] = await db.execute(
            'SELECT id_livro, titulo, isbn, ano_publicacao, capa_url FROM livro WHERE id_livro = ?',
            [id]
        );
        if (livro.length === 0) {
            return res.status(404).json({ mensagem: 'Livro não encontrado.' });
        }
        res.json(livro[0]);
    } catch (error) {
        console.error('Erro ao consultar livro:', error);
        res.status(500).json({ mensagem: 'Não foi possível carregar o livro.' });
    }
});

app.get('/api/autores', async (req, res) => {
    try {
        const [autores] = await db.execute(
            'SELECT id_autor, nome FROM autor ORDER BY nome'
        );
        res.json(autores);
    } catch (error) {
        console.error('Erro ao consultar autores: ', error.mensage);
        res.status(500).json({ mensagem: 'Não foi possivel carregar os autores.'});
    }
});

app.get('/api/generos', async (req, res) => {
    try {
        const [generos] = await db.execute (
            'SELECT id_genero, nome FROM genero ORDER BY nome'
        );
        res.json(generos)
    } catch (error) {
        console.error('Erro ao consultar géneros:', error.message);
        res.status(500).json({mensagem: 'Não foi possivel carregar os géneros.'});
    }
});

app.listen(port, () => {
    console.log('Servidor disponível em http://localhost:' + port);
})