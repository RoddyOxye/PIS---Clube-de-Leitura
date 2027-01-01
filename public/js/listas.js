const containerListas = document.getElementById('lista-listas');
const containerLivros = document.getElementById('livros-lista');
const detalhesLista = document.getElementById('detalhes-lista');
const listaVazia = document.getElementById('lista-vazia');
const estadoListas = document.getElementById('estado-listas');
const formLista = document.getElementById('form-lista');
const nomeLista = document.getElementById('nome-lista');
const btnNova = document.getElementById('btn-nova-lista');
const btnEditar = document.getElementById('btn-editar-lista');
const btnEliminar = document.getElementById('btn-eliminar-lista');
const btnCancelar = document.getElementById('btn-cancelar-lista');
const btnGuardar = document.getElementById('btn-guardar-lista');

let listas = [];
let listaAtual = null;
let idSelecionado = null;
let idEdicao = null;

let ocupado = false;
let versaoLista = 0;

async function carregarPagina() {
    const estado = document.getElementById('estado');

    try {
        const utilizador = await verificarSessao();

        carregarHeader(utilizador);

        estado.hidden = true;
        document.getElementById('conteudo').hidden = false;

        mostrarEstado('A carregar listas...');

        await carregarListas();

        mostrarEstado('');

        btnNova.disabled = false;

    } catch (erro) {
        estado.hidden = false;
        estado.textContent = erro.message;

        mostrarEstado('');
    }
}

async function carregarListas(idPreferido = idSelecionado) {
    listas = await consultar('/api/listas');

    const selecionada = listas.find(
        lista => Number(lista.id_lista) === idPreferido
    ) || listas[0];

    if (!selecionada) {
        idSelecionado = null;
        listaAtual = null;
        versaoLista++;

        detalhesLista.hidden = true;
        listaVazia.hidden = false;

        apresentarListas();

        return;
    }

    await abrirLista(Number(selecionada.id_lista));
}

function apresentarListas() {
    containerListas.replaceChildren();

    if (!listas.length) {
        const mensagem = document.createElement('p');

        mensagem.className = 'sem-listas';
        mensagem.textContent = 'Nenhuma lista criada.';

        containerListas.appendChild(mensagem);

        return;
    }

    listas.forEach(lista => {
        const botao = document.createElement('button');

        const id = Number(lista.id_lista);
        const ativo = id === idSelecionado;

        botao.type = 'button';
        botao.className = 'item-lista';
        botao.textContent = lista.nome;
        botao.disabled = ocupado;

        botao.classList.toggle('ativo', ativo);

        botao.setAttribute(
            'aria-pressed',
            String(ativo)
        );

        botao.addEventListener('click', () => {
            if (ocupado) return;

            fecharFormulario();
            mostrarEstado('');

            abrirLista(id);
        });

        containerListas.appendChild(botao);
    });
}


async function abrirLista(id) {
    const versao = ++versaoLista;

    idSelecionado = id;
    listaAtual = null;

    apresentarListas();

    listaVazia.hidden = true;
    detalhesLista.hidden = false;

    document.getElementById('acoes-lista').hidden = true;

    const lista = listas.find(
        item => Number(item.id_lista) === id
    );

    document.getElementById('titulo-lista').textContent =
        lista?.nome || '';

    document.getElementById('total-livros-lista').textContent = '';

    mostrarMensagem(
        containerLivros,
        'A carregar livros...'
    );

    try {
        const dados = await consultar(`/api/listas/${id}`);

        if (versao !== versaoLista) return;

        listaAtual = dados;

        apresentarDetalhes();

    } catch (erro) {
        if (versao !== versaoLista) return;

        mostrarMensagem(
            containerLivros,
            'Não foi possível carregar esta lista.'
        );
    }
}

function apresentarDetalhes() {
    if (!listaAtual) return;

    document.getElementById('titulo-lista').textContent =
        listaAtual.nome;

    const livros = listaAtual.livros || [];

    document.getElementById('total-livros-lista').textContent =
        livros.length === 1
            ? '1 livro'
            : `${livros.length} livros`;

    document.getElementById('acoes-lista').hidden = false;

    containerLivros.replaceChildren();

    if (!livros.length) {
        mostrarMensagem(
            containerLivros,
            'Ainda não existem livros nesta lista.'
        );

        return;
    }

    livros.forEach(livro => {
        const cartao = criarCartaoLivro(livro);

        const link = document.createElement('a');

        link.className = 'acao-livro';
        link.href = `livro.html?id=${livro.id_livro}`;
        link.textContent = 'Ver livro';

        const botao = document.createElement('button');

        botao.type = 'button';
        botao.className = 'btn-remover-livro';
        botao.textContent = 'Remover da lista';
        botao.disabled = ocupado;

        botao.addEventListener('click', () => {
            removerLivro(livro);
        });

        cartao.append(link, botao);

        containerLivros.appendChild(cartao);
    });
}

