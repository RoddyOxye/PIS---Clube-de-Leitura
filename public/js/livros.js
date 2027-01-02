const form = document.getElementById('form-filtros');
const pesquisa = document.getElementById('pesquisa');
const genero = document.getElementById('genero');
const autor = document.getElementById('autor');
const ordenacao = document.getElementById('ordenacao');
const container = document.getElementById('livros');
const total = document.getElementById('total-livros');
const tituloResultados = document.getElementById('titulo-resultados');
const estadoFiltros = document.getElementById('estado-filtros');
const btnLimpar = document.getElementById('btn-limpar');
const btnMais = document.getElementById('btn-mais');
const paginacao = document.getElementById('paginacao');
const numerosPaginas = document.getElementById('numeros-paginas');
const btnAnterior = document.getElementById('btn-anterior');
const btnSeguinte = document.getElementById('btn-seguinte');
const livrosPorPagina = 15;

let temporizador;
let pesquisaAtual = null;
let modoAtual = 'explorar';

async function carregarPagina() {
    const estado = document.getElementById('estado');

    try {
        const utilizador = await verificarSessao();

        carregarHeader(utilizador);

        estado.hidden = true;

        document.getElementById('conteudo').hidden = false;

        await Promise.all([
            carregarFiltros(),
            carregarLivros()
        ]);

    } catch (erro) {
        estado.hidden = false;
        estado.textContent = erro.message;
    }
}

async function carregarFiltros() {
    try {
        const [generos, autores] = await Promise.all([
            consultar('/api/generos'),
            consultar('/api/autores')
        ]);

        generos.forEach(item => {
            genero.add(
                new Option(item.nome, item.id_genero)
            );
        });

        autores.forEach(item => {
            autor.add(
                new Option(item.nome, item.id_autor)
            );
        });

    } catch (erro) {
        estadoFiltros.textContent =
            'Erro ao carregar os filtros.';
    }
}

function atualizarModo() {
    const local = modoAtual === 'local';

    document.querySelectorAll('.modo-catalogo')
        .forEach(botao => {
            const ativo = botao.dataset.modo === modoAtual;

            botao.classList.toggle('ativo', ativo);

            botao.setAttribute(
                'aria-pressed',
                String(ativo)
            );
        });

    ordenacao.hidden = !local;
    ordenacao.disabled = !local;
}

function alterarModo(modo) {
    clearTimeout(temporizador);

    modoAtual = modo;

    if (modoAtual === 'explorar') {
        genero.value = '';
        autor.value = '';
    }

    atualizarModo();
    carregarLivros();
}

async function consultarLivrosLocais(parametros, pagina) {
    const query = new URLSearchParams(parametros);

    query.set('pagina', pagina);
    query.set('limite', livrosPorPagina);

    const resposta = await pedidoAPI(
        `/api/livros?${query}`
    );

    const dados = await resposta.json();

    if (!resposta.ok) {
        throw new Error(
            dados.mensagem || 'Erro ao consultar catálogo.'
        );
    }

    const totalLivros = resposta.headers.get('X-Total');

    if (totalLivros === null) {
        throw new Error(
            'A API não devolveu informações de paginação.'
        );
    }

    return {
        livros: dados,
        total: Number(totalLivros),

        totalPaginas: Number(
            resposta.headers.get('X-Total-Paginas')
        ),

        temMais:
            resposta.headers.get('X-Tem-Mais') === 'true'
    };
}

async function carregarLivros() {
    const termo = pesquisa.value.trim();

    const local = modoAtual === 'local';

    const recomendacoes = !local && !termo;

    const parametros = new URLSearchParams();

    if (termo) {
        parametros.set('pesquisa', termo);
    }

    if (genero.value) {
        parametros.set('genero', genero.value);
    }

    if (autor.value) {
        parametros.set('autor', autor.value);
    }

    parametros.set(
        'ordenacao',
        local ? ordenacao.value : 'titulo_asc'
    );

    const estado = {
        local,
        recomendacoes,
        parametros,

        termo: recomendacoes
            ? consultaRecomendacoes
            : termo,

        locais: [],
        externos: [],

        paginaLocal: 0,
        paginaExterna: 0,

        totalLocal: 0,
        totalPaginas: 0,

        temMaisLocal: !recomendacoes,

        temMaisExterno:
            !local && (recomendacoes || termo.length >= 2),

        ocupado: false,
        erros: []
    };

    pesquisaAtual = estado;

    container.replaceChildren();

    paginacao.hidden = true;
    btnMais.hidden = true;

    total.textContent = 'A procurar livros...';

    tituloResultados.textContent = local
        ? 'Catálogo local'
        : recomendacoes
            ? 'Recomendações de leitura'
            : 'Resultados da pesquisa';

    estadoFiltros.textContent = '';

    atualizarModo();

    await carregarLote(estado);
}

