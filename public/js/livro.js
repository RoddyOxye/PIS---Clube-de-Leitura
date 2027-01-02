const biblioteca = document.querySelector('.biblioteca-livro');
const btnBiblioteca = document.getElementById('btn-biblioteca');
const menuBiblioteca = document.getElementById('menu-biblioteca');
const textoBiblioteca = document.getElementById('texto-biblioteca');
const btnRemover = document.getElementById('btn-remover-biblioteca');
const estadoBiblioteca = document.getElementById('estado-biblioteca');
const opcoesBiblioteca = document.querySelectorAll('.opcao-biblioteca');
const estadosLeitura = {
    quero_ler: 'Quero ler',
    a_ler: 'A ler',
    lido: 'Lido'
};

const btnImportarLivro = document.getElementById('btn-importar-livro');
const textoImportarLivro = document.getElementById('texto-importar-livro');
const estadoImportacao = document.getElementById('estado-importacao');

let pedidoImportacao = null;
let idLivro = null;
let isbnLivro = null;
let estadoLeitura = '';

async function carregarPagina() {
    const estado = document.getElementById('estado');

    try {
        const utilizador = await verificarSessao();

        carregarHeader(utilizador);

        const parametros = new URLSearchParams(
            window.location.search
        );

        const isbn = parametros.get('isbn');

        if (isbn) {
            if (!/^97[89]\d{10}$/.test(isbn)) {
                throw new Error('ISBN inválido.');
            }

            isbnLivro = isbn;

            await Promise.all([
                carregarLivroExterno(isbn),
                carregarEstadoBiblioteca()
            ]);

        } else {
            const id = Number(parametros.get('id'));

            if (
                !Number.isSafeInteger(id) ||
                id < 1 ||
                id > 4294967295
            ) {
                throw new Error('ID inválido.');
            }

            idLivro = id;

            await Promise.all([
                carregarLivroLocal(id),
                carregarEstadoBiblioteca()
            ]);
        }

        iniciarListasLivro();

        const idCatalogo = await iniciarCriticas(
            utilizador.id_utilizador,
            idLivro,
            isbnLivro,
            importarLivro
        );

        if (!idLivro && idCatalogo) {
            idLivro = idCatalogo;
        }

        atualizarBotaoImportar();

    } catch (erro) {
        estado.hidden = false;
        estado.textContent = erro.message;
    }
}

async function carregarLivroExterno(isbn) {
    let guardado = null;

    try {
        guardado = JSON.parse(
            sessionStorage.getItem('livro-externo')
        );
    } catch {
        guardado = null;
    }

    if (guardado?.isbn === isbn) {
        mostrarDetalhes(guardado, true);

        document.getElementById('estado-detalhes').textContent =
            'A carregar informações adicionais...';
    }

    try {
        const livros = await pesquisarOpenLibrary(isbn);

        const livro = livros.find(item => item.isbn === isbn);

        if (!livro) {
            throw new Error('Livro não encontrado.');
        }

        mostrarDetalhes(livro, true);

    } catch (erro) {
        if (guardado?.isbn !== isbn) {
            throw erro;
        }

        document.getElementById('estado-detalhes').textContent =
            'Não foi possível carregar as informações adicionais.';
    }
}

function mostrarCampo(id, valor) {
    document.getElementById(`campo-${id}`).hidden = !valor;

    document.getElementById(id).textContent = valor ?? '';
}

async function carregarLivroLocal(id) {
    const livro = await consultar(`/api/livros/${id}`);

    isbnLivro = livro.isbn;

    mostrarDetalhes(livro, false);

    completarInformacoesLocais(livro);
}

function obterGeneros(livro, externo = false) {
    const traducoes = {
        'fiction': 'Ficção',
        'romance': 'Romance',
        'contemporary': 'Contemporâneo',
        'fantasy': 'Fantasia',
        'mystery': 'Mistério',
        'horror': 'Terror',
        'thriller': 'Thriller',
        'science fiction': 'Ficção científica',
        'adventure': 'Aventura',
        'historical': 'Histórico',
        'friendship': 'Amizade',
        'young adult': 'Young Adult',
        'new adult': 'New Adult',
        'multicultural & interracial': 'Multicultural e interracial'
    };

    let generos = (livro.generos || [])
        .map(genero =>
            typeof genero === 'string'
                ? genero
                : genero.nome
        )
        .filter(genero =>
            typeof genero === 'string' &&
            genero.trim() &&
            genero.trim().toLowerCase() !== 'por classificar'
        );

    if (externo) {
        generos = generos
            .filter(genero =>
                !genero.includes('=') &&
                !genero.includes(':') &&
                !/accessible book|protected daisy|bestseller/i.test(genero)
            )
            .flatMap(genero => genero.split(','))
            .map(genero => genero.trim().toLowerCase())
            .filter(Boolean)
            .map(genero =>
                traducoes[genero] ||
                genero.charAt(0).toUpperCase() + genero.slice(1)
            );
    }

    return [...new Set(generos)].slice(0, 5);
}

