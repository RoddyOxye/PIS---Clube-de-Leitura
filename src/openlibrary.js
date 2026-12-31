const express = require('express');
const router = express.Router();
const db = require('./db');
const autenticar = require('./middleware/autenticacao');
const administrador = require('./middleware/autorizacao');

const cache = new Map();
let ultimaPesquisa = 0;

async function consultarOpenLibrary(url) {
    const guardado = cache.get(url);

    if (guardado && Date.now() - guardado.data < 300000) {
        return guardado.dados;
    }

    if (Date.now() - ultimaPesquisa < 1000) {
        throw criarErro(429, 'Aguarda um instante antes de pesquisar novamente.');
    }

    ultimaPesquisa = Date.now();

    try {
        const contacto = process.env.OPEN_LIBRARY_EMAIL;

        const resposta = await fetch(url, {
            headers: {
                'User-Agent': contacto
                    ? `ClubeLeituraIPS/1.0 (${contacto})`
                    : 'ClubeLeituraIPS/1.0',
                'Accept': 'application/json'
            },
            signal: AbortSignal.timeout(8000)
        });

        if (resposta.status === 429) {
            throw criarErro(429, 'Limite de pedidos à Open Library atingido.');
        }

        if (!resposta.ok) {
            throw criarErro(502, 'Erro ao comunicar com a Open Library.');
        }

        const dados = await resposta.json();

        if (cache.size >= 100) {
            cache.delete(cache.keys().next().value);
        }

        cache.set(url, {
            dados,
            data: Date.now()
        });

        return dados;

    } catch (erro) {
        if (erro.status) throw erro;

        if (erro.name === 'TimeoutError') {
            throw criarErro(504, 'A Open Library demorou demasiado a responder.');
        }

        throw criarErro(502, 'Erro ao comunicar com a Open Library.');
    }
}

function criarErro(status, mensagem) {
    return Object.assign(new Error(mensagem), { status });
}

router.get('/', autenticar, async (req, res) => {
    const pesquisa = req.query.pesquisa;

    if (typeof pesquisa !== 'string' ||
        pesquisa.trim().length < 2 ||
        pesquisa.length > 255) {
        return res.status(400).json({
            mensagem: 'Pesquisa inválida.'
        });
    }

    try {
        const termo = pesquisa.trim();
        const isbnPesquisa = termo.replace(/[\s-]/g, '');

        const consulta = /^\d{13}$/.test(isbnPesquisa)
            ? `isbn:${isbnPesquisa}`
            : termo;

        const parametros = new URLSearchParams({
            q: consulta,
            limit: 15,
            fields: 'key,title,author_name,isbn,first_publish_year,cover_i'
        });

        const dados = await consultarOpenLibrary(
            `https://openlibrary.org/search.json?${parametros}`
        );

        if (!Array.isArray(dados.docs)) {
            throw criarErro(502, 'Resposta inválida da Open Library.');
        }

        const livros = dados.docs.map(livro => {
            const isbns = (livro.isbn || []).filter(
                isbn => /^97[89]\d{10}$/.test(isbn)
            );

            return {
                id_openlibrary: livro.key,
                titulo: livro.title,
                autores: livro.author_name || [],
                isbn: isbns.includes(isbnPesquisa)
                    ? isbnPesquisa
                    : isbns[0] || null,
                ano_publicacao: livro.first_publish_year || null,
                capa_url: livro.cover_i
                    ? `https://covers.openlibrary.org/b/id/${livro.cover_i}-L.jpg`
                    : null
            };
        });

        res.json(livros);

    } catch (erro) {
        console.error(erro);

        res.status(erro.status || 502).json({
            mensagem: erro.message
        });
    }
});

