const express = require('express');
const router = express.Router();
const db = require('./db');
const autenticar = require('./middleware/autenticacao');
const administrador = require('./middleware/autorizacao');

function validarCampos(dados) {
    const campos = [ 'titulo', 'isbn', 'ano_publicacao', 'sinopse', 'numero_paginas', 'capa_url', 'autores', 'generos' ];

    return dados && typeof dados === 'object' && !Array.isArray(dados) && Object.keys(dados).length > 0 && Object.keys(dados).every(campo => campos.includes(campo));
}

function validarIds(ids) {
    return Array.isArray(ids) && ids.length > 0 &&
        ids.every(id => Number.isSafeInteger(id) && id > 0);
}

function validarLivro(dados) {
    if (typeof dados.titulo !== 'string' ||
        !dados.titulo.trim() || dados.titulo.length > 255) {
        return 'Título inválido.';
    }

    if (typeof dados.isbn !== 'string' ||
        !/^97[89]\d{10}$/.test(dados.isbn)) {
        return 'ISBN inválido.';
    }

    for (const valor of [dados.ano_publicacao, dados.numero_paginas]) {
        if (valor != null &&
            (!Number.isInteger(valor) || valor < 1 || valor > 65535)) {
            return 'Ano de publicação ou número de páginas inválido.';
        }
    }

    if (dados.sinopse != null &&
        (typeof dados.sinopse !== 'string' ||
         Buffer.byteLength(dados.sinopse) > 65535)) {
        return 'Sinopse inválida.';
    }

    if (dados.capa_url != null &&
        (typeof dados.capa_url !== 'string' ||
         dados.capa_url.length > 2048 ||
         !URL.canParse(dados.capa_url) ||
         !['http:', 'https:'].includes(new URL(dados.capa_url).protocol))) {
        return 'URL da capa inválido.';
    }
}

router.get('/', autenticar, async (req, res) => {
    const { pesquisa, genero, autor } = req.query;

    if (pesquisa !== undefined &&
    (typeof pesquisa !== 'string' || pesquisa.length > 255)) {
        return res.status(400).json({
            mensagem: 'Pesquisa inválida.'
        });
    }

    let sql = `
        SELECT l.id_livro, l.titulo, l.isbn,
               l.ano_publicacao, l.capa_url,
               ROUND(c.classificacao_media, 2) AS classificacao_media,
               c.total_criticas
        FROM livro l
        JOIN classificacao_livro c ON l.id_livro = c.id_livro
        WHERE 1 = 1
    `;

    const parametros = [];

    if (pesquisa) {
        sql += `
            AND (
                l.titulo LIKE ?
                OR CONVERT(l.isbn USING utf8mb4) LIKE ?
                OR EXISTS (
                    SELECT 1
                    FROM livro_autor la
                    JOIN autor a ON la.id_autor = a.id_autor
                    WHERE la.id_livro = l.id_livro
                    AND a.nome LIKE ?
                )
            )
        `;

        const termo = `%${pesquisa}%`;
        parametros.push(termo, termo, termo);
    }

    if (genero !== undefined) {
        const idGenero = Number(genero);

        if (!Number.isSafeInteger(idGenero) || idGenero < 1) {
            return res.status(400).json({
                mensagem: 'Género inválido.'
            });
        }

        sql += `
            AND EXISTS (
                SELECT 1 FROM livro_genero
                WHERE id_livro = l.id_livro
                AND id_genero = ?
            )
        `;

        parametros.push(idGenero);
    }

    if (autor !== undefined) {
        const idAutor = Number(autor);

        if (!Number.isSafeInteger(idAutor) || idAutor < 1) {
            return res.status(400).json({
                mensagem: 'Autor inválido.'
            });
        }

        sql += `
            AND EXISTS (
                SELECT 1 FROM livro_autor
                WHERE id_livro = l.id_livro
                AND id_autor = ?
            )
        `;

        parametros.push(idAutor);
    }

    sql += ' ORDER BY l.titulo';

    try {
        const [livros] = await db.execute(sql, parametros);

        res.json(livros);

    } catch (erro) {
        console.error(erro);
        res.status(500).json({
            mensagem: 'Erro ao consultar livros.'
        });
    }
});

router.get('/:id', autenticar, async (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isSafeInteger(id) || id < 1) {
        return res.status(400).json({
            mensagem: 'ID inválido.'
        });
    }

    try {
        const [livros] = await db.execute(
            `SELECT l.*, 
                    ROUND(c.classificacao_media, 2) AS classificacao_media,
                    c.total_criticas
             FROM livro l
             JOIN classificacao_livro c ON l.id_livro = c.id_livro
             WHERE l.id_livro = ?`,
            [id]
        );

        if (livros.length === 0) {
            return res.status(404).json({
                mensagem: 'Livro não encontrado.'
            });
        }

        const [autores] = await db.execute(
            `SELECT a.id_autor, a.nome
             FROM autor a
             JOIN livro_autor la ON a.id_autor = la.id_autor
             WHERE la.id_livro = ?`,
            [id]
        );

        const [generos] = await db.execute(
            `SELECT g.id_genero, g.nome
             FROM genero g
             JOIN livro_genero lg ON g.id_genero = lg.id_genero
             WHERE lg.id_livro = ?`,
            [id]
        );

        res.json({
            ...livros[0],
            autores,
            generos
        });

    } catch (erro) {
        console.error(erro);
        res.status(500).json({
            mensagem: 'Erro ao consultar livro.'
        });
    }
});

