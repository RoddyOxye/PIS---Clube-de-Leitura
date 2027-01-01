const consultaRecomendacoes = 'subject:fiction';

async function pesquisarOpenLibrary(pesquisa, pagina = null) {
    const parametros = new URLSearchParams({ pesquisa });

    if (pagina !== null) {
        parametros.set('pagina', pagina);
    }

    const resposta = await pedidoAPI(
        `/api/openlibrary?${parametros}`
    );

    const dados = await resposta.json();

    if (!resposta.ok) {
        throw new Error(dados.mensagem);
    }

    if (pagina === null) {
        return dados;
    }

    return {
        livros: dados,
        temMais: resposta.headers.get('X-Tem-Mais') === 'true'
    };
}

function criarCapa(livro, tamanho = 'L') {
    const capa = document.createElement('div');
    capa.className = 'capa-livro';

    if (livro.capa_url) {
        const imagem = document.createElement('img');

        let url = livro.capa_url;

        if (url.startsWith('https://covers.openlibrary.org/')) {
            url = url.replace(/-L\.jpg$/, `-${tamanho}.jpg`);
        }

        imagem.src = url;
        imagem.alt = `Capa de ${livro.titulo}`;
        imagem.loading = 'lazy';
        imagem.decoding = 'async';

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
    titulo.title = livro.titulo;

    cartao.append(criarCapa(livro, 'M'), titulo);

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

        classificacao.textContent =
            livro.classificacao_media != null
                ? `★ ${livro.classificacao_media} / 5`
                : livro.estado === 'a_ler'
                    ? 'A ler'
                    : 'Sem classificação';

        const link = document.createElement('a');

        link.className = 'acao-livro';
        link.href = `livro.html?id=${livro.id_livro}`;
        link.textContent = 'Ver livro';

        cartao.append(classificacao, link);

        container.appendChild(cartao);
    });
}

function mostrarLivrosExternos(
    container, livros, mensagem, limite = livros.length
) {
    container.replaceChildren();

    if (livros.length === 0) {
        mostrarMensagem(container, mensagem);
        return;
    }

    livros.slice(0, limite).forEach(livro => {
        const cartao = criarCartaoLivro(livro);

        const autores = document.createElement('p');

        autores.textContent = livro.autores.length
            ? livro.autores.join(', ')
            : 'Autor desconhecido';

        cartao.appendChild(autores);

        if (livro.isbn) {
            const link = document.createElement('a');

            link.className = 'acao-livro';
            link.href = `livro.html?isbn=${livro.isbn}`;
            link.textContent = 'Ver livro';

            link.addEventListener('click', () => {
                sessionStorage.setItem(
                    'livro-externo',
                    JSON.stringify(livro)
                );
            });

            cartao.appendChild(link);
        } else {
            const aviso = document.createElement('p');
            aviso.textContent = 'Sem ISBN-13 disponível.';

            cartao.appendChild(aviso);
        }

        container.appendChild(cartao);
    });
}

function mostrarMensagem(container, texto) {
    const mensagem = document.createElement('p');

    mensagem.className = 'mensagem-vazia';
    mensagem.textContent = texto;

    container.replaceChildren(mensagem);
}