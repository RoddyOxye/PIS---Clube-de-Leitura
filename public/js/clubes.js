const containerClubes = document.getElementById('lista-clubes');
const estadoClubes = document.getElementById('estado-clubes');

const pesquisaClubes = document.getElementById('pesquisa-clubes');
const filtrosClubes = document.querySelectorAll('.filtro-clube');

const formClube = document.getElementById('form-clube');
const camposClube = document.getElementById('campos-clube');
const nomeClube = document.getElementById('nome-clube');
const livroClube = document.getElementById('livro-clube');

const pesquisaLivro = document.getElementById('pesquisa-livro-clube');
const estadoPesquisa = document.getElementById('estado-pesquisa-livro');

const btnNovo = document.getElementById('btn-novo-clube');
const btnCancelar = document.getElementById('btn-cancelar-clube');
const btnGuardar = document.getElementById('btn-guardar-clube');
const btnPesquisar = document.getElementById('btn-pesquisar-livro');

let clubes = [];
let livros = [];
let utilizadorAtual = null;

let filtroAtual = 'todos';
let idEdicao = null;

let ocupado = false;
let versaoPesquisa = 0;

async function carregarPagina() {
    const estado = document.getElementById('estado');

    try {
        utilizadorAtual = await verificarSessao();

        carregarHeader(utilizadorAtual);

        estado.hidden = true;

        document.getElementById('conteudo').hidden = false;

        mostrarEstado('A carregar clubes...');

        await carregarClubes();

        mostrarEstado('');

        btnNovo.disabled = false;

        const parametros = new URLSearchParams(
            window.location.search
        );

        const idEditar = Number(parametros.get('editar'));

        if (idEditar) {
            const clube = clubes.find(item =>
                Number(item.id_clube) === idEditar &&
                souCriador(item)
            );

            if (clube) {
                abrirFormulario(clube);
            }

            window.history.replaceState(
                null,
                '',
                'clubes.html'
            );
        }

    } catch (erro) {
        estado.hidden = false;
        estado.textContent = erro.message;

        mostrarEstado('');
    }
}

async function carregarClubes() {
    const [dadosClubes, dadosLivros] = await Promise.all([
        consultar('/api/clubes'),
        consultar('/api/livros')
    ]);

    clubes = await Promise.all(
        dadosClubes.map(async clube => {
            const membros = await consultar(
                `/api/clubes/${clube.id_clube}/membros`
            );

            return {
                ...clube,
                membros
            };
        })
    );

    livros = dadosLivros;

    apresentarClubes();
}

function souCriador(clube) {
    return Number(clube.id_criador) ===
        Number(utilizadorAtual.id_utilizador);
}

function souMembro(clube) {
    return clube.membros.some(membro =>
        Number(membro.id_utilizador) ===
        Number(utilizadorAtual.id_utilizador)
    );
}

function normalizarTexto(texto) {
    return texto
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase();
}

function apresentarClubes() {
    containerClubes.replaceChildren();

    const pesquisa = normalizarTexto(
        pesquisaClubes.value.trim()
    );

    const resultados = clubes.filter(clube => {
        const correspondePesquisa = normalizarTexto(
            clube.nome
        ).includes(pesquisa);

        const correspondeFiltro =
            filtroAtual === 'todos' ||
            souMembro(clube);

        return correspondePesquisa && correspondeFiltro;
    });

    if (resultados.length === 0) {
        mostrarMensagem(
            containerClubes,
            filtroAtual === 'meus' && !pesquisa
                ? 'Ainda não pertences a nenhum clube.'
                : 'Nenhum clube encontrado.'
        );

        return;
    }

    resultados.forEach(clube => {
        containerClubes.appendChild(
            criarCartaoClube(clube)
        );
    });
}

function criarCartaoClube(clube) {
    const cartao = document.createElement('article');
    cartao.className = 'cartao-clube';

    const titulo = document.createElement('h2');
    titulo.textContent = clube.nome;

    const informacao = document.createElement('div');
    informacao.className = 'info-clube';

    const total = document.createElement('p');
    total.className = 'total-membros';

    total.textContent = clube.membros.length === 1
        ? '1 membro'
        : `${clube.membros.length} membros`;

    informacao.appendChild(total);

    if (souCriador(clube) || souMembro(clube)) {
        const etiqueta = document.createElement('span');

        etiqueta.className = 'etiqueta-clube';

        etiqueta.textContent = souCriador(clube)
            ? 'Criador'
            : 'Membro';

        informacao.appendChild(etiqueta);
    }

    const link = document.createElement('a');

    link.className = 'ver-clube';
    link.href = `clube.html?id=${clube.id_clube}`;
    link.textContent = 'Ver clube';

    cartao.append(
        titulo,
        informacao,
        criarLivroAtualClube(clube),
        link,
        criarAcoesClube(clube)
    );

    return cartao;
}

