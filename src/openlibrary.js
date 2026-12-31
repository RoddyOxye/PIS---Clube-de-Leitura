const express = require('express');
const router = express.Router();
const autenticar = require('./middleware/autenticacao');

const cache = new Map();
let ultimaPesquisa = 0;

router.get('/', autenticar, async (req, res) => {
    const pesquisa = req.query.pesquisa;

    if (typeof pesquisa !== 'string' ||
        pesquisa.trim().length < 2 ||
        pesquisa.length > 255) {
        return res.status(400).json({
            mensagem: 'Pesquisa inválida.'
        });
    }

    const termo = pesquisa.trim();
    const guardado = cache.get(termo);

    if (guardado && Date.now() - guardado.data < 300000) {
        return res.json(guardado.livros);
    }

    if (Date.now() - ultimaPesquisa < 1000) {
        return res.status(429).json({
            mensagem: 'Aguarda um instante antes de pesquisar novamente.'
        });
    }

    ultimaPesquisa = Date.now();

    try {
        const isbnPesquisa = termo.replace(/[\s-]/g, '');

        const consulta = /^\d{13}$/.test(isbnPesquisa)
            ? `isbn:${isbnPesquisa}`
            : termo;

        const parametros = new URLSearchParams({
            q: consulta,
            limit: 15,
            fields: 'key,title,author_name,isbn,first_publish_year,cover_i'
        });

        const url = `https://openlibrary.org/search.json?${parametros}`;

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
            return res.status(429).json({
                mensagem: 'Limite de pedidos à Open Library atingido.'
            });
        }

        if (!resposta.ok) {
            return res.status(502).json({
                mensagem: 'Erro ao comunicar com a Open Library.'
            });
        }

        const dados = await resposta.json();

        if (!Array.isArray(dados.docs)) {
            return res.status(502).json({
                mensagem: 'Resposta inválida da Open Library.'
            });
        }

        const livros = dados.docs.map(livro => {
            const isbns = (livro.isbn || []).filter(
                isbn => /^97[89]\d{10}$/.test(isbn)
            );

            const isbn = isbns.includes(isbnPesquisa)
                ? isbnPesquisa
                : isbns[0] || null;

            return {
                id_openlibrary: livro.key,
                titulo: livro.title,
                autores: livro.author_name || [],
                isbn,
                ano_publicacao: livro.first_publish_year || null,
                capa_url: livro.cover_i
                    ? `https://covers.openlibrary.org/b/id/${livro.cover_i}-L.jpg`
                    : null
            };
        });

        if (cache.size >= 100) {
            cache.delete(cache.keys().next().value);
        }

        cache.set(termo, {
            livros,
            data: Date.now()
        });

        res.json(livros);

    } catch (erro) {
        console.error(erro);

        if (erro.name === 'TimeoutError') {
            return res.status(504).json({
                mensagem: 'A Open Library demorou demasiado a responder.'
            });
        }

        res.status(502).json({
            mensagem: 'Erro ao comunicar com a Open Library.'
        });
    }
});

module.exports = router;