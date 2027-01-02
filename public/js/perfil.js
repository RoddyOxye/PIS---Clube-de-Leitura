const formPerfil = document.getElementById('form-perfil');
const nomeInput = document.getElementById('nome');
const emailInput = document.getElementById('email');
const btnGuardar = document.getElementById('btn-guardar');
const btnCancelar = document.getElementById('btn-cancelar');
const estadoPerfil = document.getElementById('estado-perfil');

let utilizadorAtual = null;
let ocupado = false;

async function carregarPagina() {
    const estado = document.getElementById('estado');

    try {
        utilizadorAtual = await verificarSessao();

        carregarHeader(utilizadorAtual);

        apresentarPerfil();

        estado.hidden = true;

        document.getElementById('conteudo').hidden = false;

        await carregarEstatisticas();

    } catch (erro) {
        estado.textContent = erro.message;
    }
}

function apresentarPerfil() {
    document.getElementById('nome-perfil').textContent =
        utilizadorAtual.nome;

    document.getElementById('email-perfil').textContent =
        utilizadorAtual.email;

    document.getElementById('tipo-perfil').textContent =
        utilizadorAtual.perfil === 'administrador'
            ? 'Administrador'
            : 'Leitor';

    document.getElementById('avatar-perfil').textContent =
        obterIniciais(utilizadorAtual.nome);

    nomeInput.value = utilizadorAtual.nome;
    emailInput.value = utilizadorAtual.email;

    atualizarBotoes();
}

function obterIniciais(nome) {
    const partes = nome.trim().split(/\s+/);

    if (partes.length === 1) {
        return partes[0].charAt(0).toUpperCase();
    }

    return (
        partes[0].charAt(0) +
        partes[partes.length - 1].charAt(0)
    ).toUpperCase();
}

async function carregarEstatisticas() {
    const estado = document.getElementById(
        'estado-estatisticas'
    );

    estado.textContent = 'A carregar estatísticas...';
    estado.classList.remove('erro');

    const [biblioteca, listas] = await Promise.allSettled([
        consultar('/api/biblioteca'),
        consultar('/api/listas')
    ]);

    if (biblioteca.status === 'fulfilled') {
        const livros = biblioteca.value;

        document.getElementById('total-quero-ler').textContent =
            livros.filter(livro =>
                livro.estado === 'quero_ler'
            ).length;

        document.getElementById('total-a-ler').textContent =
            livros.filter(livro =>
                livro.estado === 'a_ler'
            ).length;

        document.getElementById('total-lidos').textContent =
            livros.filter(livro =>
                livro.estado === 'lido'
            ).length;
    }

    if (listas.status === 'fulfilled') {
        document.getElementById('total-listas').textContent =
            listas.value.length;
    }

    if (
        biblioteca.status === 'rejected' ||
        listas.status === 'rejected'
    ) {
        estado.textContent =
            'Não foi possível carregar todas as estatísticas.';

        estado.classList.add('erro');

    } else {
        estado.textContent = '';
    }
}

function atualizarBotoes() {
    const alterado =
        nomeInput.value.trim() !== utilizadorAtual.nome;

    btnGuardar.disabled =
        ocupado ||
        !alterado ||
        !nomeInput.value.trim();

    btnCancelar.disabled =
        ocupado || !alterado;
}

async function guardarPerfil(event) {
    event.preventDefault();

    if (ocupado || btnGuardar.disabled) return;

    const nome = nomeInput.value.trim();

    if (!nome || nome.length > 120) {
        mostrarEstado('Indica um nome válido.', true);
        return;
    }

    ocupado = true;
    nomeInput.disabled = true;

    atualizarBotoes();

    mostrarEstado('A guardar alterações...');

    try {
        const resposta = await pedidoAPI(
            '/api/utilizadores/perfil',
            {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ nome })
            }
        );

        const dados = await resposta.json();

        if (!resposta.ok) {
            throw new Error(
                dados.mensagem ||
                'Erro ao atualizar perfil.'
            );
        }

        utilizadorAtual = dados;

        apresentarPerfil();

        carregarHeader(utilizadorAtual);

        mostrarEstado(
            'Perfil atualizado com sucesso!'
        );

    } catch (erro) {
        mostrarEstado(erro.message, true);

    } finally {
        ocupado = false;
        nomeInput.disabled = false;

        atualizarBotoes();
    }
}

function cancelarAlteracoes() {
    nomeInput.value = utilizadorAtual.nome;

    mostrarEstado('');

    atualizarBotoes();
}

function mostrarEstado(mensagem, erro = false) {
    estadoPerfil.textContent = mensagem;

    estadoPerfil.classList.toggle('erro', erro);
}

nomeInput.addEventListener('input', () => {
    if (!utilizadorAtual) return;

    mostrarEstado('');

    atualizarBotoes();
});

formPerfil.addEventListener(
    'submit',
    guardarPerfil
);

btnCancelar.addEventListener(
    'click',
    cancelarAlteracoes
);

window.addEventListener('pageshow', event => {
    if (event.persisted) {
        window.location.reload();
    }
});

carregarPagina();