async function completarInformacoesLocais(livro) {
    const generos = obterGeneros(livro);

    if (livro.sinopse?.trim() &&
        generos.length &&
        livro.numero_paginas) {
        return;
    }

    if (!/^97[89]\d{10}$/.test(livro.isbn)) {
        return;
    }

    const estado = document.getElementById('estado-detalhes');

    estado.textContent = 'A carregar informações adicionais...';

    try {
        const livros = await pesquisarOpenLibrary(livro.isbn);

        const externo = livros.find(
            item => item.isbn === livro.isbn
        );

        if (!externo) {
            estado.textContent = '';
            return;
        }

        if (!livro.sinopse?.trim() && externo.sinopse) {
            document.getElementById('sinopse').textContent =
                externo.sinopse;
        }

        if (!generos.length) {
            mostrarGeneros(obterGeneros(externo, true));
        }

        if (!livro.numero_paginas && externo.numero_paginas) {
            mostrarCampo('paginas', externo.numero_paginas);
        }

        estado.textContent = '';

    } catch (erro) {
        estado.textContent =
            'Não foi possível carregar as informações adicionais.';
    }
}

function mostrarGeneros(generos) {
    const container = document.getElementById('generos');

    container.replaceChildren();

    generos.forEach(genero => {
        const etiqueta = document.createElement('span');

        etiqueta.className = 'etiqueta-genero';
        etiqueta.textContent = genero;

        container.appendChild(etiqueta);
    });

    container.hidden = generos.length === 0;
}

function mostrarDetalhes(livro, externo) {
    document.getElementById('capa-detalhes')
        .replaceChildren(criarCapa(livro));

    document.getElementById('titulo').textContent =
        livro.titulo;

    const autores = (livro.autores || []).map(autor =>
        typeof autor === 'string' ? autor : autor.nome
    );

    document.getElementById('autores').textContent =
        autores.join(', ');

    mostrarGeneros(obterGeneros(livro, externo));

    mostrarCampo('ano', livro.ano_publicacao);
    mostrarCampo('paginas', livro.numero_paginas);
    mostrarCampo('isbn', livro.isbn);

    document.querySelector('#campo-ano span').textContent =
        externo ? 'Primeira publicação' : 'Ano de publicação';

    document.getElementById('sinopse').textContent =
        livro.sinopse?.trim() || 'Sinopse indisponível.';

    document.getElementById('seccao-sinopse').hidden = false;

    document.getElementById('estado-detalhes').textContent = '';

    document.getElementById('estado').hidden = true;
    document.getElementById('conteudo').hidden = false;

    document.title = `${livro.titulo} | Clube de Leitura`;
}

async function carregarEstadoBiblioteca() {
    try {
        const livros = await consultar('/api/biblioteca');

        const livro = livros.find(item =>
            Number(item.id_livro) === idLivro ||
            (isbnLivro && item.isbn === isbnLivro)
        );

        if (livro) {
            idLivro = Number(livro.id_livro);
            estadoLeitura = livro.estado;
        }

        atualizarControlosBiblioteca();

        mostrarMensagemBiblioteca(
            estadoLeitura ? '✓ Na tua biblioteca' : ''
        );

        btnBiblioteca.disabled = false;

    } catch (erro) {
        mostrarMensagemBiblioteca(
            'Erro ao consultar a biblioteca. Atualiza a página.',
            true
        );
    }
}

function atualizarControlosBiblioteca() {
    textoBiblioteca.textContent =
        estadosLeitura[estadoLeitura] ||
        'Adicionar à biblioteca';

    btnRemover.hidden = !estadoLeitura;

    opcoesBiblioteca.forEach(opcao => {
        opcao.setAttribute(
            'aria-pressed',
            String(opcao.dataset.estado === estadoLeitura)
        );
    });
}

function mostrarMensagemBiblioteca(mensagem, erro = false) {
    estadoBiblioteca.textContent = mensagem;

    estadoBiblioteca.classList.toggle('erro', erro);
}

function alternarMenu() {
    const aberto = menuBiblioteca.hidden;

    menuBiblioteca.hidden = !aberto;

    btnBiblioteca.setAttribute(
        'aria-expanded',
        String(aberto)
    );
}

function fecharMenu() {
    menuBiblioteca.hidden = true;

    btnBiblioteca.setAttribute(
        'aria-expanded',
        'false'
    );
}

async function enviarJSON(url, method, dados) {
    return pedidoAPI(url, {
        method,
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(dados)
    });
}

async function lerResposta(resposta) {
    const dados = await resposta.json().catch(() => ({}));

    if (!resposta.ok) {
        throw new Error(
            dados.mensagem ||
            'Não foi possível realizar a operação.'
        );
    }

    return dados;
}

