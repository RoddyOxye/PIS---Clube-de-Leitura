async function carregarPagina() {
    const estado = document.getElementById('estado');

    try {
        const utilizador = await verificarSessao();

        carregarHeader(utilizador);

        const parametros = new URLSearchParams(
            window.location.search
        );

        const isbn = parametros.get('isbn');

        if (isbn) {
            if (!/^97[89]\d{10}$/.test(isbn)) {
                throw new Error('ISBN inválido.');
            }

            await carregarLivroExterno(isbn);

        } else {
            const id = Number(parametros.get('id'));

            if (!Number.isSafeInteger(id) ||
                id < 1 || id > 4294967295) {
                throw new Error('ID inválido.');
            }

            const livro = await consultar(`/api/livros/${id}`);

            mostrarDetalhes(livro, false);
        }

    } catch (erro) {
        estado.hidden = false;
        estado.textContent = erro.message;
    }
}

async function carregarLivroExterno(isbn) {
    let guardado = null;

    try {
        guardado = JSON.parse(
            sessionStorage.getItem('livro-externo')
        );
    } catch {
        guardado = null;
    }

    // Mostra imediatamente a informação da pesquisa anterior.

    if (guardado?.isbn === isbn) {
        mostrarDetalhes(guardado, true);

        document.getElementById('estado-detalhes').textContent =
            'A carregar informações adicionais...';
    }

    try {
        const livros = await pesquisarOpenLibrary(isbn);

        const livro = livros.find(item => item.isbn === isbn);

        if (!livro) {
            throw new Error('Livro não encontrado.');
        }

        mostrarDetalhes(livro, true);

    } catch (erro) {
        if (guardado?.isbn !== isbn) {
            throw erro;
        }

        document.getElementById('estado-detalhes').textContent =
            'Não foi possível carregar as informações adicionais.';
    }
}

function mostrarCampo(id, valor) {
    document.getElementById(`campo-${id}`).hidden = !valor;

    document.getElementById(id).textContent = valor ?? '';
}

function mostrarDetalhes(livro, externo) {
    document.getElementById('capa-detalhes')
        .replaceChildren(criarCapa(livro));

    document.getElementById('titulo').textContent =
        livro.titulo;

    const autores = (livro.autores || []).map(autor =>
        typeof autor === 'string' ? autor : autor.nome
    );

    document.getElementById('autores').textContent =
        autores.join(', ');

    const generos = (livro.generos || []).map(genero =>
        typeof genero === 'string' ? genero : genero.nome
    );

    document.getElementById('generos').textContent =
        generos.join(' · ');

    mostrarCampo('ano', livro.ano_publicacao);
    mostrarCampo('paginas', livro.numero_paginas);
    mostrarCampo('isbn', livro.isbn);

    document.querySelector('#campo-ano span').textContent =
        externo ? 'Primeira publicação' : 'Ano de publicação';

    document.getElementById('classificacao').textContent =
        livro.classificacao_media != null
            ? `★ ${Number(livro.classificacao_media).toFixed(1)} / 5`
            : 'Ainda sem avaliações dos membros';

    document.getElementById('sinopse').textContent =
        livro.sinopse || '';

    document.getElementById('seccao-sinopse').hidden =
        !livro.sinopse;

    document.getElementById('estado-detalhes').textContent = '';

    document.getElementById('estado').hidden = true;
    document.getElementById('conteudo').hidden = false;

    document.title = `${livro.titulo} | Clube de Leitura`;
}

window.addEventListener('pageshow', event => {
    if (event.persisted) {
        window.location.reload();
    }
});

carregarPagina();