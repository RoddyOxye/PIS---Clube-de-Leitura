const modalPerfil = document.getElementById('modal-perfil');
const formPerfil = document.getElementById('form-perfil');
const camposPerfil = document.getElementById('campos-perfil');
const nomeInput = document.getElementById('nome');
const emailInput = document.getElementById('email');
const btnEditar = document.getElementById('btn-editar-perfil');
const btnGuardar = document.getElementById('btn-guardar');
const btnCancelar = document.getElementById('btn-cancelar');
const btnFechar = document.getElementById('btn-fechar');
const btnAlterarPassword = document.getElementById('btn-alterar-password');
const camposPassword = document.getElementById('campos-password');
const passwordAtual = document.getElementById('password-atual');
const novaPassword = document.getElementById('nova-password');
const confirmarPassword = document.getElementById('confirmar-password');
const containerClubes = document.getElementById('clubes-perfil');
const btnMaisClubes = document.getElementById('btn-mais-clubes');
const estadoPerfil = document.getElementById('estado-perfil');
const estadoModal = document.getElementById('estado-modal');

let utilizadorAtual = null;
let clubes = [];
let clubesVisiveis = 3;
let ocupado = false;

async function carregarPagina() {
    const estado = document.getElementById('estado');

    try {
        utilizadorAtual = await verificarSessao();

        carregarHeader(utilizadorAtual);

        apresentarPerfil();

        estado.hidden = true;

        document.getElementById('conteudo').hidden = false;

        await Promise.all([
            carregarEstatisticas(),
            carregarClubes()
        ]);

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
    const estado = document.getElementById('estado-estatisticas');

    estado.textContent = 'A carregar estatísticas...';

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

    const erro =
        biblioteca.status === 'rejected' ||
        listas.status === 'rejected';

    estado.textContent = erro
        ? 'Não foi possível carregar todas as estatísticas.'
        : '';

    estado.classList.toggle('erro', erro);
}

async function carregarClubes() {
    try {
        clubes = await consultar('/api/utilizadores/perfil/clubes');

        document.getElementById('total-clubes').textContent =
            clubes.length === 1
                ? '1 clube'
                : `${clubes.length} clubes`;

        apresentarClubes();

    } catch (erro) {
        mostrarTextoClubes(
            'Não foi possível carregar os teus clubes.'
        );
    }
}

function apresentarClubes() {
    containerClubes.replaceChildren();

    if (clubes.length === 0) {
        mostrarTextoClubes(
            'Ainda não pertences a nenhum clube de leitura.'
        );

        return;
    }

    clubes.slice(0, clubesVisiveis).forEach(clube => {
        containerClubes.appendChild(
            criarItemClube(clube)
        );
    });

    btnMaisClubes.hidden =
        clubes.length <= 3;

    btnMaisClubes.textContent =
        clubesVisiveis < clubes.length
            ? 'Mostrar mais'
            : 'Mostrar menos';
}

function criarItemClube(clube) {
    const link = document.createElement('a');

    link.className = 'item-clube-perfil';
    link.href = `clube.html?id=${clube.id_clube}`;

    const icone = document.createElement('div');
    icone.className = 'icone-clube';

    icone.innerHTML = `
        <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 7c-3-3-6-3-10-2v14c4-1 7-1 10 2 3-3 6-3 10-2V5c-4-1-7-1-10 2z"/>
            <path d="M12 7v14"/>
        </svg>
    `;

    const informacao = document.createElement('div');
    informacao.className = 'info-clube-perfil';

    const nome = document.createElement('strong');
    nome.textContent = clube.nome;

    const detalhes = document.createElement('p');

    const criador =
        Number(clube.id_criador) ===
        Number(utilizadorAtual.id_utilizador);

    const total = Number(clube.total_membros);

    detalhes.textContent =
        `${total} ${total === 1 ? 'membro' : 'membros'}` +
        ` · ${criador ? 'Criador' : 'Membro'}`;

    informacao.append(nome, detalhes);

    const seta = document.createElementNS(
        'http://www.w3.org/2000/svg',
        'svg'
    );

    seta.setAttribute('viewBox', '0 0 24 24');
    seta.setAttribute('class', 'seta-clube');
    seta.setAttribute('aria-hidden', 'true');

    const caminho = document.createElementNS(
        'http://www.w3.org/2000/svg',
        'path'
    );

    caminho.setAttribute('d', 'm9 6 6 6-6 6');

    seta.appendChild(caminho);

    link.append(icone, informacao, seta);

    return link;
}

function mostrarTextoClubes(texto) {
    const mensagem = document.createElement('p');

    mensagem.className = 'texto-secundario';
    mensagem.textContent = texto;

    containerClubes.replaceChildren(mensagem);

    btnMaisClubes.hidden = true;
}

function mostrarMaisClubes() {
    clubesVisiveis = clubesVisiveis < clubes.length
        ? clubesVisiveis + 3
        : 3;

    apresentarClubes();
}

function abrirModal() {
    nomeInput.value = utilizadorAtual.nome;
    emailInput.value = utilizadorAtual.email;

    document.getElementById('seccao-password').hidden =
        !utilizadorAtual.tem_password;

    document.getElementById('aviso-google').hidden =
        utilizadorAtual.tem_password;

    alterarCamposPassword(false);

    mostrarEstado(estadoModal, '');
    mostrarEstado(estadoPerfil, '');

    atualizarBotoes();

    modalPerfil.showModal();

    nomeInput.focus();
}

function fecharModal() {
    if (ocupado) return;

    modalPerfil.close();
}

function alterarCamposPassword(mostrar) {
    camposPassword.hidden = !mostrar;
    camposPassword.disabled = !mostrar;

    btnAlterarPassword.setAttribute(
        'aria-expanded',
        String(mostrar)
    );

    if (!mostrar) {
        limparPasswords();
    }

    atualizarBotoes();
}

function limparPasswords() {
    [passwordAtual, novaPassword, confirmarPassword]
        .forEach(campo => {
            campo.value = '';
            campo.type = 'password';
        });

    document.querySelectorAll('.ver-password')
        .forEach(botao => {
            botao.textContent = 'Mostrar';
            botao.setAttribute('aria-pressed', 'false');
        });
}

function alternarVisibilidade(botao) {
    const campo = document.getElementById(
        botao.dataset.campo
    );

    const mostrar = campo.type === 'password';

    campo.type = mostrar
        ? 'text'
        : 'password';

    botao.textContent = mostrar
        ? 'Ocultar'
        : 'Mostrar';

    botao.setAttribute(
        'aria-pressed',
        String(mostrar)
    );
}

function atualizarBotoes() {
    if (!utilizadorAtual) return;

    const nomeAlterado =
        nomeInput.value.trim() !== utilizadorAtual.nome;

    const alterarPassword = !camposPassword.hidden;

    btnGuardar.disabled =
        ocupado ||
        !nomeInput.value.trim() ||
        (!nomeAlterado && !alterarPassword);
}

async function guardarPerfil(event) {
    event.preventDefault();

    if (ocupado || btnGuardar.disabled) return;

    const nome = nomeInput.value.trim();

    const dados = { nome };

    const alterarPassword = !camposPassword.hidden;

    if (alterarPassword) {
        if (novaPassword.value !== confirmarPassword.value) {
            mostrarEstado(
                estadoModal,
                'As palavras-passe não coincidem.',
                true
            );

            return;
        }

        const tamanho = new TextEncoder()
            .encode(novaPassword.value).length;

        const tamanhoAtual = new TextEncoder()
            .encode(passwordAtual.value).length;

        if (
            novaPassword.value.length < 15 ||
            tamanho > 72 ||
            tamanhoAtual > 72
        ) {
            mostrarEstado(
                estadoModal,
                'A palavra-passe deve ter pelo menos 15 caracteres e não ultrapassar 72 bytes.',
                true
            );

            return;
        }

        if (passwordAtual.value === novaPassword.value) {
            mostrarEstado(
                estadoModal,
                'A nova palavra-passe deve ser diferente da atual.',
                true
            );

            return;
        }

        dados.password_atual = passwordAtual.value;
        dados.nova_password = novaPassword.value;
    }

    ocupado = true;
    camposPerfil.disabled = true;
    btnFechar.disabled = true;

    atualizarBotoes();

    mostrarEstado(estadoModal, 'A guardar alterações...');

    try {
        const resposta = await pedidoAPI(
            '/api/utilizadores/perfil',
            {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(dados)
            }
        );

        const resultado = await resposta.json();

        if (!resposta.ok) {
            throw new Error(
                resultado.mensagem ||
                'Erro ao atualizar perfil.'
            );
        }

        utilizadorAtual = resultado;

        apresentarPerfil();

        carregarHeader(utilizadorAtual);

        modalPerfil.close();

        mostrarEstado(
            estadoPerfil,
            alterarPassword
                ? 'Perfil e palavra-passe atualizados com sucesso!'
                : 'Perfil atualizado com sucesso!'
        );

    } catch (erro) {
        mostrarEstado(
            estadoModal,
            erro.message,
            true
        );

    } finally {
        ocupado = false;
        camposPerfil.disabled = false;
        btnFechar.disabled = false;

        atualizarBotoes();
    }
}

function mostrarEstado(elemento, mensagem, erro = false) {
    elemento.textContent = mensagem;
    elemento.classList.toggle('erro', erro);
}

btnEditar.addEventListener('click', abrirModal);

btnFechar.addEventListener('click', fecharModal);

btnCancelar.addEventListener('click', fecharModal);

btnMaisClubes.addEventListener(
    'click',
    mostrarMaisClubes
);

btnAlterarPassword.addEventListener('click', () => {
    alterarCamposPassword(camposPassword.hidden);

    mostrarEstado(estadoModal, '');
});

document.querySelectorAll('.ver-password')
    .forEach(botao => {
        botao.setAttribute('aria-pressed', 'false');

        botao.addEventListener('click', () => {
            alternarVisibilidade(botao);
        });
    });

formPerfil.addEventListener('input', () => {
    mostrarEstado(estadoModal, '');
    atualizarBotoes();
});

formPerfil.addEventListener('submit', guardarPerfil);

modalPerfil.addEventListener('cancel', event => {
    if (ocupado) {
        event.preventDefault();
    }
});

modalPerfil.addEventListener('close', () => {
    alterarCamposPassword(false);
    mostrarEstado(estadoModal, '');
});

window.addEventListener('pageshow', event => {
    if (event.persisted) {
        window.location.reload();
    }
});

carregarPagina();