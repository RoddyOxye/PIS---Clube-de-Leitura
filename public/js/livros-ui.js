function criarCapa(livro) {
    const capa = document.createElement('div');
    capa.className = 'capa-livro';

    if (livro.capa_url) {
        const imagem = document.createElement('img');

        imagem.src = livro.capa_url;
        imagem.alt = `Capa de ${livro.titulo}`;
        imagem.loading = 'lazy';

        imagem.addEventListener('error', () => {
            capa.textContent = 'Sem capa';
        });

        capa.appendChild(imagem);
    } else {
        capa.textContent = 'Sem capa';
    }

    return capa;
}

function criarCartaoLivro(livro) {
    const cartao = document.createElement('article');
    cartao.className = 'livro';

    const titulo = document.createElement('h3');
    titulo.textContent = livro.titulo;

    cartao.append(criarCapa(livro), titulo);

    return cartao;
}

function mostrarLivros(container, livros, mensagem, limite = 4) {
    container.replaceChildren();

    if (livros.length === 0) {
        mostrarMensagem(container, mensagem);
        return;
    }

    livros.slice(0, limite).forEach(livro => {
        const cartao = criarCartaoLivro(livro);

        const classificacao = document.createElement('p');

        if (livro.classificacao_media != null) {
            classificacao.textContent =
                `★ ${livro.classificacao_media} / 5`;

        } else if (livro.estado === 'a_ler') {
            classificacao.textContent = 'A ler';

        } else {
            classificacao.textContent = 'Sem classificação';
        }

        const link = document.createElement('a');

        link.className = 'acao-livro';
        link.href = `livro.html?id=${livro.id_livro}`;
        link.textContent = 'Ver livro';

        cartao.append(classificacao, link);

        container.appendChild(cartao);
    });
}

function mostrarMensagem(container, texto) {
    const mensagem = document.createElement('p');

    mensagem.className = 'mensagem-vazia';
    mensagem.textContent = texto;

    container.replaceChildren(mensagem);
}