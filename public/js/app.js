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
        const livros = await pesquisarOpenLibrary(
            consultaRecomendacoes
        );

        mostrarLivrosExternos(
            container,
            livros,
            'Não existem recomendações disponíveis.',
            4
        );

    } catch (erro) {
        mostrarMensagem(
            container,
            'Não foi possível carregar as recomendações.'
        );
    }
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

window.addEventListener('pageshow', (event) => {
    if (event.persisted) {
        window.location.reload();
    }
});

carregarPagina();