function criarLivroAtualClube(clube) {
    const container = document.createElement('div');
    container.className = 'livro-atual-clube';

    const livro = livros.find(item =>
        Number(item.id_livro) === Number(clube.id_livro_atual)
    );

    const informacao = document.createElement('div');
    informacao.className = 'info-livro-clube';

    const legenda = document.createElement('span');
    legenda.textContent = 'Livro atual';

    informacao.appendChild(legenda);

    if (livro) {
        const link = document.createElement('a');

        link.href = `livro.html?id=${livro.id_livro}`;
        link.textContent = livro.titulo;

        informacao.appendChild(link);

        container.appendChild(criarCapa(livro, 'M'));

    } else {
        const mensagem = document.createElement('p');

        mensagem.textContent = 'Ainda sem livro definido';

        informacao.appendChild(mensagem);
    }

    container.appendChild(informacao);

    return container;
}

function criarMembrosClube(clube) {
    const detalhes = document.createElement('details');
    detalhes.className = 'membros-clube';

    const titulo = document.createElement('summary');
    titulo.textContent = 'Ver membros';

    const lista = document.createElement('ul');
    lista.className = 'lista-membros-clube';

    clube.membros.forEach(membro => {
        const item = document.createElement('li');

        const nome = document.createElement('span');
        nome.textContent = membro.nome;

        item.appendChild(nome);

        if (
            Number(membro.id_utilizador) ===
            Number(clube.id_criador)
        ) {
            const etiqueta = document.createElement('span');

            etiqueta.className = 'etiqueta-clube';
            etiqueta.textContent = 'Criador';

            item.appendChild(etiqueta);
        }

        lista.appendChild(item);
    });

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

function criarAcoesClube(clube) {
    const acoes = document.createElement('div');
    acoes.className = 'acoes-clube';

    if (souCriador(clube)) {
        acoes.append(
            criarBotao(
                'Editar',
                'btn-editar-clube',
                () => abrirFormulario(clube)
            ),

            criarBotao(
                'Eliminar',
                'btn-eliminar-clube',
                () => eliminarClube(clube)
            )
        );

    } else if (souMembro(clube)) {
        acoes.appendChild(
            criarBotao(
                'Sair do clube',
                'btn-sair-clube',
                () => sairClube(clube)
            )
        );

    } else {
        acoes.appendChild(
            criarBotao(
                'Aderir ao clube',
                'btn-aderir-clube',
                () => aderirClube(clube)
            )
        );
    }

    return acoes;
}

function preencherLivros(idLivro = null) {
    livroClube.replaceChildren(
        new Option('Sem livro atual', '')
    );

    livros.forEach(livro => {
        livroClube.add(
            new Option(
                livro.titulo,
                `id:${livro.id_livro}`
            )
        );
    });

    livroClube.value = idLivro
        ? `id:${idLivro}`
        : '';
}

function abrirFormulario(clube = null) {
    if (ocupado) return;

    versaoPesquisa++;

    idEdicao = clube
        ? Number(clube.id_clube)
        : null;

    nomeClube.value = clube?.nome || '';

    pesquisaLivro.value = '';

    mostrarEstado('');
    mostrarEstadoPesquisa('');

    preencherLivros(clube?.id_livro_atual);

    document.getElementById('titulo-form-clube').textContent =
        clube ? 'Editar clube' : 'Criar clube';

    btnGuardar.textContent =
        clube ? 'Guardar alterações' : 'Criar clube';

    btnPesquisar.disabled = false;

    formClube.hidden = false;

    formClube.scrollIntoView({
        behavior: 'smooth',
        block: 'center'
    });

    nomeClube.focus();
}

function fecharFormulario() {
    versaoPesquisa++;

    idEdicao = null;

    formClube.reset();
    formClube.hidden = true;

    mostrarEstadoPesquisa('');
}

async function pesquisarLivroClube() {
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

        const grupoAnterior = livroClube.querySelector(
            'optgroup[data-openlibrary]'
        );

        grupoAnterior?.remove();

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

            const autores = livro.autores?.join(', ') || '';

            const titulo = autores
                ? `${livro.titulo} — ${autores}`
                : livro.titulo;

            const existente = livros.find(item =>
                item.isbn === livro.isbn
            );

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
            mostrarEstadoPesquisa(
                'Nenhum livro disponível para selecionar.'
            );

            return;
        }

        livroClube.appendChild(grupo);

        mostrarEstadoPesquisa(
            'Seleciona o livro pretendido no campo acima.'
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

async function obterIdLivroAtual() {
    const valor = livroClube.value;

    if (!valor) {
        return null;
    }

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

    return id;
}

async function guardarClube(event) {
    event.preventDefault();

    if (ocupado) return;

    const nome = nomeClube.value.trim();

    if (!nome) {
        mostrarEstado('Indica o nome do clube.', true);
        return;
    }

    const id = idEdicao;

    await executarAcao(async () => {
        const idLivro = await obterIdLivroAtual();

        const dados = {
            nome,
            id_livro_atual: idLivro
        };

        if (id) {
            await enviarPedido(
                `/api/clubes/${id}`,
                'PATCH',
                dados
            );

        } else {
            await enviarPedido(
                '/api/clubes',
                'POST',
                dados
            );

            filtroAtual = 'meus';
            atualizarFiltros();
        }

        fecharFormulario();

    }, id
        ? 'Clube atualizado com sucesso!'
        : 'Clube criado com sucesso!'
    );
}

async function aderirClube(clube) {
    await executarAcao(async () => {
        await enviarPedido(
            `/api/clubes/${clube.id_clube}/membros`,
            'POST'
        );

    }, 'Aderiste ao clube com sucesso!');
}

async function sairClube(clube) {
    const confirmado = confirm(
        `Tens a certeza de que queres sair de "${clube.nome}"? ` +
        'As tuas inscrições e mensagens neste clube serão eliminadas.'
    );

    if (!confirmado) return;

    await executarAcao(async () => {
        await enviarPedido(
            `/api/clubes/${clube.id_clube}/membros`,
            'DELETE'
        );

    }, 'Saíste do clube com sucesso.');
}

async function eliminarClube(clube) {
    const confirmado = confirm(
        `Tens a certeza de que queres eliminar "${clube.nome}"? ` +
        'Os membros, as sessões e as mensagens do clube serão eliminados.'
    );

    if (!confirmado) return;

    await executarAcao(async () => {
        await enviarPedido(
            `/api/clubes/${clube.id_clube}`,
            'DELETE'
        );

        if (idEdicao === Number(clube.id_clube)) {
            fecharFormulario();
        }

    }, 'Clube eliminado com sucesso.');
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
            await carregarClubes();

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

    btnNovo.disabled = valor;
    camposClube.disabled = valor;

    containerClubes.querySelectorAll('button')
        .forEach(botao => {
            botao.disabled = valor;
        });
}

function mostrarEstado(mensagem, erro = false) {
    estadoClubes.textContent = mensagem;
    estadoClubes.classList.toggle('erro', erro);
}

function mostrarEstadoPesquisa(mensagem, erro = false) {
    estadoPesquisa.textContent = mensagem;
    estadoPesquisa.classList.toggle('erro', erro);
}

function atualizarFiltros() {
    filtrosClubes.forEach(botao => {
        const ativo = botao.dataset.filtro === filtroAtual;

        botao.classList.toggle('ativo', ativo);

        botao.setAttribute(
            'aria-pressed',
            String(ativo)
        );
    });
}

pesquisaClubes.addEventListener(
    'input',
    apresentarClubes
);

filtrosClubes.forEach(botao => {
    botao.addEventListener('click', () => {
        filtroAtual = botao.dataset.filtro;

        atualizarFiltros();
        apresentarClubes();
    });
});

btnNovo.addEventListener('click', () => {
    abrirFormulario();
});

btnCancelar.addEventListener(
    'click',
    fecharFormulario
);

btnPesquisar.addEventListener(
    'click',
    pesquisarLivroClube
);

pesquisaLivro.addEventListener('keydown', event => {
    if (event.key === 'Enter') {
        event.preventDefault();

        if (!btnPesquisar.disabled && !ocupado) {
            pesquisarLivroClube();
        }
    }
});

formClube.addEventListener(
    'submit',
    guardarClube
);

window.addEventListener('pageshow', event => {
    if (event.persisted) {
        window.location.reload();
    }
});

carregarPagina();