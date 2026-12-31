const form = document.getElementById('form-filtros');
const pesquisa = document.getElementById('pesquisa');
const genero = document.getElementById('genero');
const autor = document.getElementById('autor');
const container = document.getElementById('livros');
const containerExterno = document.getElementById('livros-externos');
const total = document.getElementById('total-livros');
const estadoExterno = document.getElementById('estado-externo');
const seccaoExterna = document.getElementById('seccao-externa');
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

    const parametros = new URLSearchParams();

    if (termo) parametros.set('pesquisa', termo);
    if (genero.value) parametros.set('genero', genero.value);
    if (autor.value) parametros.set('autor', autor.value);

    const temFiltros = Boolean(genero.value || autor.value);

    seccaoExterna.hidden = true;
    containerExterno.replaceChildren();

    total.textContent = 'A carregar livros...';

    if (!termo && !temFiltros) {
        tituloResultados.textContent = 'Recomendações de leitura';

        try {
            const livros = await consultarExternos(
                consultaRecomendacoes, versao
            );

            if (versao !== versaoPesquisa) return;

            total.textContent = '';

            mostrarLivrosExternos(
                container,
                livros,
                'Não existem recomendações disponíveis.'
            );

        } catch (erro) {
            if (versao !== versaoPesquisa) return;

            total.textContent = '';
            mostrarMensagem(container, erro.message);
        }

        return;
    }

    tituloResultados.textContent = 'No nosso catálogo';

    let livros = [];

    try {
        livros = await consultar(`/api/livros?${parametros}`);

        if (versao !== versaoPesquisa) return;

        total.textContent = `${livros.length} livro(s) encontrado(s)`;

        mostrarLivros(
            container,
            livros,
            'Nenhum livro encontrado no catálogo.',
            livros.length
        );

    } catch (erro) {
        if (versao !== versaoPesquisa) return;

        total.textContent = '';

        mostrarMensagem(container, 'Erro ao carregar livros.');
    }

    if (termo.length >= 2 && !temFiltros) {
        await carregarLivrosExternos(
            termo, livros, versao
        );
    }
}

async function consultarExternos(termo, versao) {
    const espera = 1100 - (
        Date.now() - ultimaPesquisaExterna
    );

    if (espera > 0) {
        await new Promise(resolve => setTimeout(resolve, espera));
    }

    if (versao !== versaoPesquisa) return [];

    ultimaPesquisaExterna = Date.now();

    return pesquisarOpenLibrary(termo);
}

async function carregarLivrosExternos(
    termo, livrosLocais, versao
) {
    seccaoExterna.hidden = false;

    estadoExterno.textContent = 'A pesquisar na Open Library...';

    try {
        const dados = await consultarExternos(termo, versao);

        if (versao !== versaoPesquisa) return;

        const isbns = new Set(
            livrosLocais.map(livro => livro.isbn)
        );

        const externos = dados.filter(livro => {
            if (!livro.isbn) return true;

            if (isbns.has(livro.isbn)) {
                return false;
            }

            isbns.add(livro.isbn);

            return true;
        });

        estadoExterno.textContent =
            `${externos.length} resultado(s) adicional(is)`;

        mostrarLivrosExternos(
            containerExterno,
            externos,
            'Não existem resultados adicionais.'
        );

    } catch (erro) {
        if (versao === versaoPesquisa) {
            estadoExterno.textContent = erro.message;
        }
    }
}

pesquisa.addEventListener('input', () => {
    clearTimeout(temporizador);
    versaoPesquisa++;

    temporizador = setTimeout(carregarLivros, 1200);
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