async function carregarLote(
    estado,
    paginaLocal = estado.paginaLocal + 1
) {
    if (estado !== pesquisaAtual || estado.ocupado) {
        return;
    }

    estado.ocupado = true;
    estado.erros = [];

    mostrarResultados(estado);

    const pedidos = [];

    if (estado.local || estado.temMaisLocal) {
        pedidos.push(
            consultarLivrosLocais(
                estado.parametros,
                paginaLocal
            )
                .then(dados => {
                    if (estado.local) {
                        estado.locais = dados.livros;

                    } else {
                        estado.locais = [
                            ...estado.locais,
                            ...dados.livros
                        ];
                    }

                    estado.paginaLocal = paginaLocal;

                    estado.totalLocal = dados.total;

                    estado.totalPaginas =
                        dados.totalPaginas;

                    estado.temMaisLocal =
                        dados.temMais;
                })
                .catch(erro => {
                    estado.erros.push(erro.message);
                })
                .finally(() => {
                    mostrarResultados(estado);
                })
        );
    }

    if (estado.temMaisExterno) {
        const proximaPagina =
            estado.paginaExterna + 1;

        pedidos.push(
            pesquisarOpenLibrary(
                estado.termo,
                proximaPagina
            )
                .then(dados => {
                    estado.externos = [
                        ...estado.externos,
                        ...dados.livros
                    ];

                    estado.paginaExterna =
                        proximaPagina;

                    estado.temMaisExterno =
                        dados.temMais;
                })
                .catch(erro => {
                    estado.erros.push(erro.message);
                })
                .finally(() => {
                    mostrarResultados(estado);
                })
        );
    }

    await Promise.all(pedidos);

    estado.ocupado = false;

    mostrarResultados(estado);
}

function filtrarExternos(locais, externos) {
    const isbns = new Set(
        locais.map(livro => livro.isbn)
    );

    const obras = new Set();

    return externos.filter(livro => {
        if (!livro.isbn || isbns.has(livro.isbn)) {
            return false;
        }

        if (
            livro.id_openlibrary &&
            obras.has(livro.id_openlibrary)
        ) {
            return false;
        }

        isbns.add(livro.isbn);

        if (livro.id_openlibrary) {
            obras.add(livro.id_openlibrary);
        }

        return true;
    });
}

function mostrarResultados(estado) {
    if (estado !== pesquisaAtual) {
        return;
    }

    const externos = filtrarExternos(
        estado.locais,
        estado.externos
    );

    const fragmentoLocal =
        document.createDocumentFragment();

    const fragmentoExterno =
        document.createDocumentFragment();

    if (estado.locais.length) {
        mostrarLivros(
            fragmentoLocal,
            estado.locais,
            '',
            estado.locais.length
        );
    }

    if (externos.length) {
        mostrarLivrosExternos(
            fragmentoExterno,
            externos,
            '',
            externos.length
        );
    }

    container.replaceChildren(
        fragmentoLocal,
        fragmentoExterno
    );

    atualizarEstado(estado, externos.length);
}

function atualizarEstado(estado, totalExternos) {
    if (estado !== pesquisaAtual) {
        return;
    }

    const quantidade =
        estado.locais.length + totalExternos;

    if (estado.local) {
        total.textContent =
            estado.totalLocal === 1
                ? '1 livro encontrado'
                : `${estado.totalLocal} livros encontrados`;

    } else {
        total.textContent =
            `${quantidade} livros apresentados`;
    }

    if (estado.ocupado) {
        total.textContent = quantidade
            ? total.textContent + ' · A carregar...'
            : 'A procurar livros...';

    } else if (quantidade === 0) {
        mostrarMensagem(
            container,
            estado.erros.length
                ? estado.erros.join(' ')
                : 'Nenhum livro encontrado.'
        );

    } else if (estado.erros.length) {
        total.textContent +=
            ' · Não foi possível carregar todos os resultados.';
    }

    const tentarLocal =
        estado.local &&
        estado.paginaLocal === 0 &&
        estado.erros.length > 0;

    btnMais.hidden = estado.local
        ? !tentarLocal
        : !estado.temMaisLocal && !estado.temMaisExterno;

    btnMais.disabled = estado.ocupado;

    btnMais.textContent = estado.ocupado
        ? 'A carregar...'
        : tentarLocal
            ? 'Tentar novamente'
            : 'Carregar mais livros';

    atualizarPaginacao(estado);
}

