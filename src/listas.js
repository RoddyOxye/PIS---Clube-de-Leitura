const express = require('express');
const router = express.Router();
const db = require('./db');
const autenticar = require('./middleware/autenticacao');

router.use(autenticar);

function idValido(id) {
    return Number.isInteger(id) && id > 0 && id <= 4294967295;
}

function nomeValido(nome) {
    return typeof nome === 'string' && nome.trim().length > 0 && Buffer.byteLength(nome) <= 120;
}

router.get('/', async (req, res) => {
    try{
        const [listas] = await db.execute(
            'SELECT * FROM lista WHERE id_utilizador = ? ORDER BY nome', [req.utilizador.id_utilizador]
        );
        res.json(listas);
    } catch(erro) {
        console.error(erro);
        res.status(500).json({ mensagem: 'Erro ao consultar Listas.' });
    }
});

router.get('/:id', async (req, res) => {
    const id = Number(req.params.id);
    const idUtilizador = req.utilizador.id_utilizador;

    if(!idValido(id)) {
        return res.status(400).json({ mensagem: 'ID inválido.' });
    }

    try{
        const [listas] = await db.execute(
            'SELECT * FROM lista WHERE id_lista = ? AND id_utilizador = ?', [id, idUtilizador]
        );

        if(listas.length === 0) {
            return res.status(404).json({ mensagem: 'Lista não encontrada.' });
        }

        const [livros] = await db.execute(
            'SELECT l.* FROM livro l JOIN lista_livro ll ON l.id_livro = ll.id_livro WHERE ll.id_lista = ? ORDER BY l.titulo', [id]
        );
        res.json({ ...listas[0], livros });
    } catch(erro) {
        console.error(erro);
        res.status(500).json({ mensagem: 'Erro ao consultar Lista.' });
    }
});

router.post('/', async (req, res) => {
    const { nome } = req.body ?? {};

    if(!nomeValido(nome)) {
        return res.status(400).json({ mensagem: 'Nome inválido.' });
    }

    try{
        const [resultado] = await db.execute(
            'INSERT INTO lista (id_utilizador, nome) VALUES (?, ?)', [req.utilizador.id_utilizador, nome.trim()]
        );
        res.status(201).json({ id_lista: resultado.insertId, nome: nome.trim(), mensagem: 'Lista criada com sucesso.' });
    } catch(erro) {
        console.error(erro);
        res.status(500).json({ mensagem: 'Erro ao criar Lista.' });
    }
});

router.patch('/:id', async (req, res) => {
    const id = Number(req.params.id);
    const { nome } = req.body ?? {};

    if(!idValido(id) || !nomeValido(nome)) {
        return res.status(400).json({ mensagem: 'Dados inválidos.' });
    }

    try{
        const [resultado] = await db.execute(
            'UPDATE lista SET nome = ? WHERE id_lista = ? AND id_utilizador = ?', [nome.trim(), id, req.utilizador.id_utilizador]
        );

        if(resultado.affectedRows === 0) {
            return res.status(404).json({ mensagem: 'Lista não encontrada.' });
        }
        res.json({ mensagem: 'Lista atualizada com sucesso.' });
    } catch(erro) {
        console.error(erro);
        res.status(500).json({ mensagem: 'Erro ao atualizar Lista.' });
    }
});

router.delete('/:id', async (req, res) => {
    const id = Number(req.params.id);

    if(!idValido(id)) {
        return res.status(400).json({ mensagem: 'ID inválido.' });
    }

    try{
        const [resultado] = await db.execute(
            'DELETE FROM lista WHERE id_lista = ? AND id_utilizador = ?', [id, req.utilizador.id_utilizador]
        );

        if(resultado.affectedRows === 0) {
            return res.status(404).json({ mensagem: 'Lista não encontrada.' });
        }
        res.json({ mensagem: 'Lista eliminada com sucesso.' });
    } catch(erro) {
        console.error(erro);
        res.status(500).json({ mensagem: 'Erro ao eliminar Lista.' });
    }
});

router.post('/:id/livros', async (req, res) => {
    const idLista = Number(req.params.id);
    const { id_livro } = req.body ?? {};

    if(!idValido(idLista) || !idValido(id_livro)) {
        return res.status(400).json({ mensagem: 'Dados inválidos.' });
    }

    try{
        const [resultado] = await db.execute(
            'INSERT INTO lista_livro (id_lista, id_livro) SELECT id_lista, ? FROM lista WHERE id_lista = ? AND id_utilizador = ?', [id_livro, idLista, req.utilizador.id_utilizador]
        );

        if(resultado.affectedRows === 0) {
            return res.status(404).json({ mensagem: 'Lista não encontrada.' });
        }
        res.status(201).json({ mensagem: 'Livro adicionado à Lista com sucesso.' });
    } catch(erro) {
        if(erro.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ mensagem: 'Livro já existe na Lista.' });
        }

        if(erro.code === 'ER_NO_REFERENCED_ROW_2') {
            return res.status(404).json({ mensagem: 'Livro não encontrado.' });
        }
        console.error(erro);
        res.status(500).json({ mensagem: 'Erro ao adicionar Livro à Lista.' });
    }
});

router.delete('/:id/livros/:id_livro', async (req, res) => {
    const idLista = Number(req.params.id);
    const idLivro = Number(req.params.id_livro);

    if(!idValido(idLista) || !idValido(idLivro)) {
        return res.status(400).json({ mensagem: 'Dados inválidos.' });
    }

    try{
        const [resultado] = await db.execute(
            'DELETE ll FROM lista_livro ll JOIN lista l ON ll.id_lista = l.id_lista WHERE ll.id_lista = ? AND ll.id_livro = ? AND l.id_utilizador = ?', [idLista, idLivro, req.utilizador.id_utilizador]
        );

        if(resultado.affectedRows === 0) {
            return res.status(404).json({ mensagem: 'Livro não encontrado na Lista.' });
        }
        res.status(204).end();
    } catch(erro) {
        console.error(erro);
        res.status(500).json({ mensagem: 'Erro ao remover Livro da Lista.' });
    }
});

module.exports = router;