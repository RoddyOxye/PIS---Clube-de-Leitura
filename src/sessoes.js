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

function dataValida(data) {
    if (typeof data !== 'string' ||
        !/^[1-9]\d{3}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(data)) {
        return false;
    }

    const d = new Date(data.replace(' ', 'T') + 'Z');

    return !Number.isNaN(d.getTime()) &&
        d.toISOString().slice(0, 19).replace('T', ' ') === data;
}

router.get('/', async (req, res) => {
    const idUtilizador = req.utilizador.id_utilizador;

    const idClube = req.query.id_clube === undefined
        ? null : Number(req.query.id_clube);

    if (idClube !== null && !idValido(idClube)) {
        return res.status(400).json({ mensagem: 'ID inválido.' });
    }

    try {
        const [sessoes] = await db.execute(
            `SELECT s.*, c.nome AS nome_clube, l.titulo
             FROM sessao s
             JOIN clube c ON s.id_clube = c.id_clube
             JOIN livro l ON s.id_livro = l.id_livro
             JOIN membro_clube m ON s.id_clube = m.id_clube
             WHERE m.id_utilizador = ?
             AND (? IS NULL OR s.id_clube = ?)
             ORDER BY s.data_hora`,
            [idUtilizador, idClube, idClube]
        );

        res.json(sessoes);

    } catch (erro) {
        console.error(erro);
        res.status(500).json({ mensagem: 'Erro ao consultar sessões.' });
    }
});

router.get('/:id', async (req, res) => {
    const id = Number(req.params.id);

    if (!idValido(id)) {
        return res.status(400).json({ mensagem: 'ID inválido.' });
    }

    try {
        const [sessoes] = await db.execute(
            `SELECT s.*
             FROM sessao s
             JOIN membro_clube m ON s.id_clube = m.id_clube
             WHERE s.id_sessao = ? AND m.id_utilizador = ?`,
            [id, req.utilizador.id_utilizador]
        );

        if (sessoes.length === 0) {
            return res.status(404).json({
                mensagem: 'Sessão não encontrada.'
            });
        }

        res.json(sessoes[0]);

    } catch (erro) {
        console.error(erro);
        res.status(500).json({ mensagem: 'Erro ao consultar sessão.' });
    }
});

router.post('/', async (req, res) => {
    const { id_clube, id_livro, nome, data_hora } = req.body ?? {};

    if (!idValido(id_clube) || !idValido(id_livro) ||
        !nomeValido(nome) || !dataValida(data_hora)) {
        return res.status(400).json({ mensagem: 'Dados inválidos.' });
    }

    try {
        const [resultado] = await db.execute(
            `INSERT INTO sessao (id_clube, id_livro, nome, data_hora)
             SELECT id_clube, ?, ?, ? FROM clube
             WHERE id_clube = ? AND id_criador = ?`,
            [
                id_livro,
                nome.trim(),
                data_hora,
                id_clube,
                req.utilizador.id_utilizador
            ]
        );

        if (resultado.affectedRows === 0) {
            return res.status(404).json({
                mensagem: 'Clube não encontrado ou não te pertence.'
            });
        }

        res.status(201).json({
            id_sessao: resultado.insertId,
            mensagem: 'Sessão criada com sucesso.'
        });

    } catch (erro) {
        if (erro.code === 'ER_NO_REFERENCED_ROW_2') {
            return res.status(404).json({
                mensagem: 'Livro não encontrado.'
            });
        }

        console.error(erro);
        res.status(500).json({ mensagem: 'Erro ao criar sessão.' });
    }
});

router.patch('/:id', async (req, res) => {
    const id = Number(req.params.id);
    const dados = req.body ?? {};

    if (!idValido(id) || typeof dados !== 'object' ||
        Array.isArray(dados) || !Object.keys(dados).length ||
        !Object.keys(dados).every(campo =>
            ['nome', 'id_livro', 'data_hora'].includes(campo))) {
        return res.status(400).json({ mensagem: 'Dados inválidos.' });
    }

    const { nome, id_livro, data_hora } = dados;

    if ((nome !== undefined && !nomeValido(nome)) ||
        (id_livro !== undefined && !idValido(id_livro)) ||
        (data_hora !== undefined && !dataValida(data_hora))) {
        return res.status(400).json({ mensagem: 'Dados inválidos.' });
    }

    try {
        const [resultado] = await db.execute(
            `UPDATE sessao s
             JOIN clube c ON s.id_clube = c.id_clube
             SET s.nome = COALESCE(?, s.nome),
                 s.id_livro = COALESCE(?, s.id_livro),
                 s.data_hora = COALESCE(?, s.data_hora)
             WHERE s.id_sessao = ? AND c.id_criador = ?`,
            [
                nome?.trim() ?? null,
                id_livro ?? null,
                data_hora ?? null,
                id,
                req.utilizador.id_utilizador
            ]
        );

        if (resultado.affectedRows === 0) {
            return res.status(404).json({
                mensagem: 'Sessão não encontrada ou sem permissão.'
            });
        }

        res.json({ mensagem: 'Sessão atualizada com sucesso.' });

    } catch (erro) {
        if (erro.code === 'ER_NO_REFERENCED_ROW_2') {
            return res.status(404).json({
                mensagem: 'Livro não encontrado.'
            });
        }

        console.error(erro);
        res.status(500).json({ mensagem: 'Erro ao editar sessão.' });
    }
});

