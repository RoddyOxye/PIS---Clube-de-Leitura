const btnMembro = document.getElementById('btn-membro');
const linkEditar = document.getElementById('link-editar-clube');

const containerLivro = document.getElementById('livro-atual');
const containerMembros = document.getElementById('membros-clube');
const containerSessoes = document.getElementById('sessoes-clube');

const estadoClube = document.getElementById('estado-clube');

let utilizadorAtual = null;
let clubeAtual = null;
let membros = [];
let idClube = null;

async function carregarPagina() {
    const estado = document.getElementById('estado');

    try {
        utilizadorAtual = await verificarSessao();

        carregarHeader(utilizadorAtual);

        const parametros = new URLSearchParams(
            window.location.search
        );

        idClube = Number(parametros.get('id'));

        if (
            !Number.isSafeInteger(idClube) ||
            idClube < 1 ||
            idClube > 4294967295
        ) {
            throw new Error('ID do clube inválido.');
        }

        [clubeAtual, membros] = await Promise.all([
            pedidoClube(`/api/clubes/${idClube}`),
            pedidoClube(`/api/clubes/${idClube}/membros`)
        ]);

        apresentarClube();

        estado.hidden = true;

        document.getElementById('conteudo').hidden = false;

        await Promise.all([
            carregarLivro(),
            carregarSessoes()
        ]);

        btnMembro.disabled = false;

    } catch (erro) {
        estado.hidden = false;
        estado.textContent = erro.message;
    }
}

function souCriador() {
    return Number(clubeAtual.id_criador) ===
        Number(utilizadorAtual.id_utilizador);
}

function souMembro() {
    return membros.some(membro =>
        Number(membro.id_utilizador) ===
        Number(utilizadorAtual.id_utilizador)
    );
}

function apresentarClube() {
    document.getElementById('nome-clube').textContent =
        clubeAtual.nome;

    document.getElementById('total-membros').textContent =
        membros.length === 1
            ? '1 membro'
            : `${membros.length} membros`;

    document.getElementById('titulo-membros').textContent =
        `Membros (${membros.length})`;

    document.title =
        `${clubeAtual.nome} | Clube de Leitura`;

    atualizarBotaoMembro();

    apresentarMembros();
}

function atualizarBotaoMembro() {
    const criador = souCriador();
    const membro = souMembro();

    const estado = document.getElementById('estado-membro');

    const linkSessoes = document.getElementById(
        'link-sessoes-clube'
    );

    linkEditar.hidden = !criador;

    linkEditar.href = `clubes.html?editar=${idClube}`;

    btnMembro.hidden = criador;

    btnMembro.textContent = membro
        ? 'Sair do clube'
        : 'Aderir ao clube';

    btnMembro.classList.toggle('sair', membro);

    estado.textContent = criador
        ? 'Criaste este clube'
        : membro
            ? '✓ Fazes parte deste clube'
            : '';

    linkSessoes.hidden = !membro;

    linkSessoes.href = `sessoes.html?id_clube=${idClube}`;

    linkSessoes.textContent = criador
        ? 'Gerir sessões'
        : 'Ver todas as sessões';

    atualizarChatClube(
        idClube,
        utilizadorAtual.id_utilizador,
        membro
    );
}

async function carregarLivro() {
    if (!clubeAtual.id_livro_atual) {
        mostrarTexto(
            containerLivro,
            'Este clube ainda não tem um livro definido.'
        );

        return;
    }

    try {
        const livro = await consultar(
            `/api/livros/${clubeAtual.id_livro_atual}`
        );

        apresentarLivro(livro);

    } catch {
        mostrarTexto(
            containerLivro,
            'Não foi possível carregar o livro atual.'
        );
    }
}

function apresentarLivro(livro) {
    const detalhes = document.createElement('div');

    detalhes.className = 'detalhes-livro-clube';

    const informacao = document.createElement('div');

    informacao.className = 'informacao-livro-clube';

    const titulo = document.createElement('h3');
    titulo.textContent = livro.titulo;

    const autores = document.createElement('p');

    autores.textContent = livro.autores?.length
        ? livro.autores.map(autor => autor.nome).join(', ')
        : 'Autor desconhecido';

    const link = document.createElement('a');

    link.className = 'acao-livro';
    link.href = `livro.html?id=${livro.id_livro}`;
    link.textContent = 'Ver livro';

    informacao.append(titulo, autores, link);

    detalhes.append(
        criarCapa(livro),
        informacao
    );

    containerLivro.replaceChildren(detalhes);
}

