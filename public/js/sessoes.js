const containerSessoes = document.getElementById('lista-sessoes');

const filtroClube = document.getElementById('filtro-clube');
const filtroSessoes = document.getElementById('filtro-sessoes');

const formSessao = document.getElementById('form-sessao');
const camposSessao = document.getElementById('campos-sessao');

const clubeSessao = document.getElementById('clube-sessao');
const nomeSessao = document.getElementById('nome-sessao');
const dataSessao = document.getElementById('data-sessao');
const livroSessao = document.getElementById('livro-sessao');

const pesquisaLivro = document.getElementById('pesquisa-livro');
const estadoPesquisa = document.getElementById('estado-pesquisa');
const estadoSessoes = document.getElementById('estado-sessoes');

const btnNova = document.getElementById('btn-nova-sessao');
const btnCancelar = document.getElementById('btn-cancelar');
const btnGuardar = document.getElementById('btn-guardar');
const btnPesquisar = document.getElementById('btn-pesquisar-livro');

let utilizadorAtual = null;
let clubes = [];
let sessoes = [];
let livros = null;
let idEdicao = null;
let ocupado = false;
let versaoPesquisa = 0;

async function carregarPagina() {
    const estado = document.getElementById('estado');

    try {
        utilizadorAtual = await verificarSessao();

        carregarHeader(utilizadorAtual);

        clubes = await consultar('/api/clubes');

        const parametros = new URLSearchParams(
            window.location.search
        );

        const idClube = Number(parametros.get('id_clube')) || null;

        await carregarSessoes(idClube);

        btnNova.hidden = !clubes.some(souCriador);

        estado.hidden = true;

        document.getElementById('conteudo').hidden = false;

    } catch (erro) {
        estado.textContent = erro.message;
    }
}

function souCriador(clube) {
    return Number(clube.id_criador) ===
        Number(utilizadorAtual.id_utilizador);
}

function possoGerirSessao(sessao) {
    const clube = clubes.find(item =>
        Number(item.id_clube) === Number(sessao.id_clube)
    );

    return Boolean(clube && souCriador(clube));
}

function estouInscrito(sessao) {
    return sessao.participantes?.some(participante =>
        Number(participante.id_utilizador) ===
        Number(utilizadorAtual.id_utilizador)
    ) || false;
}

function sessaoFutura(sessao) {
    return new Date(sessao.data_hora).getTime() >= Date.now();
}

async function carregarSessoes(
    idPreferido = Number(filtroClube.value) || null
) {
    const dados = await consultar('/api/sessoes');

    sessoes = await Promise.all(
        dados.map(async sessao => {
            let participantes = null;

            try {
                participantes = await consultar(
                    `/api/sessoes/${sessao.id_sessao}/inscricoes`
                );
            } catch {
                participantes = null;
            }

            return {
                ...sessao,
                participantes
            };
        })
    );

    preencherFiltroClubes(idPreferido);

    apresentarSessoes();
}

function preencherFiltroClubes(idPreferido) {
    filtroClube.replaceChildren(
        new Option('Todos os clubes', '')
    );

    clubes.filter(clube =>
        souCriador(clube) ||
        Number(clube.id_clube) === idPreferido ||
        sessoes.some(sessao =>
            Number(sessao.id_clube) === Number(clube.id_clube)
        )
    ).forEach(clube => {
        filtroClube.add(
            new Option(
                clube.nome,
                clube.id_clube
            )
        );
    });

    filtroClube.value = idPreferido
        ? String(idPreferido)
        : '';

    if (filtroClube.selectedIndex === -1) {
        filtroClube.value = '';
    }
}