function abrirFormulario(lista = null) {
    if (ocupado) return;

    idEdicao = lista ? Number(lista.id_lista) : null;

    document.getElementById('titulo-form-lista').textContent =
        lista ? 'Editar lista' : 'Criar lista';

    btnGuardar.textContent =
        lista ? 'Guardar alterações' : 'Criar lista';

    nomeLista.value = lista?.nome || '';

    formLista.hidden = false;

    mostrarEstado('');

    nomeLista.focus();
}

function fecharFormulario() {
    formLista.reset();
    formLista.hidden = true;
    idEdicao = null;
}

async function pedidoLista(url, method, dados) {
    const opcoes = { method };

    if (dados !== undefined) {
        opcoes.headers = {
            'Content-Type': 'application/json'
        };

        opcoes.body = JSON.stringify(dados);
    }

    const resposta = await pedidoAPI(url, opcoes);

    const resultado = resposta.status === 204
        ? {}
        : await resposta.json().catch(() => ({}));

    if (!resposta.ok) {
        throw new Error(
            resultado.mensagem ||
            'Não foi possível realizar a operação.'
        );
    }

    return resultado;
}

async function guardarLista(event) {
    event.preventDefault();

    if (ocupado) return;

    const nome = nomeLista.value.trim();

    if (!nome || new TextEncoder().encode(nome).length > 120) {
        mostrarEstado('Nome inválido ou demasiado comprido.', true);
        return;
    }

    const id = idEdicao;

    await executarAlteracao(async () => {
        let idLista;

        if (id !== null) {
            await pedidoLista(
                `/api/listas/${id}`,
                'PATCH',
                { nome }
            );

            idLista = id;

        } else {
            const resultado = await pedidoLista(
                '/api/listas',
                'POST',
                { nome }
            );

            idLista = Number(resultado.id_lista);
        }

        fecharFormulario();

        return {
            id: idLista,
            mensagem: id !== null
                ? 'Lista atualizada com sucesso!'
                : 'Lista criada com sucesso!'
        };
    });
}

async function eliminarLista() {
    if (!listaAtual || ocupado) return;

    const lista = listaAtual;

    const confirmar = window.confirm(
        `Queres eliminar a lista "${lista.nome}"?`
    );

    if (!confirmar) return;

    await executarAlteracao(async () => {
        await pedidoLista(
            `/api/listas/${lista.id_lista}`,
            'DELETE'
        );

        fecharFormulario();

        return {
            id: null,
            mensagem: 'Lista eliminada com sucesso.'
        };
    });
}

async function removerLivro(livro) {
    if (!listaAtual || ocupado) return;

    const idLista = Number(listaAtual.id_lista);

    const confirmar = window.confirm(
        `Queres remover "${livro.titulo}" desta lista?`
    );

    if (!confirmar) return;

    await executarAlteracao(async () => {
        await pedidoLista(
            `/api/listas/${idLista}/livros/${livro.id_livro}`,
            'DELETE'
        );

        fecharFormulario();

        return {
            id: idLista,
            mensagem: 'Livro removido da lista.'
        };
    });
}

async function executarAlteracao(acao) {
    if (ocupado) return;

    bloquearControlos(true);

    mostrarEstado('A guardar alterações...');

    try {
        const resultado = await acao();

        try {
            await carregarListas(resultado.id);

            mostrarEstado(resultado.mensagem);

        } catch {
            mostrarEstado(
                'Alteração guardada. Atualiza a página para consultar as listas.'
            );

            versaoLista++;
            listaAtual = null;
            detalhesLista.hidden = true;

            containerListas.replaceChildren();
        }

    } catch (erro) {
        mostrarEstado(erro.message, true);

    } finally {
        bloquearControlos(false);
    }
}

function bloquearControlos(bloqueado) {
    ocupado = bloqueado;

    [
        btnNova,
        btnEditar,
        btnEliminar,
        btnGuardar,
        btnCancelar,
        nomeLista
    ].forEach(elemento => {
        elemento.disabled = bloqueado;
    });

    document.querySelectorAll(
        '.item-lista, .btn-remover-livro'
    ).forEach(botao => {
        botao.disabled = bloqueado;
    });
}

function mostrarEstado(mensagem, erro = false) {
    estadoListas.textContent = mensagem;
    estadoListas.classList.toggle('erro', erro);
}

btnNova.addEventListener('click', () => {
    abrirFormulario();
});

btnEditar.addEventListener('click', () => {
    if (listaAtual) {
        abrirFormulario(listaAtual);
    }
});

btnCancelar.addEventListener('click', () => {
    fecharFormulario();
    mostrarEstado('');
});

btnEliminar.addEventListener('click', eliminarLista);

formLista.addEventListener('submit', guardarLista);

window.addEventListener('pageshow', event => {
    if (event.persisted) {
        window.location.reload();
    }
});

carregarPagina();