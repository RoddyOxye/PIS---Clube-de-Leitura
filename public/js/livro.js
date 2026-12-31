async function carregarPagina() {
    const estado = document.getElementById('estado');

    try {
        const utilizador = await verificarSessao();

        carregarHeader(utilizador);

        const parametros = new URLSearchParams(
            window.location.search
        );

        const isbn = parametros.get('isbn');

        let livro;
        let externo = false;

        if (isbn) {
            if (!/^97[89]\d{10}$/.test(isbn)) {
                throw new Error('ISBN inválido.');
            }

            livro = await carregarLivroExterno(isbn);
            externo = true;

        } else {
            const id = Number(parametros.get('id'));

            if (!Number.isSafeInteger(id) ||
                id < 1 || id > 4294967295) {
                throw new Error('ID do livro inválido.');
            }

            livro = await consultar(`/api/livros/${id}`);
        }

        mostrarDetalhes(livro, externo);

        estado.hidden = true;
        document.getElementById('conteudo').hidden = false;

    } catch (erro) {
        estado.textContent = erro.message;
    }
}

async function carregarLivroExterno(isbn) {
    const guardado = sessionStorage.getItem('livro-externo');

    if (guardado) {
        const livro = JSON.parse(guardado);

        if (livro.isbn === isbn) {
            return livro;
        }
    }

    const livros = await pesquisarOpenLibrary(isbn);

    const livro = livros.find(item => item.isbn === isbn);

    if (!livro) {
        throw new Error('Livro não encontrado.');
    }

    return livro;
}

function mostrarDetalhes(livro, externo) {
    document.getElementById('capa-detalhes')
        .replaceChildren(criarCapa(livro));

    document.getElementById('titulo').textContent =
        livro.titulo;

    const autores = externo
        ? livro.autores
        : livro.autores.map(autor => autor.nome);

    document.getElementById('autores').textContent =
        `Autores: ${autores.join(', ') || 'Desconhecido'}`;

    document.getElementById('generos').textContent =
        externo
            ? 'Géneros: Não disponíveis'
            : 'Géneros: ' + livro.generos
                .map(genero => genero.nome).join(', ');

    document.getElementById('isbn').textContent =
        `ISBN: ${livro.isbn}`;

    document.getElementById('ano').textContent =
        `${externo ? 'Primeira publicação' : 'Ano de publicação'}: ${
            livro.ano_publicacao ?? 'Desconhecido'
        }`;

    document.getElementById('paginas').textContent =
        `Número de páginas: ${
            livro.numero_paginas ?? 'Desconhecido'
        }`;

    document.getElementById('classificacao').textContent =
        livro.classificacao_media != null
            ? `★ ${livro.classificacao_media} / 5`
            : 'Sem classificação no nosso clube';

    document.getElementById('sinopse').textContent =
        livro.sinopse || 'Sinopse indisponível.';

    document.title = `${livro.titulo} | Clube de Leitura`;
}

window.addEventListener('pageshow', event => {
    if (event.persisted) {
        window.location.reload();
    }
});

carregarPagina();