function apresentarSessoes() {
    containerSessoes.replaceChildren();

    const idClube = Number(filtroClube.value);
    const filtro = filtroSessoes.value;

    const resultados = sessoes.filter(sessao => {
        if (idClube &&
            Number(sessao.id_clube) !== idClube) {
            return false;
        }

        if (filtro === 'proximas') {
            return sessaoFutura(sessao);
        }

        if (filtro === 'passadas') {
            return !sessaoFutura(sessao);
        }

        if (filtro === 'inscritas') {
            return estouInscrito(sessao);
        }

        return true;
    });

    resultados.sort((a, b) => {
        const diferenca =
            new Date(a.data_hora) - new Date(b.data_hora);

        return filtro === 'passadas'
            ? -diferenca
            : diferenca;
    });

    if (resultados.length === 0) {
        mostrarMensagem(
            containerSessoes,
            filtro === 'inscritas'
                ? 'Ainda não tens inscrições disponíveis para apresentar.'
                : 'Não existem sessões para apresentar.'
        );

        return;
    }

    resultados.forEach(sessao => {
        containerSessoes.appendChild(
            criarCartaoSessao(sessao)
        );
    });
}

function criarCartaoSessao(sessao) {
    const cartao = document.createElement('article');
    cartao.className = 'cartao-sessao';

    const topo = document.createElement('div');
    topo.className = 'topo-sessao';

    const data = new Date(sessao.data_hora);

    const dataCartao = document.createElement('div');
    dataCartao.className = 'data-cartao-sessao';

    const dia = document.createElement('strong');
    dia.textContent = data.getDate();

    const mes = document.createElement('span');

    mes.textContent = data.toLocaleDateString('pt-PT', {
        month: 'short'
    });

    dataCartao.append(dia, mes);

    const info = document.createElement('div');
    info.className = 'info-sessao';

    const nome = document.createElement('h2');
    nome.textContent = sessao.nome;

    const clube = document.createElement('a');

    clube.href = `clube.html?id=${sessao.id_clube}`;
    clube.textContent = sessao.nome_clube;

    const livro = document.createElement('p');
    livro.textContent = `Livro: ${sessao.titulo}`;

    const horario = document.createElement('p');

    horario.textContent = data.toLocaleString('pt-PT', {
        dateStyle: 'long',
        timeStyle: 'short'
    });

    const total = document.createElement('p');

    total.textContent = sessao.participantes === null
        ? 'Participantes indisponíveis'
        : sessao.participantes.length === 1
            ? '1 participante'
            : `${sessao.participantes.length} participantes`;

    info.append(nome, clube, livro, horario, total);

    topo.append(dataCartao, info);

    if (estouInscrito(sessao)) {
        const etiqueta = document.createElement('span');

        etiqueta.className = 'etiqueta-inscricao';
        etiqueta.textContent = '✓ Inscrito';

        topo.appendChild(etiqueta);
    }

    const rodape = document.createElement('div');
    rodape.className = 'rodape-sessao';

    rodape.append(
        criarParticipantes(sessao),
        criarAcoesSessao(sessao)
    );

    cartao.append(topo, rodape);

    return cartao;
}

function criarParticipantes(sessao) {
    const detalhes = document.createElement('details');
    detalhes.className = 'participantes-sessao';

    const titulo = document.createElement('summary');
    titulo.textContent = 'Ver participantes';

    const lista = document.createElement('ul');
    lista.className = 'lista-participantes';

    if (sessao.participantes === null ||
        sessao.participantes.length === 0) {
        const item = document.createElement('li');

        item.textContent = sessao.participantes === null
            ? 'Não foi possível carregar os participantes.'
            : 'Ainda não existem participantes.';

        lista.appendChild(item);

    } else {
        sessao.participantes.forEach(participante => {
            const item = document.createElement('li');

            item.textContent = participante.nome;

            if (
                Number(participante.id_utilizador) ===
                Number(utilizadorAtual.id_utilizador)
            ) {
                item.textContent += ' (Tu)';
            }

            lista.appendChild(item);
        });
    }

    detalhes.append(titulo, lista);

    return detalhes;
}

