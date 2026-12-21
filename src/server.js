const express = require('express');
const swaggerUI = require('swagger-ui-express');

const db = require('./db');
const { criarLivro, editarLivro } = require('./livros');
const autores = require('./autores');
const swaggerDocument = require('./swagger');

const app = express();
const porta = 3000;
const host = '127.0.0.1';

app.use(express.json());

app.get('/api/estado', (req, res) => {
    res.json({ mensagem: 'API do Clube de Leitura a funcionar!' });
});

app.get('/api/livros', async (req, res) => {
    try {
        const [livros] = await db.execute(
            'SELECT id_livro, titulo, isbn, ano_publicacao, capa_url FROM livro ORDER BY titulo'
        );

        res.json(livros);
    } catch (erro) {
        console.error(erro);
        res.status(500).json({ mensagem: 'Erro ao consultar livros.' });
    }
});

app.get('/api/livros/:id', async (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isSafeInteger(id) || id < 1) {
        return res.status(400).json({ mensagem: 'ID inválido.' });
    }

    try {
        const [livros] = await db.execute(
            'SELECT * FROM livro WHERE id_livro = ?', [id]
        );

        if (livros.length === 0) {
            return res.status(404).json({ mensagem: 'Livro não encontrado.' });
        }

        res.json(livros[0]);
    } catch (erro) {
        console.error(erro);
        res.status(500).json({ mensagem: 'Erro ao consultar livro.' });
    }
});

app.post('/api/livros', criarLivro);

app.patch('/api/livros/:id', editarLivro);

app.delete('/api/livros/:id', async (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isSafeInteger(id) || id < 1) {
        return res.status(400).json({ mensagem: 'ID inválido.' });
    }

    try {
        const [resultado] = await db.execute(
            'DELETE FROM livro WHERE id_livro = ?', [id]
        );

        if (resultado.affectedRows === 0) {
            return res.status(404).json({ mensagem: 'Livro não encontrado.' });
        }

        res.status(204).end();

    } catch (erro) {
        if (erro.code === 'ER_ROW_IS_REFERENCED_2') {
            return res.status(409).json({
                mensagem: 'Livro associado a uma sessão.'
            });
        }

        console.error(erro);
        res.status(500).json({ mensagem: 'Erro ao apagar livro.' });
    }
});

app.use('/api/autores', autores);

app.get('/api/generos', async (req, res) => {
    try {
        const [generos] = await db.execute(
            'SELECT * FROM genero ORDER BY nome'
        );

        res.json(generos);
    } catch (erro) {
        console.error(erro);
        res.status(500).json({ mensagem: 'Erro ao consultar géneros.' });
    }
});

app.post('/api/generos', async (req, res) => {
    const nome = typeof req.body?.nome === 'string'
        ? req.body.nome.trim() : '';

    if (!nome || nome.length > 100) {
        return res.status(400).json({ mensagem: 'Nome inválido.' });
    }

    try {
        const [resultado] = await db.execute(
            'INSERT INTO genero (nome) VALUES (?)', [nome]
        );

        res.status(201).json({
            id_genero: resultado.insertId,
            nome
        });

    } catch (erro) {
        if (erro.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                mensagem: 'Este género já existe.'
            });
        }

        console.error(erro);
        res.status(500).json({ mensagem: 'Erro ao criar género.' });
    }
});

app.patch('/api/generos/:id', async (req, res) => {
    const id = Number(req.params.id);

    const nome = typeof req.body?.nome === 'string'
        ? req.body.nome.trim() : '';

    if (!Number.isSafeInteger(id) || id < 1) {
        return res.status(400).json({ mensagem: 'ID inválido.' });
    }

    if (!nome || nome.length > 100) {
        return res.status(400).json({ mensagem: 'Nome inválido.' });
    }

    try {
        const [resultado] = await db.execute(
            'UPDATE genero SET nome = ? WHERE id_genero = ?', [nome, id]
        );

        if (resultado.affectedRows === 0) {
            return res.status(404).json({ mensagem: 'Género não encontrado.' });
        }

        res.json({ id_genero: id, nome });

    } catch (erro) {
        if (erro.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                mensagem: 'Este género já existe.'
            });
        }

        console.error(erro);
        res.status(500).json({ mensagem: 'Erro ao editar género.' });
    }
});

app.delete('/api/generos/:id', async (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isSafeInteger(id) || id < 1) {
        return res.status(400).json({ mensagem: 'ID inválido.' });
    }

    try {
        const [resultado] = await db.execute(
            'DELETE FROM genero WHERE id_genero = ?', [id]
        );

        if (resultado.affectedRows === 0) {
            return res.status(404).json({ mensagem: 'Género não encontrado.' });
        }

        res.status(204).end();

    } catch (erro) {
        if (erro.code === 'ER_ROW_IS_REFERENCED_2') {
            return res.status(409).json({
                mensagem: 'Este género está associado a um livro.'
            });
        }

        console.error(erro);
        res.status(500).json({ mensagem: 'Erro ao apagar género.' });
    }
});

app.use('/api-docs', swaggerUI.serve, swaggerUI.setup(swaggerDocument));

app.listen(porta, host, () => {
    console.log(`Servidor disponível em http://${host}:${porta}`);
});