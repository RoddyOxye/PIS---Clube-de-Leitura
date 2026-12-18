const express = require('express');
const app = express();
app.use(express.json());
const port = 3000;
const db = require('./db');
const swaggerUI = require('swagger-ui-express');
const swaggerDocument = require('./swagger');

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

function temIdsValidos(ids) {
    return Array.isArray(ids) && ids.length > 0 && ids.every((id) => Number.isSafeInteger(id) && id > 0);
}

app.post('/api/livros', async (req, res) => {
    const { titulo, isbn, autores, generos } = req.body ?? {};

    if(typeof titulo !== 'string' || !titulo.trim() || titulo.trim().length === 255) {
        return res.status(400).json({ mensagem: 'Titulo inválido. Deve ser uma string com no máximo 255 caracteres.'});
    }

    if (typeof isbn !== 'string' || !/^97[89]\d{10}$/.test(isbn)) {
        return res.status(400).json({ mensagem: 'ISBN inválido.'});
    }

    if (!temIdsValidos(autores) || !temIdsValidos(generos)) {
        return res.status(400).json({ mensagem: 'Escolha pelo menos um autor e um género válidos.'});
    }

    let ligacao;

    try {
        ligacao = await db.getConnection();
        await ligacao.beginTransaction();

        const [resultado] = await ligacao.execute(
            'INSERT INTO livro (titulo, isbn) VALUES (?, ?)', [titulo.trim(), isbn]
        );

        const idLivro = resultado.insertId;

        for (const idAutor of new Set(autores)) {
            await ligacao.execute(
                'INSERT INTO livro_autor (id_livro, id_autor) VALUES (?, ?)', [idLivro, idAutor]
            );
        }

        for (const idGenero of new Set(generos)) {
            await ligacao.execute(
                'INSERT INTO livro_genero (id_livro, id_genero) VALUES (?,?)', [idLivro, idGenero]
            );
        }
        await ligacao.commit();
        return res.location('/api/livros/${idLivro}').status(201).json({ id_livro: idLivro});
    } catch (error) {
        if (ligacao) {
            try {
                await ligacao.rollback();
            } catch {
                ligacao.destroy();
                ligacao = undefined;
            }
        }

        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json ({ mensagem: 'Já existe um livro com esse ISBN.'});
        }

        if (error.code === 'ER_NO_REFERENCED_ROW_2') {
            return res.status(400).json({ mensagem: 'Um ou mais autores ou géneros não existem.'});
        }

        console.error('Erro ao criar livro: ', error);
        return res.status(500).json({ mensagem: 'Não foi possível criar o livro.' });
    } finally {
        ligacao?.release();
    }
});

app.patch( '/api/livros/:id', async (req, res) => {
    const id = Number(req.params.id);
    const titulo = typeof req.body?.titulo === 'string' ? req.body.titulo.trim() : '';

    if (!Number.isSafeInteger(id) || id < 1) {
        return res.status(400).json({ mensagem: 'ID inválido.'});
    }

    if (!titulo || titulo.length > 255) {
        return res.status(400).json({ mensagem: 'Titulo inválido. Deve ser uma string com no máximo 255 caracteres.'});
    }

    try {
        await db.execute(
            'UPDATE livro SET titulo = ? WHERE id_livro = ?', [titulo, id]
        );

        const [livros] = await db.execute(
            'SELECT id_livro, titulo FROM livro WHERE id_livro = ?', [id]
        );

        if (livros.length === 0) {
            return res.status(404).json({ mensagem: 'Livro não encontrado.'});
        }
        return res.json(livros[0]);
    }catch (error) {
        console.error('Erro ao editar o livro: ', error.message);
        return res.status(500).json({ mensagem: 'Não foi possível editar o livro.'});
    }
});

app.delete('/api/livros/:id', async (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isSafeInteger(id) || id < 1) {
        return res.status(400).json({ mensagem: 'ID inválido.'});
    }

    try{
        const [resultado] = await db.execute(
            'DELETE FROM livro WHERE id_livro = ?', [id]
        );

        if (resultado.affectedRows === 0) {
            return res.status(404).json({ mensagem: 'Livro não encontrado.'});
        }
        return res.status(204).end();
    }catch (error) {
        if(error.code === 'ER_ROW_IS_REFERENCED_2') {
            return res.status(409).json({
                mensagem: 'Não é possível apagar um livro associado a uma sessão.'
            });
        }
        console.error('Erro ao apagar o livro: ', error.message);
        return res.status(500).json({ mensagem: 'Não foi possível apagar o livro.'});
    }
});

app.post('/api/autores', async (req, res) => {
    const nome = typeof req.body?.nome === 'string' ? req.body.nome.trim() : '';

    if (!nome || nome.length > 150) {
        return res.status(400).json({ mensagem: 'Nome inválido. Deve ser uma string com no máximo 150 caracteres.'});
    }

    try {
        const [resultado] = await db.execute(
            'INSERT INTO autor (nome) VALUES (?)', [nome]
        );

        return res.status(201).json({
            id_autor: resultado.insertId,
            nome: nome,
        });
    }catch (error) {
        console.error('Erro ao criar autor: ', error.message);
        return res.status(500).json({ mensagem: 'Não foi possível criar o autor.'});
    }
}),