function criarBotao(texto, classe, acao) {
    const botao = document.createElement('button');

    botao.type = 'button';
    botao.textContent = texto;
    botao.className = classe;
    botao.disabled = ocupado;

    botao.addEventListener('click', acao);

    return botao;
}

function criarAcoesSessao(sessao) {
    const acoes = document.createElement('div');
    acoes.className = 'acoes-sessao';

    if (sessao.participantes !== null &&
        sessaoFutura(sessao)) {

        if (estouInscrito(sessao)) {
            acoes.appendChild(
                criarBotao(
                    'Cancelar inscrição',
                    'btn-cancelar-inscricao',
                    () => alterarInscricao(sessao)
                )
            );

        } else {
            acoes.appendChild(
                criarBotao(
                    'Inscrever-me',
                    'btn-inscrever',
                    () => alterarInscricao(sessao)
                )
            );
        }
    }

    if (possoGerirSessao(sessao)) {
        acoes.append(
            criarBotao(
                'Editar',
                'btn-editar-sessao',
                () => abrirFormulario(sessao)
            ),

            criarBotao(
                'Eliminar',
                'btn-eliminar-sessao',
                () => eliminarSessao(sessao)
            )
        );
    }

    return acoes;
}

async function abrirFormulario(sessao = null) {
    if (ocupado) return;

    alterarOcupado(true);

    mostrarEstado('A preparar formulário...');

    try {
        if (!livros) {
            livros = await consultar('/api/livros');
        }

        versaoPesquisa++;

        idEdicao = sessao
            ? Number(sessao.id_sessao)
            : null;

        clubeSessao.replaceChildren();

        clubes.filter(souCriador).forEach(clube => {
            clubeSessao.add(
                new Option(clube.nome, clube.id_clube)
            );
        });

        const idClube = sessao?.id_clube ||
            Number(filtroClube.value);

        if (
            clubes.some(clube =>
                Number(clube.id_clube) === Number(idClube) &&
                souCriador(clube)
            )
        ) {
            clubeSessao.value = String(idClube);
        }

        clubeSessao.disabled = Boolean(sessao);

        nomeSessao.value = sessao?.nome || '';

        dataSessao.value = sessao
            ? formatarDataFormulario(sessao.data_hora)
            : '';

        pesquisaLivro.value = '';

        const clube = clubes.find(item =>
            Number(item.id_clube) === Number(clubeSessao.value)
        );

        preencherLivros(
            sessao?.id_livro ||
            clube?.id_livro_atual
        );

        document.getElementById('titulo-form-sessao').textContent =
            sessao ? 'Editar sessão' : 'Criar sessão';

        btnGuardar.textContent = sessao
            ? 'Guardar alterações'
            : 'Criar sessão';

        btnPesquisar.disabled = false;

        formSessao.hidden = false;

        mostrarEstado('');
        mostrarEstadoPesquisa('');

        formSessao.scrollIntoView({
            behavior: 'smooth',
            block: 'center'
        });

    } catch (erro) {
        mostrarEstado(erro.message, true);

    } finally {
        alterarOcupado(false);
    }
}

function fecharFormulario() {
    versaoPesquisa++;

    idEdicao = null;

    formSessao.reset();
    formSessao.hidden = true;

    mostrarEstadoPesquisa('');
}

function formatarDataFormulario(valor) {
    const data = new Date(valor);

    return new Date(
        data.getTime() -
        data.getTimezoneOffset() * 60000
    ).toISOString().slice(0, 16);
}

function preencherLivros(idLivro = null) {
    livroSessao.replaceChildren(
        new Option('Selecionar livro', '')
    );

    livros.forEach(livro => {
        livroSessao.add(
            new Option(
                livro.titulo,
                `id:${livro.id_livro}`
            )
        );
    });

    livroSessao.value = idLivro
        ? `id:${idLivro}`
        : '';

    if (livroSessao.selectedIndex === -1) {
        livroSessao.value = '';
    }
}

