const express = require('express');
const router = express.Router();
const db = require('./db');
const autenticar = require('./middleware/autenticacao');
const administrador = require('./middleware/autorizacao');

router.get('/', autenticar, administrador, async (req, res) => {
    try{
        const [autores] = await db.execute(
            'SELECT id_autor, nome FROM autor ORDER BY nome'
        );
        res.json(autores);
    } catch (erro) {
        res.status(500).json({ mensagem: 'Erro ao consultar autores.' });
    }
});

router.post('/', autenticar, administrador, async (req, res) => {
    const { nome } = req.body ?? {};

    if (typeof nome !== 'string' || !nome.trim() || nome.length > 150) {
        return res.status(400).json({ mensagem: 'Nome inválido.' });
    }

    try{
        const [resultado] = await db.execute(
            'INSERT INTO autor (nome) VALUES (?)', [nome.trim()]
        );
        res.status(201).json({ id_autor: resultado.insertId, nome: nome.trim() });
    } catch (erro) {
        res.status(500).json({ mensagem: 'Erro ao criar autor.' });
    }
});

router.patch('/:id', autenticar, administrador, async (req, res) => {
    const id = Number(req.params.id);
    const { nome } = req.body ?? {};
    
    if(!Number.isSafeInteger(id) || id < 1) {
        return res.status(400).json({ mensagem: 'ID inválido.' });
    }

    if(typeof nome !== 'string' || !nome.trim() || nome.length > 150) {
        return res.status(400).json({ mensagem: 'Nome inválido.' });
    }

    try{
        const [resultado] = await db.execute(
            'UPDATE autor SET nome = ? WHERE id_autor = ?', [nome.trim(), id]
        );

        if(resultado.affectedRows === 0) {
            return res.status(404).json({ mensagem: 'Autor não encontrado.' });
        }
        res.json({ id_autor: id, nome: nome.trim() });
    } catch (erro) {
        res.status(500).json({ mensagem: 'Erro ao atualizar autor.' });
    }
});

router.delete('/:id', autenticar, administrador, async (req, res) => {
    const id = Number(req.params.id);

    if(!Number.isSafeInteger(id) || id < 1) {
        return res.status(400).json({ mensagem: 'ID inválido.' });
    }

    try{
        const [resultado] = await db.execute(
            'DELETE FROM autor WHERE id_autor = ?', [id]
        );

        if(resultado.affectedRows === 0) {
            return res.status(404).json({ mensagem: 'Autor não encontrado.' });
        }
        res.status(204).end();
    } catch (erro) {
        if(erro.code === 'ER_ROW_IS_REFERENCED_2') {
            return res.status(409).json({ mensagem: 'Autor associado a um livro.' });
        }
        res.status(500).json({ mensagem: 'Erro ao apagar autor.' });
    }
});

module.exports = router;