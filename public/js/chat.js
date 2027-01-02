const seccaoChat = document.getElementById('chat-clube');
const containerChat = document.getElementById('mensagens-chat');

const formChat = document.getElementById('form-chat');
const textoChat = document.getElementById('texto-chat');

const btnEnviarChat = document.getElementById('btn-enviar-chat');
const btnReligarChat = document.getElementById('btn-religar-chat');

const estadoLigacaoChat = document.getElementById('estado-ligacao-chat');
const estadoEnvioChat = document.getElementById('estado-envio-chat');

let socketChat = null;

let idClubeChat = null;
let idUtilizadorChat = null;

let historicoCarregado = false;
let aEnviarChat = false;
let versaoHistorico = 0;

const mensagensChat = new Map();
const mensagensPendentes = new Map();


/* Disponibilizar chat aos membros */

function atualizarChatClube(idClube, idUtilizador, membro) {
    if (!membro) {
        desligarChat();

        seccaoChat.hidden = true;

        return;
    }

    seccaoChat.hidden = false;

    if (
        socketChat &&
        idClubeChat === Number(idClube) &&
        idUtilizadorChat === Number(idUtilizador)
    ) {
        return;
    }

    desligarChat();

    idClubeChat = Number(idClube);
    idUtilizadorChat = Number(idUtilizador);

    ligarChat();
}


/* Estabelecer ligação */

function ligarChat() {
    mostrarLigacaoChat('A estabelecer ligação...');

    mostrarChatVazio('A carregar mensagens...');

    if (typeof io !== 'function') {
        mostrarLigacaoChat(
            'Não foi possível carregar o Socket.IO.',
            'erro'
        );

        return;
    }

    const socket = io({
        auth: {
            token: obterToken()
        },
        autoConnect: false
    });

    socketChat = socket;

    socket.on('connect', () => {
        carregarHistoricoChat(socket);
    });

    socket.on('novaMensagem', mensagem => {
        receberMensagem(socket, mensagem);
    });

    socket.on('disconnect', motivo => {
        if (socketChat !== socket) return;

        historicoCarregado = false;
        versaoHistorico++;

        atualizarControlosChat();

        mostrarLigacaoChat(
            socket.active
                ? 'A restabelecer ligação...'
                : 'Ligação interrompida.',
            'erro',
            true
        );

        if (motivo === 'io server disconnect') {
            verificarSessao().catch(() => {});
        }
    });

    socket.on('connect_error', erro => {
        if (socketChat !== socket) return;

        historicoCarregado = false;

        atualizarControlosChat();

        mostrarLigacaoChat(
            erro.message || 'Erro de ligação.',
            'erro',
            true
        );

        if (erro.message === 'Token inválido ou expirado.') {
            verificarSessao().catch(() => {});
        }
    });

    socket.connect();

    atualizarControlosChat();
}


/* Desligar chat */

function desligarChat() {
    versaoHistorico++;

    const socket = socketChat;

    socketChat = null;

    if (socket) {
        socket.removeAllListeners();
        socket.disconnect();
    }

    historicoCarregado = false;
    aEnviarChat = false;

    mensagensChat.clear();
    mensagensPendentes.clear();

    containerChat.replaceChildren();

    textoChat.value = '';

    mostrarEstadoEnvioChat('');

    atualizarControlosChat();
}


/* Voltar a ligar */

function religarChat() {
    if (!socketChat) return;

    mostrarLigacaoChat('A restabelecer ligação...');

    if (socketChat.connected) {
        carregarHistoricoChat(socketChat);

    } else {
        socketChat.auth = {
            token: obterToken()
        };

        socketChat.connect();
    }
}


/* Carregar histórico */

