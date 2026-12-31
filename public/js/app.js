async function carregarPagina() {
    const estado = document.getElementById('estado');

    try {
        const utilizador = await verificarSessao();

        carregarHeader(utilizador);

        document.getElementById('nome-utilizador').textContent =
            `Olá, ${utilizador.nome}!`;

        estado.hidden = true;
        document.getElementById('conteudo').hidden = false;

        await Promise.all([
            carregarLeituras(),
            carregarLivros(),
            carregarSessoes()
        ]);

    } catch (erro) {
        estado.textContent = erro.message;
    }
}

async function consultar(url) {
    const resposta = await pedidoAPI(url);

    if (!resposta.ok) {
        throw new Error('Erro ao carregar dados.');
    }

    return resposta.json();
}

async function carregarLeituras() {
    const container = document.getElementById('a-ler');

    try {
        const livros = await consultar('/api/biblioteca?estado=a_ler');

        mostrarLivros(
            container,
            livros,
            'Ainda não estás a ler nenhum livro.'
        );

    } catch (erro) {
        mostrarMensagem(container, 'Erro ao carregar leituras.');
    }
}

async function carregarLivros() {
    const container = document.getElementById('livros');

    try {
        const livros = await consultar('/api/livros');

        mostrarLivros(
            container,
            livros,
            'Ainda não existem livros no catálogo.'
        );

    } catch (erro) {
        mostrarMensagem(container, 'Erro ao carregar livros.');
    }
}

function mostrarLivros(container, livros, mensagem) {
    container.replaceChildren();

    if (livros.length === 0) {
        mostrarMensagem(container, mensagem);
        return;
    }

    livros.slice(0, 4).forEach(livro => {
        const cartao = document.createElement('article');
        cartao.className = 'livro';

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

        const titulo = document.createElement('h3');
        titulo.textContent = livro.titulo;

        const classificacao = document.createElement('p');

        if (livro.classificacao_media != null) {
            classificacao.textContent =
                `★ ${livro.classificacao_media} / 5`;
        } else if (livro.estado === 'a_ler') {
            classificacao.textContent = 'A ler';
        } else {
            classificacao.textContent = 'Sem classificação';
        }

        cartao.append(capa, titulo, classificacao);
        container.appendChild(cartao);
    });
}

async function carregarSessoes() {
    const container = document.getElementById('sessoes');

    try {
        const sessoes = await consultar('/api/sessoes');

        const proximas = sessoes.filter(sessao =>
            new Date(sessao.data_hora).getTime() >= Date.now()
        );

        proximas.sort((a, b) =>
            new Date(a.data_hora) - new Date(b.data_hora)
        );

        container.replaceChildren();

        if (proximas.length === 0) {
            mostrarMensagem(container, 'Não tens sessões próximas.');
            return;
        }

        proximas.slice(0, 3).forEach(sessao => {
            const cartao = document.createElement('article');
            cartao.className = 'sessao';

            const nome = document.createElement('h3');
            nome.textContent = sessao.nome;

            const clube = document.createElement('p');
            clube.textContent = sessao.nome_clube;

            const data = document.createElement('p');
            data.textContent = new Date(
                sessao.data_hora
            ).toLocaleString('pt-PT');

            cartao.append(nome, clube, data);
            container.appendChild(cartao);
        });

    } catch (erro) {
        mostrarMensagem(container, 'Erro ao carregar sessões.');
    }
}

function mostrarMensagem(container, texto) {
    const mensagem = document.createElement('p');

    mensagem.className = 'mensagem-vazia';
    mensagem.textContent = texto;

    container.replaceChildren(mensagem);
}

window.addEventListener('pageshow', (event) => {
    if (event.persisted) {
        window.location.reload();
    }
});

carregarPagina();