async function pesquisarLivroSessao() {
    if (ocupado) return;

    const pesquisa = pesquisaLivro.value.trim();

    if (pesquisa.length < 2) {
        mostrarEstadoPesquisa(
            'Escreve pelo menos dois caracteres.',
            true
        );

        return;
    }

    const versao = ++versaoPesquisa;

    btnPesquisar.disabled = true;

    mostrarEstadoPesquisa('A pesquisar livros...');

    try {
        const resultados = await pesquisarOpenLibrary(pesquisa);

        if (versao !== versaoPesquisa) return;

        livroSessao.querySelector(
            'optgroup[data-openlibrary]'
        )?.remove();

        const grupo = document.createElement('optgroup');

        grupo.label = 'Resultados da Open Library';
        grupo.dataset.openlibrary = 'true';

        const isbns = new Set();

        resultados.forEach(livro => {
            if (
                !/^97[89]\d{10}$/.test(livro.isbn || '') ||
                isbns.has(livro.isbn)
            ) {
                return;
            }

            isbns.add(livro.isbn);

            const existente = livros?.find(item =>
                item.isbn === livro.isbn
            );

            const autores = livro.autores?.join(', ') || '';

            const titulo = autores
                ? `${livro.titulo} — ${autores}`
                : livro.titulo;

            grupo.appendChild(
                new Option(
                    titulo,
                    existente
                        ? `id:${existente.id_livro}`
                        : `isbn:${livro.isbn}`
                )
            );
        });

        if (!grupo.children.length) {
            mostrarEstadoPesquisa('Nenhum livro encontrado.');
            return;
        }

        livroSessao.appendChild(grupo);

        mostrarEstadoPesquisa(
            'Seleciona o livro pretendido no campo abaixo da pesquisa.'
        );

    } catch (erro) {
        if (versao === versaoPesquisa) {
            mostrarEstadoPesquisa(erro.message, true);
        }

    } finally {
        if (versao === versaoPesquisa) {
            btnPesquisar.disabled = false;
        }
    }
}

async function obterIdLivro(valor) {
    const [tipo, identificador] = valor.split(':');

    if (tipo === 'id') {
        return Number(identificador);
    }

    const dados = await enviarPedido(
        '/api/openlibrary/importar',
        'POST',
        { isbn: identificador }
    );

    const id = Number(dados.id_livro);

    if (!Number.isSafeInteger(id) || id < 1) {
        throw new Error('ID do livro inválido.');
    }

    livros = null;

    return id;
}

async function guardarSessao(event) {
    event.preventDefault();

    if (ocupado) return;

    const nome = nomeSessao.value.trim();
    const idClube = Number(clubeSessao.value);
    const valorLivro = livroSessao.value;
    const data = dataSessao.value;
    const id = idEdicao;

    if (!nome || !idClube || !valorLivro || !data) {
        mostrarEstado(
            'Preenche todos os campos.',
            true
        );

        return;
    }

    let dataHora = data.replace('T', ' ');

    if (dataHora.length === 16) {
        dataHora += ':00';
    }

    await executarAcao(async () => {
        const idLivro = await obterIdLivro(valorLivro);

        const dados = {
            nome,
            id_livro: idLivro,
            data_hora: dataHora
        };

        if (id) {
            await enviarPedido(
                `/api/sessoes/${id}`,
                'PATCH',
                dados
            );

        } else {
            await enviarPedido(
                '/api/sessoes',
                'POST',
                {
                    ...dados,
                    id_clube: idClube
                }
            );
        }

        fecharFormulario();

        filtroClube.value = String(idClube);

        filtroSessoes.value =
            new Date(data).getTime() >= Date.now()
                ? 'proximas'
                : 'passadas';

    }, id
        ? 'Sessão atualizada com sucesso!'
        : 'Sessão criada com sucesso!'
    );
}