router.post('/', autenticar, administrador, async (req, res) => {
    if(!validarCampos(req.body)) {
        return res.status(400).json({ mensagem: 'Campos inválidos.' });
    }

    const {
        titulo, isbn, autores, generos,
        ano_publicacao = null,
        sinopse = null,
        numero_paginas = null,
        capa_url = null
    } = req.body ?? {};

    const erro = validarLivro(req.body ?? {});

    if (erro) {
        return res.status(400).json({ mensagem: erro });
    }

    if (!validarIds(autores) || !validarIds(generos)) {
        return res.status(400).json({
            mensagem: 'Indica autores e géneros válidos.'
        });
    }

    let ligacao;

    try {
        ligacao = await db.getConnection();
        await ligacao.beginTransaction();

        const [resultado] = await ligacao.execute(
            `INSERT INTO livro
            (titulo, isbn, ano_publicacao, sinopse, numero_paginas, capa_url)
            VALUES (?, ?, ?, ?, ?, ?)`,
            [titulo.trim(), isbn, ano_publicacao,
             sinopse, numero_paginas, capa_url]
        );

        const id = resultado.insertId;
        await guardarRelacoes(ligacao, id, autores, generos);
        await ligacao.commit();

        res.location('/api/livros/' + id)
            .status(201).json({ id_livro: id });

    } catch (erro) {
        ligacao = await reverter(ligacao);
        responderErro(res, erro);
    } finally {
        if (ligacao) ligacao.release();
    }
});

router.patch('/:id', autenticar, administrador, async (req, res) => {
    const id = Number(req.params.id);
    const dados = req.body;

    if (!Number.isSafeInteger(id) || id < 1) {
        return res.status(400).json({ mensagem: 'ID inválido.' });
    }

    if(!validarCampos(dados)) {
        return res.status(400).json({ mensagem: 'Campos inválidos.' });
    }
    
    if ((dados.autores !== undefined && !validarIds(dados.autores)) ||
        (dados.generos !== undefined && !validarIds(dados.generos))) {
        return res.status(400).json({
            mensagem: 'Autores ou géneros inválidos.'
        });
    }

    let ligacao;

    try {
        ligacao = await db.getConnection();
        await ligacao.beginTransaction();

        const [livros] = await ligacao.execute(
            'SELECT * FROM livro WHERE id_livro = ? FOR UPDATE', [id]
        );

        if (livros.length === 0) {
            await ligacao.rollback();

            return res.status(404).json({
                mensagem: 'Livro não encontrado.'
            });
        }

        const livro = { ...livros[0], ...dados };
        const erro = validarLivro(livro);

        if (erro) {
            await ligacao.rollback();
            return res.status(400).json({ mensagem: erro });
        }

        await ligacao.execute(
            `UPDATE livro SET titulo = ?, isbn = ?, ano_publicacao = ?,
            sinopse = ?, numero_paginas = ?, capa_url = ?
            WHERE id_livro = ?`,
            [livro.titulo.trim(), livro.isbn, livro.ano_publicacao,
             livro.sinopse, livro.numero_paginas, livro.capa_url, id]
        );

        await guardarRelacoes(
            ligacao, id, dados.autores, dados.generos, true
        );

        await ligacao.commit();

        res.json({ mensagem: 'Livro atualizado com sucesso.' });

    } catch (erro) {
        ligacao = await reverter(ligacao);
        responderErro(res, erro);
    } finally {
        if (ligacao) ligacao.release();
    }
});

router.delete('/:id', autenticar, administrador, async (req, res) => {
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

async function guardarRelacoes(ligacao, id, autores, generos, editar = false) {
    if (autores) {
        if (editar) {
            await ligacao.execute(
                'DELETE FROM livro_autor WHERE id_livro = ?', [id]
            );
        }

        for (const autor of new Set(autores)) {
            await ligacao.execute(
                'INSERT INTO livro_autor (id_livro, id_autor) VALUES (?, ?)',
                [id, autor]
            );
        }
    }

    if (generos) {
        if (editar) {
            await ligacao.execute(
                'DELETE FROM livro_genero WHERE id_livro = ?', [id]
            );
        }

        for (const genero of new Set(generos)) {
            await ligacao.execute(
                'INSERT INTO livro_genero (id_livro, id_genero) VALUES (?, ?)',
                [id, genero]
            );
        }
    }
}

async function reverter(ligacao) {
    if (!ligacao) return null;

    try {
        await ligacao.rollback();
        return ligacao;
    } catch {
        ligacao.destroy();
        return null;
    }
}

function responderErro(res, erro) {
    if (erro.code === 'ER_DUP_ENTRY') {
        return res.status(409).json({
            mensagem: 'Já existe um livro com esse ISBN.'
        });
    }

    if (erro.code === 'ER_NO_REFERENCED_ROW_2') {
        return res.status(400).json({
            mensagem: 'Autor ou género inexistente.'
        });
    }

    console.error(erro);

    res.status(500).json({
        mensagem: 'Não foi possível guardar o livro.'
    });
}

module.exports = router;