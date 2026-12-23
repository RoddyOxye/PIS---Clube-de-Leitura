const express = require('express');
const router = express.Router();
const db = require('./db');
const autenticar = require('./middleware/autenticacao');

function estadoValido(estado) {
    return ['quero_ler', 'a_ler', 'lido'].includes(estado);
}

function idValido(id) {
    return Number.isInteger(id) && id > 0 && id <= 4294967295;
}

router.get('/', autenticar, async (req, res) => {
    const idUtilizador = req.idUtilizador.id_utilizador;
    const estado = req.query.estado ?? null;

    if(estado !== null && !estadoValido(estado)) {
        return res.status(400).json({ mensagem: 'Estado inválido.' });
    }

    try{
        const [livros] = await db.execute(
            'SELECT l.*, b.estado FROM estado_leitura e JOIN livro l ON b.id_livro = l.id_livro WHERE b.id_utilizador = ? AND ( ? IS NULL OR b.estado = ?) ORDER BY l.titulo', [idUtilizador, estado, estado]
        );
        res.json(livros);
    } catch(erro) {
        console.error(erro);
        res.status(500).json({ mensagem: 'Erro ao consultar Biblioteca.' });
    }
});

router.post('/', autenticar, async (req, res) => {
    const idUtilizador = req.idUtilizador.id_utilizador;
    const { id_livro, estado } = req.body ?? {};

    if(!idValido(id_livro) || !estadoValido(estado)) {
        return res.status(400).json({ mensagem: 'Dados inválidos.' });
    }

    try{
        await db.execute(
            'INSERT INTO estado_leitura (id_utilizador, id_livro, estado) VALUES (?, ?, ?)', [idUtilizador, id_livro, estado]
        );
        res.status(201).json({ mensagem: 'Livro adicionado à Biblioteca com sucesso.' });
    } catch(erro) {
        if( erro.code === 'ER_DUP_ENTRY'){
            return res.status(409).json({ mensagem: 'Livro já existe na Biblioteca.' });
        }
        
        if(erro.code === 'ER_NO_REFERENCED_ROW_2'){
            return res.status(404).json({ mensagem: 'Livro não encontrado.' });
        }
        console.error(erro);
        res.status(500).json({ mensagem: 'Erro ao adicionar livro à Biblioteca.' });
    }
});

router.patch('/:id', autenticar, async (req, res) => {
    const idLivro = Number(req.params.id);
    const idUtilizador = req.idUtilizador.id_utilizador;
    const { estado } = req.body ?? {};

    if(!idValido(idLivro) || !estadoValido(estado)) {
        return res.status(400).json({ mensagem: 'Dados inválidos.' });
    }

    try{
        const [resultado] = await db.execute(
            'UPDATE estado_leitura SET estado = ? WHERE id_utilizador = ? AND id_livro = ?', [estado, idUtilizador, idLivro]
        );

        if(resultado.affectedRows === 0) {
            return res.status(404).json({ mensagem: 'Livro não encontrado na Biblioteca.' });
        }
        res.json({ mensagem: 'Estado do livro atualizado com sucesso.' });
    } catch(erro) {
        console.error(erro);
        res.status(500).json({ mensagem: 'Erro ao atualizar estado do livro.' });
    }
});

router.delete('/:id', autenticar, async (req, res) => {
    const idLivro = Number(req.params.id);
    const idUtilizador = req.idUtilizador.id_utilizador;

    if(!idValido(idLivro)) {
        return res.status(400).json({ mensagem: 'ID inválido.' });
    }

    try{
        const [resultado] = await db.execute(
            'DELETE FROM estado_leitura WHERE id_utilizador = ? AND id_livro = ?', [idUtilizador, idLivro]
        );

        if(resultado.affectedRows === 0) {
            return res.status(404).json({ mensagem: 'Livro não encontrado na Biblioteca.' });
        }
        res.status(204).end();
    } catch(erro) {
        console.error(erro);
        res.status(500).json({ mensagem: 'Erro ao remover livro da Biblioteca.' });
    }
});

module.exports = router;