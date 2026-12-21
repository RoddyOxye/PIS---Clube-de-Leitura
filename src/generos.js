const express = require('express');
const router = express.Router();
const db = require('./db');
const autenticar = require('./middleware/autenticacao');
const administrador = require('./middleware/autorizacao');

router.get('/', autenticar, administrador, async (req, res) => {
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

router.post('/', autenticar, administrador, async (req, res) => {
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

router.patch('/:id', autenticar, administrador, async (req, res) => {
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
            return res.status(404).json({
                mensagem: 'Género não encontrado.'
            });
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

router.delete('/:id', autenticar, administrador, async (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isSafeInteger(id) || id < 1) {
        return res.status(400).json({ mensagem: 'ID inválido.' });
    }

    try {
        const [resultado] = await db.execute(
            'DELETE FROM genero WHERE id_genero = ?', [id]
        );

        if (resultado.affectedRows === 0) {
            return res.status(404).json({
                mensagem: 'Género não encontrado.'
            });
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

module.exports = router;