function apresentarMembros() {
    containerMembros.replaceChildren();

    membros.forEach(membro => {
        const cartao = document.createElement('div');

        cartao.className = 'membro-clube';

        const avatar = document.createElement('div');

        avatar.className = 'avatar-membro';

        avatar.textContent =
            membro.nome.charAt(0).toUpperCase();

        avatar.setAttribute('aria-hidden', 'true');

        const informacao = document.createElement('div');

        informacao.className = 'informacao-membro';

        const nome = document.createElement('strong');

        nome.textContent = membro.nome;

        const perfil = document.createElement('p');

        const criador =
            Number(membro.id_utilizador) ===
            Number(clubeAtual.id_criador);

        const proprioUtilizador =
            Number(membro.id_utilizador) ===
            Number(utilizadorAtual.id_utilizador);

        perfil.textContent = criador
            ? 'Criador'
            : 'Membro';

        if (proprioUtilizador) {
            perfil.textContent += ' · Tu';
        }

        informacao.append(nome, perfil);

        cartao.append(avatar, informacao);

        containerMembros.appendChild(cartao);
    });
}

async function carregarSessoes() {
    if (!souMembro()) {
        mostrarTexto(
            containerSessoes,
            'Adere ao clube para consultares as sessões de leitura.'
        );

        return;
    }

    mostrarTexto(
        containerSessoes,
        'A carregar sessões...'
    );

    try {
        const sessoes = await consultar(
            `/api/sessoes?id_clube=${idClube}`
        );

        const proximas = sessoes.filter(sessao =>
            new Date(sessao.data_hora).getTime() >= Date.now()
        );

        proximas.sort((a, b) =>
            new Date(a.data_hora) - new Date(b.data_hora)
        );

        apresentarSessoes(proximas);

    } catch {
        mostrarTexto(
            containerSessoes,
            'Não foi possível carregar as sessões.'
        );
    }
}

function apresentarSessoes(sessoes) {
    containerSessoes.replaceChildren();

    if (sessoes.length === 0) {
        mostrarTexto(
            containerSessoes,
            'Ainda não existem sessões futuras neste clube.'
        );

        return;
    }

    sessoes.forEach(sessao => {
        const data = new Date(sessao.data_hora);

        const cartao = document.createElement('article');

        cartao.className = 'sessao-clube';

        const dataSessao = document.createElement('div');

        dataSessao.className = 'data-sessao';

        const dia = document.createElement('strong');

        dia.textContent = data.getDate();

        const mes = document.createElement('span');

        mes.textContent = data.toLocaleDateString('pt-PT', {
            month: 'short'
        });

        dataSessao.append(dia, mes);

        const informacao = document.createElement('div');

        informacao.className = 'informacao-sessao';

        const nome = document.createElement('h3');

        nome.textContent = sessao.nome;

        const livro = document.createElement('p');

        livro.textContent = sessao.titulo;

        const horario = document.createElement('p');

        horario.textContent = data.toLocaleString('pt-PT', {
            dateStyle: 'medium',
            timeStyle: 'short'
        });

        informacao.append(nome, livro, horario);

        cartao.append(dataSessao, informacao);

        containerSessoes.appendChild(cartao);
    });
}

async function alterarMembro() {
    if (btnMembro.disabled || souCriador()) {
        return;
    }

    const membro = souMembro();

    if (membro) {
        const confirmado = confirm(
            'Tens a certeza de que queres sair deste clube? ' +
            'As tuas inscrições e mensagens serão eliminadas.'
        );

        if (!confirmado) return;
    }

    btnMembro.disabled = true;

    mostrarEstado('A processar...');

    try {
        await pedidoClube(
            `/api/clubes/${idClube}/membros`,
            membro ? 'DELETE' : 'POST'
        );

        if (membro) {
            atualizarChatClube(
                idClube,
                utilizadorAtual.id_utilizador,
                false
            );
        }

        const mensagem = membro
            ? 'Saíste do clube com sucesso.'
            : 'Aderiste ao clube com sucesso!';

        try {
            membros = await pedidoClube(
                `/api/clubes/${idClube}/membros`
            );

            apresentarClube();

            await carregarSessoes();

            mostrarEstado(mensagem);

            btnMembro.disabled = false;

        } catch {
            if (membro) {
                mostrarTexto(
                    containerSessoes,
                    'Já não fazes parte deste clube.'
                );
            }

            mostrarEstado(
                `${mensagem} Atualiza a página para carregar os dados.`
            );
        }

    } catch (erro) {
        mostrarEstado(erro.message, true);

        btnMembro.disabled = false;
    }
}

async function pedidoClube(url, method = 'GET') {
    const resposta = await pedidoAPI(url, { method });

    if (resposta.status === 204) {
        return;
    }

    const dados = await resposta.json().catch(() => ({}));

    if (!resposta.ok) {
        throw new Error(
            dados.mensagem ||
            'Não foi possível realizar a operação.'
        );
    }

    return dados;
}

function mostrarTexto(container, texto) {
    const mensagem = document.createElement('p');

    mensagem.className = 'texto-secundario';
    mensagem.textContent = texto;

    container.replaceChildren(mensagem);
}

function mostrarEstado(mensagem, erro = false) {
    estadoClube.textContent = mensagem;

    estadoClube.classList.toggle('erro', erro);
}

btnMembro.addEventListener(
    'click',
    alterarMembro
);

window.addEventListener('pageshow', event => {
    if (event.persisted) {
        window.location.reload();
    }
});

carregarPagina();