router.post('/importar', autenticar, administrador, async (req, res) => {
    const { isbn, generos } = req.body ?? {};

    if (typeof isbn !== 'string' || !/^97[89]\d{10}$/.test(isbn)) {
        return res.status(400).json({
            mensagem: 'ISBN inválido.'
        });
    }

    if (!Array.isArray(generos) || generos.length === 0 ||
        !generos.every(id =>
            Number.isInteger(id) && id > 0 && id <= 4294967295
        )) {
        return res.status(400).json({
            mensagem: 'Indica géneros válidos.'
        });
    }

    let ligacao;

    try {
        const [existentes] = await db.execute(
            'SELECT id_livro FROM livro WHERE isbn = ?',
            [isbn]
        );

        if (existentes.length > 0) {
            return res.status(409).json({
                mensagem: 'Este livro já existe no catálogo.',
                id_livro: existentes[0].id_livro
            });
        }

        const parametros = new URLSearchParams({
            bibkeys: `ISBN:${isbn}`,
            jscmd: 'data',
            format: 'json'
        });

        const dados = await consultarOpenLibrary(
            `https://openlibrary.org/api/books?${parametros}`
        );

        const livro = dados[`ISBN:${isbn}`];

        if (!livro) {
            return res.status(404).json({
                mensagem: 'Livro não encontrado na Open Library.'
            });
        }

        const titulo = livro.title?.trim();

        const autores = (livro.authors || [])
            .map(autor => autor.name?.trim())
            .filter(Boolean);

        if (!titulo || titulo.length > 255 ||
            autores.length === 0 ||
            autores.some(nome => nome.length > 150)) {
            return res.status(422).json({
                mensagem: 'O livro não possui dados suficientes para importar.'
            });
        }

        const ano = livro.publish_date?.match(/\b[1-9]\d{3}\b/);

        const anoPublicacao = ano
            ? Number(ano[0])
            : null;

        const numeroPaginas = Number.isInteger(livro.number_of_pages) &&
            livro.number_of_pages > 0 &&
            livro.number_of_pages <= 65535
            ? livro.number_of_pages
            : null;

        const capa = livro.cover?.large || livro.cover?.medium;

        const capaUrl = typeof capa === 'string' &&
            capa.length <= 2048 &&
            URL.canParse(capa) &&
            ['http:', 'https:'].includes(new URL(capa).protocol)
            ? capa
            : null;

        ligacao = await db.getConnection();
        await ligacao.beginTransaction();

        const [resultado] = await ligacao.execute(
            `INSERT INTO livro (
                titulo, isbn, ano_publicacao,
                numero_paginas, capa_url
             ) VALUES (?, ?, ?, ?, ?)`,
            [
                titulo,
                isbn,
                anoPublicacao,
                numeroPaginas,
                capaUrl
            ]
        );

        const idLivro = resultado.insertId;
        const idsAutores = new Set();

        for (const nome of new Set(autores)) {
            const [existentes] = await ligacao.execute(
                `SELECT id_autor FROM autor
                 WHERE nome = ?
                 ORDER BY id_autor
                 LIMIT 1`,
                [nome]
            );

            if (existentes.length > 0) {
                idsAutores.add(existentes[0].id_autor);
            } else {
                const [resultadoAutor] = await ligacao.execute(
                    'INSERT INTO autor (nome) VALUES (?)',
                    [nome]
                );

                idsAutores.add(resultadoAutor.insertId);
            }
        }

        for (const idAutor of idsAutores) {
            await ligacao.execute(
                `INSERT INTO livro_autor (id_livro, id_autor)
                 VALUES (?, ?)`,
                [idLivro, idAutor]
            );
        }

        for (const idGenero of new Set(generos)) {
            await ligacao.execute(
                `INSERT INTO livro_genero (id_livro, id_genero)
                 VALUES (?, ?)`,
                [idLivro, idGenero]
            );
        }

        await ligacao.commit();

        res.location(`/api/livros/${idLivro}`)
            .status(201).json({
                id_livro: idLivro,
                titulo,
                mensagem: 'Livro importado com sucesso.'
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

        if (erro.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                mensagem: 'Este livro já existe no catálogo.'
            });
        }

        if (erro.code === 'ER_NO_REFERENCED_ROW_2') {
            return res.status(400).json({
                mensagem: 'Um ou mais géneros não existem.'
            });
        }

        if (erro.status) {
            return res.status(erro.status).json({
                mensagem: erro.message
            });
        }

        console.error(erro);

        res.status(500).json({
            mensagem: 'Erro ao importar livro.'
        });

    } finally {
        if (ligacao) ligacao.release();
    }
});

module.exports = router;