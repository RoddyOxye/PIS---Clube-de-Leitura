const express = require('express');
const router = express.Router();
const db = require('./db');
const autenticar = require('./middleware/autenticacao');

router.use(autenticar);

function idValido(id) {
    return Number.isInteger(id) && id > 0 && id <= 4294967295;
}

function nomeValido(nome) {
    return typeof nome === 'string' &&
        nome.trim().length > 0 && nome.length <= 150;
}

router.get('/', async (req, res) => {
    try {
        const [clubes] = await db.execute(
            'SELECT * FROM clube ORDER BY nome'
        );

        res.json(clubes);
    } catch (erro) {
        console.error(erro);
        res.status(500).json({ mensagem: 'Erro ao consultar clubes.' });
    }
});

router.get('/:id', async (req, res) => {
    const id = Number(req.params.id);

    if (!idValido(id)) {
        return res.status(400).json({ mensagem: 'ID inválido.' });
    }

    try {
        const [clubes] = await db.execute(
            'SELECT * FROM clube WHERE id_clube = ?', [id]
        );

        if (clubes.length === 0) {
            return res.status(404).json({
                mensagem: 'Clube não encontrado.'
            });
        }

        res.json(clubes[0]);

    } catch (erro) {
        console.error(erro);
        res.status(500).json({ mensagem: 'Erro ao consultar clube.' });
    }
});

router.post('/', async (req, res) => {
    const { nome, id_livro_atual = null } = req.body ?? {};
    const idCriador = req.utilizador.id_utilizador;

    if (!nomeValido(nome) ||
        (id_livro_atual !== null && !idValido(id_livro_atual))) {
        return res.status(400).json({ mensagem: 'Dados inválidos.' });
    }

    let ligacao;

    try {
        ligacao = await db.getConnection();
        await ligacao.beginTransaction();

        const [resultado] = await ligacao.execute(
            `INSERT INTO clube (nome, id_criador, id_livro_atual)
             VALUES (?, ?, ?)`,
            [nome.trim(), idCriador, id_livro_atual]
        );

        const idClube = resultado.insertId;

        await ligacao.execute(
            `INSERT INTO membro_clube (id_clube, id_utilizador)
             VALUES (?, ?)`,
            [idClube, idCriador]
        );

        await ligacao.commit();

        res.status(201).json({
            id_clube: idClube,
            mensagem: 'Clube criado com sucesso.'
        });

    } catch (erro) {
        if (ligacao) {
            try {
                await ligacao.rollback();
            } catch {
                ligacao.destroy();
                ligacao = null;
            }
        }

        if (erro.code === 'ER_NO_REFERENCED_ROW_2') {
            return res.status(404).json({
                mensagem: 'Livro ou utilizador inexistente.'
            });
        }

        console.error(erro);
        res.status(500).json({ mensagem: 'Erro ao criar clube.' });

    } finally {
        if (ligacao) ligacao.release();
    }
});

router.patch('/:id', async (req, res) => {
    const id = Number(req.params.id);
    const dados = req.body ?? {};

    if (!idValido(id) ||
        typeof dados !== 'object' ||
        Array.isArray(dados) ||
        !Object.keys(dados).length ||
        !Object.keys(dados).every(campo =>
            ['nome', 'id_livro_atual'].includes(campo))) {
        return res.status(400).json({ mensagem: 'Dados inválidos.' });
    }

    const { nome, id_livro_atual } = dados;

    if (nome !== undefined && !nomeValido(nome)) {
        return res.status(400).json({ mensagem: 'Nome inválido.' });
    }

    if (id_livro_atual != null && !idValido(id_livro_atual)) {
        return res.status(400).json({ mensagem: 'ID do livro inválido.' });
    }

    try {
        const [resultado] = await db.execute(
            'UPDATE clube SET nome = COALESCE(?, nome), id_livro_atual = IF(?, ?, id_livro_atual) WHERE id_clube = ? AND id_criador = ?',
            [
                nome?.trim() ?? null,
                id_livro_atual !== undefined,
                id_livro_atual ?? null,
                id,
                req.utilizador.id_utilizador
            ]
        );

        if (resultado.affectedRows === 0) {
            return res.status(404).json({
                mensagem: 'Clube não encontrado ou não te pertence.'
            });
        }

        res.json({ mensagem: 'Clube atualizado com sucesso.' });

    } catch (erro) {
        if (erro.code === 'ER_NO_REFERENCED_ROW_2') {
            return res.status(404).json({
                mensagem: 'Livro não encontrado.'
            });
        }

        console.error(erro);
        res.status(500).json({ mensagem: 'Erro ao editar clube.' });
    }
});

