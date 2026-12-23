const express = require('express');
const router = express.Router();
const db = require('./db');
const autenticar = require('./middleware/autenticacao');

function idValida(id) {
    return Number.isInteger(id) && id > 0 && id <= 4294967295;
}

function classificacaoValida(classificacao) {
    return Number.isInteger(classificacao) && classificacao >= 1 && classificacao <= 5;
}

function textoValido(texto) {
    return typeof texto === 'string' && texto.trim().length > 0 && buffer.byteLength(texto) <= 65535;
}

router.get('/', autenticar, async (req, res) => {
    const idLivro = req.query.id_livro === undefined ? null : Number(req.query.id_livro);

    if(idLivro !== null && !idValido(idLivro)) {
        return res.status(400).json({ mensagem: 'ID do livro inválido.' });
    }

    try{
        const [criticas] = await db.execute(
            'SELECT c.*, u.nome FROM critica c JOIN utilizador u ON c.id_utilizador = u.id_utilizador WHERE (? IS NULL OR c.id_livro = ?) ORDER BY c.data DESC', [idLivro, idLivro]
        );
        res.json(criticas);
    } catch(erro) {
        console.error(erro);
        res.status(500).json({ mensagem: 'Erro ao consultar críticas.' });
    }
});

router.post('/', autenticar, async (req, res) => {
    const { id_livro, classigicacao, texto } = req.body ?? {};
    const id_utilizador = req.utilizador.id_utilizador;

    if(!idValido(id_livro)){
        return res.status(400).json({ mensagem: 'ID do livro inválido.' });
    }

    if(!classificacaoValida(classigicacao)){
        return res.status(400).json({ mensagem: 'Classificação inválida.' });
    }

    if(!textoValido(texto)){
        return res.status(400).json({ mensagem: 'Texto inválido.' });
    }

    try{
        const [resultado] = await db.execute(
            'INSERT INTO critica (id_livro, id_utilizador, classificacao, texto) VALUES (?, ?, ?, ?)', [id_livro, id_utilizador, classigicacao, texto.trim()]
        );
        res.status(201).json({ id_critica: resultado.insertId, mensagem: 'Crítica registada com sucesso.' });
    } catch(erro) {
        if(erro.code === 'ER_DUP_ENTRY'){
            return res.status(409).json({ mensagem: 'Já existe uma crítica para este livro por este utilizador.' });
        }

        if(erro.code === 'ER_NO_REFERENCED_ROW_2'){
            return res.status(404).json({ mensagem: 'Livro não encontrado.' });
        }

        console.error(erro);
        res.status(500).json({ mensagem: 'Erro ao registar crítica.' });
    }
});

router.patch('/:id', autenticar, async (req, res) => {
    const id = Number(req.params.id);
    const id_utilizador = req.utilizador.id_utilizador;
    const dados = req.body ?? {};
    const { classificacao, texto } = dados;

    if(!idValido(id)){
        return res.status(400).json({ mensagem: 'ID inválido.' });
    }

    if(typeof dados !== 'object' || Array.isArray(dados) || !Object.keys(dados).length || !Object.keys(dados).every(campo => ['classificacao', 'texto'].includes(campo))){
        return res.status(400).json({ mensagem: 'Campos inválidos.' });
    }

    if(classificacao !== undefined && !classificacaoValida(classificacao)){
        return res.status(400).json({ mensagem: 'Classificação inválida.' });
    }

    if(texto !== undefined && !textoValido(texto)){
        return res.status(400).json({ mensagem: 'Texto inválido.' });
    }

    try{
        const [resultado] = await db.execute(
            'UPDATE critica SET classificacao = COALESCE(?, classificacao), texto = COALESCE(?, texto) WHERE id_critica = ? AND id_utilizador = ?', [classificacao ?? null, texto?.trim() ?? null, id, id_utilizador]
        );

        if(resultado.affectedRows === 0){
            return res.status(404).json({ mensagem: 'Crítica não encontrada.' });
        }
        res.json({ mensagem: 'Crítica atualizada com sucesso.' });
    }catch(erro) {
        console.error(erro);
        res.status(500).json({ mensagem: 'Erro ao atualizar crítica.' });
    }
});

router.delete('/:id', autenticar, async (req, res) => {
    const id = Number(req.params.id);
    const id_utilizador = req.utilizador.id_utilizador;

    if(!idValido(id)){
        return res.status(400).json({ mensagem: 'ID inválido.' });
    }
    
    try{
        const [resultado] = await db.execute(
            'DELETE FROM critica WHERE id_critica = ? AND id_utilizador = ?', [id, id_utilizador]
        );

        if(resultado.affectedRows === 0){
            return res.status(404).json({ mensagem: 'Crítica não encontrada.' });
        }
        res.status(204).send();
    } catch(erro) {
        console.error(erro);
        res.status(500).json({ mensagem: 'Erro ao apagar crítica.' });
    }
});

module.exports = router;