async function eliminarSessao(sessao) {
    const confirmado = confirm(
        `Tens a certeza de que queres eliminar "${sessao.nome}"? ` +
        'Todas as inscrições desta sessão serão eliminadas.'
    );

    if (!confirmado) return;

    await executarAcao(async () => {
        await enviarPedido(
            `/api/sessoes/${sessao.id_sessao}`,
            'DELETE'
        );

        if (idEdicao === Number(sessao.id_sessao)) {
            fecharFormulario();
        }

    }, 'Sessão eliminada com sucesso.');
}

async function alterarInscricao(sessao) {
    if (ocupado || !sessaoFutura(sessao)) return;

    const inscrito = estouInscrito(sessao);

    await executarAcao(async () => {
        await enviarPedido(
            `/api/sessoes/${sessao.id_sessao}/inscricoes`,
            inscrito ? 'DELETE' : 'POST'
        );

    }, inscrito
        ? 'Inscrição cancelada com sucesso.'
        : 'Inscrição realizada com sucesso!'
    );
}

async function enviarPedido(url, method, dados) {
    const opcoes = { method };

    if (dados !== undefined) {
        opcoes.headers = {
            'Content-Type': 'application/json'
        };

        opcoes.body = JSON.stringify(dados);
    }

    const resposta = await pedidoAPI(url, opcoes);

    if (resposta.status === 204) {
        return;
    }

    const resultado = await resposta.json().catch(() => ({}));

    if (!resposta.ok) {
        throw new Error(
            resultado.mensagem ||
            'Não foi possível realizar a operação.'
        );
    }

    return resultado;
}

async function executarAcao(acao, mensagem) {
    if (ocupado) return;

    alterarOcupado(true);

    mostrarEstado('A processar...');

    try {
        await acao();

        try {
            await carregarSessoes();

            mostrarEstado(mensagem);

        } catch {
            mostrarEstado(
                `${mensagem} Atualiza a página para carregar os dados.`
            );
        }

    } catch (erro) {
        mostrarEstado(erro.message, true);

    } finally {
        alterarOcupado(false);
    }
}

function alterarOcupado(valor) {
    ocupado = valor;

    btnNova.disabled = valor;
    camposSessao.disabled = valor;

    containerSessoes.querySelectorAll('button')
        .forEach(botao => {
            botao.disabled = valor;
        });
}

function mostrarEstado(mensagem, erro = false) {
    estadoSessoes.textContent = mensagem;
    estadoSessoes.classList.toggle('erro', erro);
}

function mostrarEstadoPesquisa(mensagem, erro = false) {
    estadoPesquisa.textContent = mensagem;
    estadoPesquisa.classList.toggle('erro', erro);
}

filtroClube.addEventListener(
    'change',
    apresentarSessoes
);

filtroSessoes.addEventListener(
    'change',
    apresentarSessoes
);

btnNova.addEventListener('click', () => {
    abrirFormulario();
});

btnCancelar.addEventListener(
    'click',
    fecharFormulario
);

btnPesquisar.addEventListener(
    'click',
    pesquisarLivroSessao
);

formSessao.addEventListener(
    'submit',
    guardarSessao
);

clubeSessao.addEventListener('change', async () => {
    versaoPesquisa++;

    pesquisaLivro.value = '';
    btnPesquisar.disabled = false;

    mostrarEstadoPesquisa('');

    try {
        if (!livros) {
            livros = await consultar('/api/livros');
        }

        const clube = clubes.find(item =>
            Number(item.id_clube) === Number(clubeSessao.value)
        );

        preencherLivros(clube?.id_livro_atual);

    } catch (erro) {
        mostrarEstadoPesquisa(erro.message, true);
    }
});

pesquisaLivro.addEventListener('keydown', event => {
    if (event.key === 'Enter') {
        event.preventDefault();

        if (!btnPesquisar.disabled && !ocupado) {
            pesquisarLivroSessao();
        }
    }
});

window.addEventListener('pageshow', event => {
    if (event.persisted) {
        window.location.reload();
    }
});

carregarPagina();