async function carregarPagina() {
    const estado = document.getElementById('estado');

    try {
        const utilizador = await verificarSessao();

        carregarHeader(utilizador);

        const parametros = new URLSearchParams(window.location.search);
        const id = Number(parametros.get('id'));

        if (!Number.isSafeInteger(id) || id < 1 ||
            id > 4294967295) {
            throw new Error('ID do livro inválido.');
        }

        const resposta = await pedidoAPI(`/api/livros/${id}`);
        const livro = await resposta.json();

        if (!resposta.ok) {
            throw new Error(livro.mensagem);
        }

        document.getElementById('capa-detalhes')
            .appendChild(criarCapa(livro));

        document.getElementById('titulo').textContent =
            livro.titulo;

        document.getElementById('autores').textContent =
            'Autores: ' + livro.autores.map(autor => autor.nome).join(', ');

        document.getElementById('generos').textContent =
            'Géneros: ' + livro.generos.map(genero => genero.nome).join(', ');

        document.getElementById('isbn').textContent =
            `ISBN: ${livro.isbn}`;

        document.getElementById('ano').textContent =
            `Ano de publicação: ${livro.ano_publicacao ?? 'Desconhecido'}`;

        document.getElementById('paginas').textContent =
            `Número de páginas: ${livro.numero_paginas ?? 'Desconhecido'}`;

        document.getElementById('classificacao').textContent =
            livro.classificacao_media != null
                ? `★ ${livro.classificacao_media} / 5`
                : 'Sem classificação';

        document.getElementById('sinopse').textContent =
            livro.sinopse || 'Sinopse indisponível.';

        document.title = `${livro.titulo} | Clube de Leitura`;

        estado.hidden = true;
        document.getElementById('conteudo').hidden = false;

    } catch (erro) {
        estado.textContent = erro.message;
    }
}

window.addEventListener('pageshow', (event) => {
    if (event.persisted) {
        window.location.reload();
    }
});

carregarPagina();