function carregarHistoricoChat(socket) {
    const versao = ++versaoHistorico;

    historicoCarregado = false;

    mensagensPendentes.clear();

    atualizarControlosChat();

    mostrarLigacaoChat('A carregar histórico...');

    socket.timeout(10000).emit(
        'historico',
        idClubeChat,
        (erro, resposta) => {

            if (
                socketChat !== socket ||
                versao !== versaoHistorico ||
                !socket.connected
            ) {
                return;
            }

            if (erro || !Array.isArray(resposta)) {
                const mensagem = resposta?.erro ||
                    'Não foi possível carregar o histórico.';

                if (mensagem === 'Não pertences a este clube.') {
                    bloquearChat(mensagem);
                    return;
                }

                mostrarLigacaoChat(
                    mensagem,
                    'erro',
                    true
                );

                return;
            }

            mensagensChat.clear();

            resposta.forEach(mensagem => {
                guardarMensagem(mensagensChat, mensagem);
            });

            mensagensPendentes.forEach(mensagem => {
                guardarMensagem(mensagensChat, mensagem);
            });

            mensagensPendentes.clear();

            historicoCarregado = true;

            apresentarMensagensChat(true);

            mostrarLigacaoChat('Ligado', 'ligado');

            atualizarControlosChat();
        }
    );
}


/* Guardar mensagem sem duplicados */

function guardarMensagem(destino, mensagem) {
    if (
        Number(mensagem?.id_clube) !== idClubeChat
    ) {
        return false;
    }

    const id = Number(mensagem.id_mensagem);

    if (!Number.isSafeInteger(id) || id < 1) {
        return false;
    }

    destino.set(id, mensagem);

    return true;
}


/* Receber mensagem em tempo real */

function receberMensagem(socket, mensagem) {
    if (socketChat !== socket) return;

    if (!historicoCarregado) {
        guardarMensagem(
            mensagensPendentes,
            mensagem
        );

        return;
    }

    if (!guardarMensagem(mensagensChat, mensagem)) {
        return;
    }

    const propria =
        Number(mensagem.id_utilizador) === idUtilizadorChat;

    apresentarMensagensChat(propria);
}


/* Apresentar mensagens */

function apresentarMensagensChat(forcarScroll = false) {
    const pertoDoFim =
        containerChat.scrollHeight -
        containerChat.scrollTop -
        containerChat.clientHeight < 70;

    const posicaoAnterior = containerChat.scrollTop;

    const mensagens = [...mensagensChat.values()]
        .sort((a, b) =>
            Number(a.id_mensagem) - Number(b.id_mensagem)
        );

    // Mantemos as últimas 100 mensagens.
    const antigas = mensagens.slice(
        0,
        Math.max(0, mensagens.length - 100)
    );

    antigas.forEach(mensagem => {
        mensagensChat.delete(
            Number(mensagem.id_mensagem)
        );
    });

    const recentes = mensagens.slice(-100);

    if (recentes.length === 0) {
        mostrarChatVazio(
            'Ainda não existem mensagens. Inicia uma conversa!'
        );

        return;
    }

    const fragmento = document.createDocumentFragment();

    recentes.forEach(mensagem => {
        fragmento.appendChild(
            criarMensagemChat(mensagem)
        );
    });

    containerChat.replaceChildren(fragmento);

    if (forcarScroll || pertoDoFim) {
        requestAnimationFrame(() => {
            containerChat.scrollTop =
                containerChat.scrollHeight;
        });

    } else {
        containerChat.scrollTop = posicaoAnterior;
    }
}


/* Criar mensagem */

function criarMensagemChat(mensagem) {
    const propria =
        Number(mensagem.id_utilizador) === idUtilizadorChat;

    const elemento = document.createElement('div');

    elemento.className = 'mensagem-chat';

    elemento.classList.toggle('propria', propria);

    if (!propria) {
        const avatar = document.createElement('div');

        avatar.className = 'avatar-chat';

        avatar.textContent =
            (mensagem.nome || '?').charAt(0).toUpperCase();

        avatar.setAttribute('aria-hidden', 'true');

        elemento.appendChild(avatar);
    }

    const conteudo = document.createElement('div');

    conteudo.className = 'conteudo-mensagem';

    const nome = document.createElement('span');

    nome.className = 'nome-mensagem';

    nome.textContent = propria
        ? 'Tu'
        : mensagem.nome;

    const texto = document.createElement('p');

    texto.className = 'texto-mensagem';

    texto.textContent = mensagem.texto;

    const hora = document.createElement('span');

    hora.className = 'hora-mensagem';

    const data = new Date(mensagem.data_hora);

    hora.textContent = Number.isNaN(data.getTime())
        ? ''
        : data.toLocaleString('pt-PT', {
            day: '2-digit',
            month: '2-digit',
            hour: '2-digit',
            minute: '2-digit'
        });

    conteudo.append(nome, texto, hora);

    elemento.appendChild(conteudo);

    return elemento;
}