router.delete('/:id', async (req, res) => {
    const id = Number(req.params.id);

    if (!idValido(id)) {
        return res.status(400).json({ mensagem: 'ID inválido.' });
    }

    try {
        const [resultado] = await db.execute(
            `DELETE s FROM sessao s
             JOIN clube c ON s.id_clube = c.id_clube
             WHERE s.id_sessao = ? AND c.id_criador = ?`,
            [id, req.utilizador.id_utilizador]
        );

        if (resultado.affectedRows === 0) {
            return res.status(404).json({
                mensagem: 'Sessão não encontrada ou sem permissão.'
            });
        }

        res.status(204).end();

    } catch (erro) {
        console.error(erro);
        res.status(500).json({ mensagem: 'Erro ao apagar sessão.' });
    }
});

router.get('/:id/inscricoes', async (req, res) => {
    const idSessao = Number(req.params.id);
    const idUtilizador = req.utilizador.id_utilizador;

    if (!idValido(idSessao)) {
        return res.status(400).json({ mensagem: 'ID inválido.' });
    }

    try {
        const [sessoes] = await db.execute(
            `SELECT s.id_sessao
             FROM sessao s
             JOIN membro_clube m ON s.id_clube = m.id_clube
             WHERE s.id_sessao = ? AND m.id_utilizador = ?`,
            [idSessao, idUtilizador]
        );

        if (sessoes.length === 0) {
            return res.status(404).json({
                mensagem: 'Sessão não encontrada ou sem permissão.'
            });
        }

        const [participantes] = await db.execute(
            `SELECT u.id_utilizador, u.nome
             FROM inscricao_sessao i
             JOIN membro_clube m ON i.id_membro = m.id_membro
             JOIN utilizador u ON m.id_utilizador = u.id_utilizador
             WHERE i.id_sessao = ?
             ORDER BY u.nome`,
            [idSessao]
        );

        res.json(participantes);

    } catch (erro) {
        console.error(erro);
        res.status(500).json({
            mensagem: 'Erro ao consultar participantes.'
        });
    }
});

router.post('/:id/inscricoes', async (req, res) => {
    const idSessao = Number(req.params.id);
    const idUtilizador = req.utilizador.id_utilizador;

    if (!idValido(idSessao)) {
        return res.status(400).json({ mensagem: 'ID inválido.' });
    }

    try {
        const [resultado] = await db.execute(
            `INSERT INTO inscricao_sessao
             (id_sessao, id_membro, id_clube)
             SELECT s.id_sessao, m.id_membro, s.id_clube
             FROM sessao s
             JOIN membro_clube m ON s.id_clube = m.id_clube
             WHERE s.id_sessao = ? AND m.id_utilizador = ?`,
            [idSessao, idUtilizador]
        );

        if (resultado.affectedRows === 0) {
            return res.status(404).json({
                mensagem: 'Sessão não encontrada ou não és membro do clube.'
            });
        }

        res.status(201).json({
            mensagem: 'Inscrição realizada com sucesso.'
        });

    } catch (erro) {
        if (erro.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                mensagem: 'Já estás inscrito nesta sessão.'
            });
        }

        console.error(erro);
        res.status(500).json({
            mensagem: 'Erro ao realizar inscrição.'
        });
    }
});

router.delete('/:id/inscricoes', async (req, res) => {
    const idSessao = Number(req.params.id);
    const idUtilizador = req.utilizador.id_utilizador;

    if (!idValido(idSessao)) {
        return res.status(400).json({ mensagem: 'ID inválido.' });
    }

    try {
        const [resultado] = await db.execute(
            `DELETE i FROM inscricao_sessao i
             JOIN membro_clube m ON i.id_membro = m.id_membro
             WHERE i.id_sessao = ? AND m.id_utilizador = ?`,
            [idSessao, idUtilizador]
        );

        if (resultado.affectedRows === 0) {
            return res.status(404).json({
                mensagem: 'Inscrição não encontrada.'
            });
        }

        res.status(204).end();

    } catch (erro) {
        console.error(erro);
        res.status(500).json({
            mensagem: 'Erro ao cancelar inscrição.'
        });
    }
});

module.exports = router;