function atualizarPaginacao(estado) {
    paginacao.hidden =
        !estado.local ||
        estado.paginaLocal === 0 ||
        estado.totalPaginas <= 1;

    numerosPaginas.replaceChildren();

    if (paginacao.hidden) {
        return;
    }

    const atual = estado.paginaLocal;
    const total = estado.totalPaginas;

    btnAnterior.disabled =
        estado.ocupado || atual <= 1;

    btnSeguinte.disabled =
        estado.ocupado || atual >= total;

    const paginas = new Set([
        1,
        total
    ]);

    for (
        let numero = Math.max(1, atual - 2);
        numero <= Math.min(total, atual + 2);
        numero++
    ) {
        paginas.add(numero);
    }

    const ordenadas = [...paginas]
        .sort((a, b) => a - b);

    let anterior = 0;

    ordenadas.forEach(numero => {
        if (anterior && numero - anterior > 1) {
            const separador =
                document.createElement('span');

            separador.textContent = '…';

            numerosPaginas.appendChild(separador);
        }

        const botao =
            document.createElement('button');

        botao.type = 'button';

        botao.textContent = numero;

        botao.disabled =
            estado.ocupado || numero === atual;

        botao.classList.toggle(
            'ativo',
            numero === atual
        );

        botao.setAttribute(
            'aria-label',
            `Página ${numero}`
        );

        if (numero === atual) {
            botao.setAttribute(
                'aria-current',
                'page'
            );
        }

        botao.addEventListener('click', () => {
            mudarPagina(numero);
        });

        numerosPaginas.appendChild(botao);

        anterior = numero;
    });
}

async function mudarPagina(pagina) {
    const estado = pesquisaAtual;

    if (
        !estado ||
        !estado.local ||
        estado.ocupado ||
        pagina < 1 ||
        pagina > estado.totalPaginas
    ) {
        return;
    }

    await carregarLote(estado, pagina);

    if (
        estado === pesquisaAtual &&
        estado.paginaLocal === pagina
    ) {
        tituloResultados.scrollIntoView({
            behavior: 'smooth',
            block: 'start'
        });
    }
}

async function carregarMais() {
    const estado = pesquisaAtual;

    if (!estado || estado.ocupado) {
        return;
    }

    if (
        !estado.local &&
        !estado.temMaisLocal &&
        !estado.temMaisExterno
    ) {
        return;
    }

    await carregarLote(estado);
}

document.querySelectorAll('.modo-catalogo')
    .forEach(botao => {
        botao.addEventListener('click', () => {
            alterarModo(botao.dataset.modo);
        });
    });

pesquisa.addEventListener('input', () => {
    clearTimeout(temporizador);

    pesquisaAtual = null;

    btnMais.hidden = true;
    paginacao.hidden = true;

    total.textContent = 'A procurar livros...';

    temporizador = setTimeout(
        carregarLivros,
        300
    );
});

function alterarFiltro() {
    clearTimeout(temporizador);

    if (genero.value || autor.value) {
        modoAtual = 'local';
    }

    atualizarModo();
    carregarLivros();
}

genero.addEventListener('change', alterarFiltro);

autor.addEventListener('change', alterarFiltro);

ordenacao.addEventListener('change', () => {
    clearTimeout(temporizador);

    carregarLivros();
});

form.addEventListener('submit', event => {
    event.preventDefault();

    clearTimeout(temporizador);

    carregarLivros();
});

btnLimpar.addEventListener('click', () => {
    clearTimeout(temporizador);

    form.reset();

    carregarLivros();
});

btnAnterior.addEventListener('click', () => {
    if (pesquisaAtual) {
        mudarPagina(pesquisaAtual.paginaLocal - 1);
    }
});

btnSeguinte.addEventListener('click', () => {
    if (pesquisaAtual) {
        mudarPagina(pesquisaAtual.paginaLocal + 1);
    }
});

btnMais.addEventListener('click', carregarMais);

window.addEventListener('pageshow', event => {
    if (event.persisted) {
        window.location.reload();
    }
});

carregarPagina();