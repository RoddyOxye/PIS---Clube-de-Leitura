const form = document.getElementById('form-filtros');
const pesquisa = document.getElementById('pesquisa');
const genero = document.getElementById('genero');
const autor = document.getElementById('autor');
const container = document.getElementById('livros');
const total = document.getElementById('total-livros');
const btnPesquisar = document.getElementById('btn-pesquisar');
const btnLimpar = document.getElementById('btn-limpar');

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
    const parametros = new URLSearchParams();

    if (pesquisa.value.trim()) {
        parametros.set('pesquisa', pesquisa.value.trim());
    }

    if (genero.value) {
        parametros.set('genero', genero.value);
    }

    if (autor.value) {
        parametros.set('autor', autor.value);
    }

    btnPesquisar.disabled = true;
    btnLimpar.disabled = true;

    total.textContent = 'A carregar livros...';

    try {
        const livros = await consultar(
            `/api/livros?${parametros.toString()}`
        );

        total.textContent = livros.length === 1
            ? '1 livro encontrado'
            : `${livros.length} livros encontrados`;

        mostrarLivros(
            container,
            livros,
            'Nenhum livro encontrado.',
            livros.length
        );

    } catch (erro) {
        total.textContent = '';

        mostrarMensagem(container, 'Erro ao carregar livros.');

    } finally {
        btnPesquisar.disabled = false;
        btnLimpar.disabled = false;
    }
}

form.addEventListener('submit', (event) => {
    event.preventDefault();
    carregarLivros();
});

btnLimpar.addEventListener('click', () => {
    form.reset();
    carregarLivros();
});

window.addEventListener('pageshow', (event) => {
    if (event.persisted) {
        window.location.reload();
    }
});

carregarPagina();