async function importarLivro() {
    if (idLivro !== null) {
        return idLivro;
    }

    if (pedidoImportacao) {
        return pedidoImportacao;
    }

    btnImportarLivro.disabled = true;

    pedidoImportacao = (async () => {
        const resposta = await enviarJSON(
            '/api/openlibrary/importar',
            'POST',
            { isbn: isbnLivro }
        );

        const dados = await lerResposta(resposta);

        const id = Number(dados.id_livro);

        if (
            !Number.isSafeInteger(id) ||
            id < 1 ||
            id > 4294967295
        ) {
            throw new Error('ID do livro inválido.');
        }

        idLivro = id;

        return idLivro;
    })();

    try {
        return await pedidoImportacao;

    } finally {
        pedidoImportacao = null;

        atualizarBotaoImportar();
    }
}

function atualizarBotaoImportar() {
    const disponivel = Boolean(isbnLivro) &&
        idLivro === null;

    btnImportarLivro.hidden = !disponivel;

    btnImportarLivro.disabled =
        !disponivel || Boolean(pedidoImportacao);
}

async function importarManualmente() {
    if (
        btnImportarLivro.disabled ||
        idLivro !== null
    ) {
        return;
    }

    btnImportarLivro.disabled = true;

    textoImportarLivro.textContent =
        'A importar...';

    estadoImportacao.textContent = '';

    estadoImportacao.classList.remove('erro');

    try {
        await importarLivro();

        estadoImportacao.textContent =
            '✓ Livro disponível no catálogo';

    } catch (erro) {
        estadoImportacao.textContent =
            erro.message;

        estadoImportacao.classList.add('erro');

    } finally {
        textoImportarLivro.textContent =
            'Adicionar ao catálogo';

        atualizarBotaoImportar();
    }
}

async function guardarEstadoLeitura(novoEstado) {
    fecharMenu();

    if (btnBiblioteca.disabled) return;

    if (!estadosLeitura[novoEstado] ||
        novoEstado === estadoLeitura) {
        btnBiblioteca.focus();
        return;
    }

    btnBiblioteca.disabled = true;

    textoBiblioteca.textContent = 'A guardar...';

    mostrarMensagemBiblioteca('');

    try {
        const id = await importarLivro();

        let resposta;

        if (estadoLeitura) {
            resposta = await enviarJSON(
                `/api/biblioteca/${id}`,
                'PATCH',
                { estado: novoEstado }
            );

            if (resposta.status === 404) {
                resposta = await enviarJSON(
                    '/api/biblioteca',
                    'POST',
                    {
                        id_livro: id,
                        estado: novoEstado
                    }
                );
            }

        } else {
            resposta = await enviarJSON(
                '/api/biblioteca',
                'POST',
                {
                    id_livro: id,
                    estado: novoEstado
                }
            );
        }

        if (resposta.status === 409) {
            resposta = await enviarJSON(
                `/api/biblioteca/${id}`,
                'PATCH',
                { estado: novoEstado }
            );
        }

        await lerResposta(resposta);

        estadoLeitura = novoEstado;

        mostrarMensagemBiblioteca('✓ Na tua biblioteca');

    } catch (erro) {
        mostrarMensagemBiblioteca(erro.message, true);

    } finally {
        atualizarControlosBiblioteca();

        btnBiblioteca.disabled = false;

        if (document.activeElement === document.body) {
            btnBiblioteca.focus();
        }
    }
}

async function removerDaBiblioteca() {
    fecharMenu();

    if (btnBiblioteca.disabled ||
        !idLivro || !estadoLeitura) {
        return;
    }

    btnBiblioteca.disabled = true;

    textoBiblioteca.textContent = 'A remover...';

    mostrarMensagemBiblioteca('');

    try {
        const resposta = await pedidoAPI(
            `/api/biblioteca/${idLivro}`,
            { method: 'DELETE' }
        );

        if (!resposta.ok && resposta.status !== 404) {
            await lerResposta(resposta);
        }

        estadoLeitura = '';

        mostrarMensagemBiblioteca(
            'Livro removido da biblioteca.'
        );

    } catch (erro) {
        mostrarMensagemBiblioteca(erro.message, true);

    } finally {
        atualizarControlosBiblioteca();

        btnBiblioteca.disabled = false;

        if (document.activeElement === document.body) {
            btnBiblioteca.focus();
        }
    }
}

btnBiblioteca.addEventListener(
    'click',
    alternarMenu
);

opcoesBiblioteca.forEach(opcao => {
    opcao.addEventListener('click', () => {
        guardarEstadoLeitura(opcao.dataset.estado);
    });
});

btnRemover.addEventListener(
    'click',
    removerDaBiblioteca
);

document.addEventListener('click', event => {
    if (!biblioteca.contains(event.target)) {
        fecharMenu();
    }
});

document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !menuBiblioteca.hidden) {
        fecharMenu();
        btnBiblioteca.focus();
    }
});

window.addEventListener('pageshow', event => {
    if (event.persisted) {
        window.location.reload();
    }
});

btnImportarLivro.addEventListener('click', importarManualmente);

carregarPagina();