router.delete('/:id', async (req, res) => {
    const id = Number(req.params.id);

    if (!idValido(id)) {
        return res.status(400).json({ mensagem: 'ID inválido.' });
    }

    try {
        const [resultado] = await db.execute(
            'DELETE FROM clube WHERE id_clube = ? AND id_criador = ?',
            [id, req.utilizador.id_utilizador]
        );

        if (resultado.affectedRows === 0) {
            return res.status(404).json({
                mensagem: 'Clube não encontrado ou não te pertence.'
            });
        }

        res.status(204).end();

    } catch (erro) {
        console.error(erro);
        res.status(500).json({ mensagem: 'Erro ao apagar clube.' });
    }
});

router.get('/:id/membros', async (req, res) => {
    const idClube = Number(req.params.id);

    if (!idValido(idClube)) {
        return res.status(400).json({ mensagem: 'ID inválido.' });
    }

    try {
        const [clubes] = await db.execute(
            'SELECT id_clube FROM clube WHERE id_clube = ?',
            [idClube]
        );

        if (clubes.length === 0) {
            return res.status(404).json({
                mensagem: 'Clube não encontrado.'
            });
        }

        const [membros] = await db.execute(
            'SELECT m.id_membro, u.id_utilizador, u.nome FROM membro_clube m JOIN utilizador u ON m.id_utilizador = u.id_utilizador WHERE m.id_clube = ? ORDER BY u.nome',
            [idClube]
        );

        res.json(membros);

    } catch (erro) {
        console.error(erro);
        res.status(500).json({ mensagem: 'Erro ao consultar membros.' });
    }
});

router.post('/:id/membros', async (req, res) => {
    const idClube = Number(req.params.id);
    const idUtilizador = req.utilizador.id_utilizador;

    if (!idValido(idClube)) {
        return res.status(400).json({ mensagem: 'ID inválido.' });
    }

    try {
        await db.execute(
            'INSERT INTO membro_clube (id_clube, id_utilizador) VALUES (?, ?)',
            [idClube, idUtilizador]
        );

        res.status(201).json({
            mensagem: 'Aderiste ao clube com sucesso.'
        });

    } catch (erro) {
        if (erro.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                mensagem: 'Já és membro deste clube.'
            });
        }

        if (erro.code === 'ER_NO_REFERENCED_ROW_2') {
            return res.status(404).json({
                mensagem: 'Clube ou utilizador inexistente.'
            });
        }

        console.error(erro);
        res.status(500).json({ mensagem: 'Erro ao aderir ao clube.' });
    }
});

router.delete('/:id/membros', async (req, res) => {
    const idClube = Number(req.params.id);
    const idUtilizador = req.utilizador.id_utilizador;

    if (!idValido(idClube)) {
        return res.status(400).json({ mensagem: 'ID inválido.' });
    }

    try {
        const [clubes] = await db.execute(
            'SELECT id_criador FROM clube WHERE id_clube = ?',
            [idClube]
        );

        if (clubes.length === 0) {
            return res.status(404).json({
                mensagem: 'Clube não encontrado.'
            });
        }

        if (clubes[0].id_criador === idUtilizador) {
            return res.status(409).json({
                mensagem: 'O criador não pode sair do clube.'
            });
        }

        const [resultado] = await db.execute(
            `DELETE FROM membro_clube
             WHERE id_clube = ? AND id_utilizador = ?`,
            [idClube, idUtilizador]
        );

        if (resultado.affectedRows === 0) {
            return res.status(404).json({
                mensagem: 'Não és membro deste clube.'
            });
        }

        res.status(204).end();

    } catch (erro) {
        console.error(erro);
        res.status(500).json({ mensagem: 'Erro ao sair do clube.' });
    }
});

module.exports = router;