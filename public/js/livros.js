const form = document.getElementById('form-filtros');
const pesquisa = document.getElementById('pesquisa');
const genero = document.getElementById('genero');
const autor = document.getElementById('autor');
const container = document.getElementById('livros');
const total = document.getElementById('total-livros');
const btnLimpar = document.getElementById('btn-limpar');
const tituloResultados = document.getElementById('titulo-resultados');

let temporizador;
let versaoPesquisa = 0;
let ultimaPesquisaExterna = 0;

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
            genero.add(new Option(item.nome, item.id_genero));
        });

        autores.forEach(item => {
            autor.add(new Option(item.nome, item.id_autor));
        });

    } catch (erro) {
        document.getElementById('estado-filtros').textContent =
            'Erro ao carregar os filtros.';
    }
}

async function carregarLivros() {
    const versao = ++versaoPesquisa;
    const termo = pesquisa.value.trim();
    const temFiltros = Boolean(genero.value || autor.value);
    const recomendacoes = !termo && !temFiltros;

    tituloResultados.textContent = recomendacoes
        ? 'Recomendações de leitura'
        : 'Resultados da pesquisa';

    document.getElementById('estado-filtros').textContent =
        temFiltros
            ? 'Os filtros aplicam-se aos livros da nossa base de dados.'
            : '';

    total.textContent = 'A procurar livros...';
    container.replaceChildren();

    const parametros = new URLSearchParams();

    if (termo) parametros.set('pesquisa', termo);
    if (genero.value) parametros.set('genero', genero.value);
    if (autor.value) parametros.set('autor', autor.value);

    let locais = [];
    let externos = [];
    let pendentes = 0;

    const erros = [];
    const pedidos = [];

    function atualizar() {
        if (versao !== versaoPesquisa) return;

        mostrarResultados(locais, externos);

        const quantidade =
            container.querySelectorAll('.livro').length;

        if (pendentes > 0) {
            total.textContent = quantidade
                ? `${quantidade} livros encontrados · A procurar mais...`
                : 'A procurar livros...';

            return;
        }

        total.textContent = recomendacoes
            ? ''
            : `${quantidade} livros encontrados`;

        if (quantidade === 0) {
            mostrarMensagem(
                container,
                erros.length
                    ? erros.join(' ')
                    : 'Nenhum livro encontrado.'
            );
        } else if (erros.length) {
            total.textContent +=
                ' · Não foi possível carregar todos os resultados.';
        }
    }

    if (!recomendacoes) {
        pendentes++;

        pedidos.push(
            consultar(`/api/livros?${parametros}`)
                .then(dados => {
                    locais = dados;
                })
                .catch(() => {
                    erros.push('Erro ao carregar livros.');
                })
                .finally(() => {
                    pendentes--;
                    atualizar();
                })
        );
    }

    if (recomendacoes || (termo.length >= 2 && !temFiltros)) {
        pendentes++;

        pedidos.push(
            consultarExternos(
                recomendacoes ? consultaRecomendacoes : termo,
                versao
            )
                .then(dados => {
                    externos = dados;
                })
                .catch(erro => {
                    erros.push(erro.message);
                })
                .finally(() => {
                    pendentes--;
                    atualizar();
                })
        );
    }

    await Promise.all(pedidos);
}

function mostrarResultados(locais, externos) {
    const isbns = new Set(
        locais.map(livro => livro.isbn)
    );

    const livrosExternos = externos.filter(livro => {
        if (!livro.isbn) return false;
        if (isbns.has(livro.isbn)) return false;

        isbns.add(livro.isbn);

        return true;
    });

    const resultadosLocais =
        document.createDocumentFragment();

    const resultadosExternos =
        document.createDocumentFragment();

    if (locais.length) {
        mostrarLivros(
            resultadosLocais,
            locais,
            '',
            locais.length
        );
    }

    if (livrosExternos.length) {
        mostrarLivrosExternos(
            resultadosExternos,
            livrosExternos,
            ''
        );
    }

    container.replaceChildren(
        resultadosLocais,
        resultadosExternos
    );
}

async function consultarExternos(termo, versao) {
    const espera = 1000 - (
        Date.now() - ultimaPesquisaExterna
    );

    if (espera > 0) {
        await new Promise(resolve => setTimeout(resolve, espera));
    }

    if (versao !== versaoPesquisa) return [];

    ultimaPesquisaExterna = Date.now();

    return pesquisarOpenLibrary(termo);
}

pesquisa.addEventListener('input', () => {
    clearTimeout(temporizador);
    versaoPesquisa++;

    temporizador = setTimeout(carregarLivros, 350);
});

genero.addEventListener('change', () => {
    clearTimeout(temporizador);
    carregarLivros();
});

autor.addEventListener('change', () => {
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

window.addEventListener('pageshow', event => {
    if (event.persisted) {
        window.location.reload();
    }
});

carregarPagina();