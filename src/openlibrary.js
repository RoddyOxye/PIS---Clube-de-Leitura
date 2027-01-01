const express = require('express');
const router = express.Router();
const db = require('./db');
const autenticar = require('./middleware/autenticacao');

const DURACAO_CACHE = 30 * 60 * 1000;
const LIMITE_CACHE = 300;

const cache = new Map();
const pedidosEmCurso = new Map();

let ultimaPesquisa = 0;

async function consultarOpenLibrary(url) {
    const guardado = cache.get(url);

    if (guardado && Date.now() - guardado.data < DURACAO_CACHE) {
        cache.delete(url);
        cache.set(url, guardado);

        return guardado.dados;
    }

    cache.delete(url);

    if (pedidosEmCurso.has(url)) {
        return pedidosEmCurso.get(url);
    }

    const pedido = pedirOpenLibrary(url);

    pedidosEmCurso.set(url, pedido);

    try {
        const dados = await pedido;

        cache.set(url, {
            dados,
            data: Date.now()
        });

        if (cache.size > LIMITE_CACHE) {
            cache.delete(cache.keys().next().value);
        }

        return dados;

    } finally {
        pedidosEmCurso.delete(url);
    }
}

async function pedirOpenLibrary(url) {
    const contacto = process.env.OPEN_LIBRARY_EMAIL?.trim();
    const intervalo = contacto ? 350 : 1000;

    const agora = Date.now();
    const espera = Math.max(0, ultimaPesquisa + intervalo - agora);

    if (espera > 3000) {
        throw criarErro(429, 'Demasiados pedidos. Tenta novamente.');
    }

    ultimaPesquisa = agora + espera;

    if (espera > 0) {
        await new Promise(resolve => setTimeout(resolve, espera));
    }

    try {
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

        return await resposta.json();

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

async function encontrarLivro(ligacao, isbn) {
    const [livros] = await ligacao.execute(
        'SELECT id_livro, titulo FROM livro WHERE isbn = ?',
        [isbn]
    );

    return livros[0];
}

function devolverLivro(res, livro) {
    return res.status(200).json({
        id_livro: livro.id_livro,
        titulo: livro.titulo,
        importado: false,
        mensagem: 'Livro já disponível no catálogo.'
    });
}

async function completarDetalhes(livro) {
    const parametros = new URLSearchParams({
        bibkeys: `ISBN:${livro.isbn}`,
        jscmd: 'data',
        format: 'json'
    });

    const dadosEdicao = await consultarOpenLibrary(
        `https://openlibrary.org/api/books?${parametros}`
    ).catch(() => null);

    const edicao = dadosEdicao?.[`ISBN:${livro.isbn}`];

    livro.numero_paginas = edicao?.number_of_pages || null;

    livro.generos = (edicao?.subjects || [])
        .map(tema => tema.name)
        .filter(Boolean)
        .slice(0, 4);

    livro.sinopse = null;

    if (/^\/works\/OL\d+W$/.test(livro.id_openlibrary)) {
        const obra = await consultarOpenLibrary(
            `https://openlibrary.org${livro.id_openlibrary}.json`
        ).catch(() => null);

        livro.sinopse =
            typeof obra?.description === 'string'
                ? obra.description
                : obra?.description?.value || null;

        if (!livro.generos.length) {
            livro.generos = (obra?.subjects || []).slice(0, 4);
        }
    }
}

router.get('/', autenticar, async (req, res) => {
    const pesquisa = req.query.pesquisa;
    const pagina = Number(req.query.pagina ?? 1);
    const limite = 15;

    if (typeof pesquisa !== 'string' ||
        pesquisa.trim().length < 2 ||
        pesquisa.length > 255) {
        return res.status(400).json({
            mensagem: 'Pesquisa inválida.'
        });
    }

    if (!Number.isSafeInteger(pagina) ||
        pagina < 1 || pagina > 100) {
        return res.status(400).json({
            mensagem: 'Página inválida.'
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
            limit: limite,
            page: pagina,
            fields: 'key,title,author_name,isbn,first_publish_year,cover_i'
        });

        if (termo === 'subject:fiction') {
            parametros.set('sort', 'readinglog');
        }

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

        if (req.query.pagina === undefined &&
            /^97[89]\d{10}$/.test(isbnPesquisa)) {

            const livro = livros.find(
                item => item.isbn === isbnPesquisa
            );

            if (livro) {
                await completarDetalhes(livro);
            }
        }

        const total = Number(
            dados.numFound ?? dados.num_found
        );

        const temMais = pagina < 100 &&
            dados.docs.length > 0 &&
            (Number.isFinite(total) && dados.numFoundExact !== false
                ? pagina * limite < total
                : dados.docs.length === limite);

        res.set('X-Tem-Mais', String(temMais));

        res.json(livros);

    } catch (erro) {
        console.error(erro);

        res.status(erro.status || 502).json({
            mensagem: erro.message
        });
    }
});

router.post('/importar', autenticar, async (req, res) => {
    const { isbn } = req.body ?? {};

    if (typeof isbn !== 'string' || !/^97[89]\d{10}$/.test(isbn)) {
        return res.status(400).json({
            mensagem: 'ISBN inválido.'
        });
    }

    let ligacao;

    try {
        const existente = await encontrarLivro(db, isbn);

        if (existente) {
            return devolverLivro(res, existente);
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

        const titulo = typeof livro.title === 'string'
            ? livro.title.trim()
            : '';

        const autores = Array.isArray(livro.authors)
            ? livro.authors
                .map(autor => typeof autor?.name === 'string'
                    ? autor.name.trim()
                    : '')
                .filter(Boolean)
            : [];

        if (!titulo || titulo.length > 255 ||
            autores.length === 0 ||
            autores.some(nome => nome.length > 150)) {
            return res.status(422).json({
                mensagem: 'O livro não possui dados suficientes para importar.'
            });
        }

        const ano = typeof livro.publish_date === 'string'
            ? livro.publish_date.match(/\b[1-9]\d{3}\b/)
            : null;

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

        await ligacao.execute(
            `INSERT INTO genero (nome)
             VALUES (?)
             ON DUPLICATE KEY UPDATE nome = nome`,
            ['Por classificar']
        );

        const [generos] = await ligacao.execute(
            'SELECT id_genero FROM genero WHERE nome = ?',
            ['Por classificar']
        );

        await ligacao.execute(
            `INSERT INTO livro_genero (id_livro, id_genero)
             VALUES (?, ?)`,
            [idLivro, generos[0].id_genero]
        );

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

        await ligacao.commit();

        res.location(`/api/livros/${idLivro}`)
            .status(201).json({
                id_livro: idLivro,
                titulo,
                importado: true,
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
            try {
                const existente = await encontrarLivro(
                    ligacao || db,
                    isbn
                );

                if (existente) {
                    return devolverLivro(res, existente);
                }

            } catch (erroConsulta) {
                console.error(erroConsulta);
            }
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