/* Enviar mensagem */

function enviarMensagemChat(event) {
    event.preventDefault();

    if (
        !socketChat?.connected ||
        !historicoCarregado ||
        aEnviarChat
    ) {
        return;
    }

    const valorOriginal = textoChat.value;

    const texto = valorOriginal.trim();

    if (!texto || texto.length > 2000) {
        return;
    }

    const socket = socketChat;

    aEnviarChat = true;

    atualizarControlosChat();

    mostrarEstadoEnvioChat('A enviar...');

    socket.timeout(10000).emit(
        'enviarMensagem',
        {
            id_clube: idClubeChat,
            texto
        },
        (erro, resposta) => {

            if (socketChat !== socket) return;

            aEnviarChat = false;

            if (erro) {
                mostrarEstadoEnvioChat(
                    'Não foi possível confirmar o envio. ' +
                    'Verifica o chat antes de tentares novamente.',
                    true
                );

            } else if (resposta?.erro) {
                if (resposta.erro === 'Não pertences a este clube.') {
                    bloquearChat(resposta.erro);
                    return;
                }

                mostrarEstadoEnvioChat(
                    resposta.erro,
                    true
                );

            } else if (resposta?.mensagem) {
                if (textoChat.value === valorOriginal) {
                    textoChat.value = '';
                }

                mostrarEstadoEnvioChat('');

            } else {
                mostrarEstadoEnvioChat(
                    'Não foi possível confirmar o envio.',
                    true
                );
            }

            atualizarControlosChat();

            if (!textoChat.disabled) {
                textoChat.focus();
            }
        }
    );
}


/* Bloquear chat quando o utilizador perde o acesso */

function bloquearChat(mensagem) {
    desligarChat();

    mostrarChatVazio(
        'Já não tens acesso ao chat deste clube.'
    );

    mostrarLigacaoChat(mensagem, 'erro');
}


/* Atualizar controlos */

function atualizarControlosChat() {
    const disponivel = Boolean(
        socketChat?.connected &&
        historicoCarregado
    );

    textoChat.disabled = !disponivel;

    btnEnviarChat.disabled =
        !disponivel ||
        aEnviarChat ||
        !textoChat.value.trim();
}


/* Mensagens de estado */

function mostrarLigacaoChat(
    mensagem,
    estado = '',
    permitirReligar = false
) {
    estadoLigacaoChat.textContent = mensagem;

    estadoLigacaoChat.classList.toggle(
        'ligado',
        estado === 'ligado'
    );

    estadoLigacaoChat.classList.toggle(
        'erro',
        estado === 'erro'
    );

    btnReligarChat.hidden = !permitirReligar;
}

function mostrarEstadoEnvioChat(mensagem, erro = false) {
    estadoEnvioChat.textContent = mensagem;

    estadoEnvioChat.classList.toggle('erro', erro);
}

function mostrarChatVazio(mensagem) {
    const texto = document.createElement('p');

    texto.className = 'chat-vazio';

    texto.textContent = mensagem;

    containerChat.replaceChildren(texto);
}


/* Eventos */

formChat.addEventListener(
    'submit',
    enviarMensagemChat
);

btnReligarChat.addEventListener(
    'click',
    religarChat
);

textoChat.addEventListener(
    'input',
    atualizarControlosChat
);

textoChat.addEventListener('keydown', event => {
    if (
        event.key === 'Enter' &&
        !event.shiftKey &&
        !event.isComposing
    ) {
        event.preventDefault();

        if (!btnEnviarChat.disabled) {
            formChat.requestSubmit();
        }
    }
});

window.addEventListener(
    'pagehide',
    desligarChat
);