app.patch('/api/autores/:id', async (req, res) => {
    const id = Number(req.params.id);
    const nome = typeof req.body?.nome === 'string' ? req.body.nome.trim() : '';

    if (!Number.isSafeInteger(id) || id < 1){
        return res.status(400).json({ mensagem: 'ID inválido.'});
    }

    if (!nome || nome.length > 150){
        return res.status(400).json({ mensagem: 'Indica um nome com até 150 caracteres.'});
    }

    try{
        await db.execute('UPDATE autor SET nome = ? WHERE id_autor = ?', [nome, id]);

        const [autores] = await db.execute(
            'SELECT id_autor, nome FROM autor WHERE id_autor = ?', [id]
        );

        if (autores.length === 0) {
            return res.status(404).json({ mensagem: 'Autor não encontrado.'});
        }
        return res.json(autores[0]);
    } catch (error) {
        console.error('Erro ao editar o autor: ', error.message);
        return res.status(500).json({ mensagem: 'Não foi possível editar o autor.'});
    }
});

app.delete('/api/autores/:id', async (req, res) => {
    const id = Number(req.params.id);

    if(!Number.isSafeInteger(id) || id < 1) {
        return res.status(400).json({ mensagem: 'ID inválido.'});
    }

    try {
        const [resultado] = await db.execute(
            'DELETE FROM autor WHERE id_autor = ?', [id]
        );

        if(resultado.affectedRows === 0) {
            return res.status(404).json({ mensagem: 'Autor não encontrado.'});
        }
        return res.status(204).end();
    }catch (error) {
        if (error.code === 'ER_ROW_IS_REFERENCED_2') {
            return res.status(409).json({ mensagem: 'Este autor está associado a um livro e não pode ser apagado.'});
        }
        console.error('Erro ao apagar o autor: ', error.message);
        return res.status(500).json({ mensagem: 'Não foi possível apagar o autor.'});
    }
});

app.post('/api/generos', async (req, res) => {
    const nome = typeof req.body?.nome === 'string' ? req.body.nome.trim() : '';

    if(!nome || nome.length > 100) {
        return res.status(400).json({ mensagem: 'Indica um nome com até 100 caracteres.'});
    }

    try{
        const [resultado] = await db.execute(
            'INSERT INTO genero (nome) VALUES (?)', [nome]
        );
        return res.status(201).json({ id_genero: resultado.insertId, nome});
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ mensagem: 'Já existe um género com esse nome.'});
        }
        console.error('Erro ao criar género: ', error.message);
        return res.status(500).json({ mensagem: 'Não foi possível criar o género.'});
    }
});

app.patch('/api/generos/:id', async (req, res) => {
    const id = Number(req.params.id);
    const nome = typeof req.body?.nome === 'string' ? req.body.nome.trim() : '';

    if(!Number.isSafeInteger(id) || id < 1) {
        return res.status(400).json({ mensagem: 'ID inválido.'});
    }

    if(!nome || nome.length > 100) {
        return res.status(400).json({ mensagem: 'Indica um nome com até 100 caracteres.'});
    }

    try{
        await db.execute(
            'UPDATE genero SET nome = ? WHERE id_genero = ?', [nome, id]
        )

        const [generos] = await db.execute(
            'SELECT id_genero, nome FROM genero WHERE id_genero = ?', [id]
        );

        if(generos.length === 0) {
            return res.status(404).json({ mensagem: 'Género não encontrado.'});
        }
        return res.json(generos[0]);
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ mensagem: 'Já existe um género com esse nome.'});
        }
        console.error('Erro ao editar o género: ', error.message);
        return res.status(500).json({ mensagem: 'Não foi possível editar o género.'});
    }
});

app.delete('/api/generos/:id', async (req, res) => {
    const id = Number(req.params.id);

    if(!Number.isSafeInteger(id) || id < 1) {
        return res.status(400).json({ mensagem: 'ID inválido.'});
    }

    try{
        const [resultado] = await db.execute(
            'DELETE FROM genero WHERE id_genero = ?', [id]
        );

        if(resultado.affectedRows === 0) {
            return res.status(404).json({ mensagem: 'Género não encontrado.'});
        }
        return res.status(204).end();
    } catch (error) {
        if (error.code === 'ER_ROW_IS_REFERENCED_2') {
            return res.status(409).json({ mensagem: 'Este género está associado a um livro e não pode ser apagado.'});
        }
        console.error('Erro ao apagar o género: ', error.message);
        return res.status(500).json({ mensagem: 'Não foi possível apagar o género.'});
    }

});

app.use('/api-docs', swaggerUI.serve, swaggerUI.setup(swaggerDocument));

app.listen(port, () => {
    console.log('Servidor disponível em http://localhost:' + port);
})