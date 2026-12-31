const form = document.getElementById('form-filtros');
const pesquisa = document.getElementById('pesquisa');
const genero = document.getElementById('genero');
const autor = document.getElementById('autor');
const container = document.getElementById('livros');
const containerExterno = document.getElementById('livros-externos');
const total = document.getElementById('total-livros');
const estadoExterno = document.getElementById('estado-externo');
const seccaoExterna = document.getElementById('seccao-externa');
const btnPesquisar = document.getElementById('btn-pesquisar');
const btnLimpar = document.getElementById('btn-limpar');

let ultimaPesquisaExterna = 0;
let aImportar = false;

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
    const termo = pesquisa.value.trim();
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

    const pesquisarExternos =
        termo.length >= 2 && !genero.value && !autor.value;

    btnPesquisar.disabled = true;
    btnLimpar.disabled = true;

    total.textContent = 'A carregar livros...';

    seccaoExterna.hidden = true;
    containerExterno.replaceChildren();

    let livros = [];

    try {
        livros = await consultar(`/api/livros?${parametros}`);

        total.textContent = livros.length === 1
            ? '1 livro encontrado'
            : `${livros.length} livros encontrados`;

        mostrarLivros(
            container,
            livros,
            'Nenhum livro encontrado no catálogo.',
            livros.length
        );

    } catch (erro) {
        total.textContent = '';

        mostrarMensagem(container, 'Erro ao carregar livros.');
    }

    if (pesquisarExternos) {
        await carregarLivrosExternos(termo, livros);
    }

    btnPesquisar.disabled = false;
    btnLimpar.disabled = false;
}

async function carregarLivrosExternos(termo, livrosLocais) {
    seccaoExterna.hidden = false;

    estadoExterno.textContent = 'A pesquisar na Open Library...';

    try {
        const parametros = new URLSearchParams({
            pesquisa: termo
        });

        ultimaPesquisaExterna = Date.now();

        const resposta = await pedidoAPI(
            `/api/openlibrary?${parametros}`
        );

        const dados = await resposta.json();

        if (!resposta.ok) {
            throw new Error(dados.mensagem);
        }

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

        mostrarLivrosExternos(externos);

    } catch (erro) {
        estadoExterno.textContent = erro.message;
    }
}

function mostrarLivrosExternos(livros) {
    containerExterno.replaceChildren();

    if (livros.length === 0) {
        mostrarMensagem(
            containerExterno,
            'Não existem resultados adicionais.'
        );
        return;
    }

    livros.forEach(livro => {
        const cartao = criarCartaoLivro(livro);

        const autores = document.createElement('p');

        autores.textContent = livro.autores.length
            ? livro.autores.join(', ')
            : 'Autor desconhecido';

        cartao.appendChild(autores);

        if (livro.isbn) {
            const botao = document.createElement('button');

            botao.className = 'acao-livro';
            botao.textContent = 'Ver livro';

            botao.addEventListener('click', () => {
                abrirLivroExterno(livro.isbn, botao);
            });

            cartao.appendChild(botao);

        } else {
            const aviso = document.createElement('p');
            aviso.textContent = 'Sem ISBN-13 disponível.';

            cartao.appendChild(aviso);
        }

        containerExterno.appendChild(cartao);
    });
}

async function abrirLivroExterno(isbn, botao) {
    if (aImportar) return;

    aImportar = true;

    botao.disabled = true;
    botao.textContent = 'A carregar...';

    estadoExterno.textContent = '';

    try {
        const espera = 1000 - (
            Date.now() - ultimaPesquisaExterna
        );

        if (espera > 0) {
            await new Promise(resolve =>
                setTimeout(resolve, espera + 100)
            );
        }

        const resposta = await pedidoAPI('/api/openlibrary/importar', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ isbn })
        });

        const dados = await resposta.json();

        if (!resposta.ok) {
            throw new Error(dados.mensagem);
        }

        window.location.href = `livro.html?id=${dados.id_livro}`;

    } catch (erro) {
        estadoExterno.textContent = erro.message;

        botao.disabled = false;
        botao.textContent = 'Ver livro';

    } finally {
        aImportar = false;
    }
}

form.addEventListener('submit', (event) => {
    event.preventDefault();

    if (!btnPesquisar.disabled) {
        carregarLivros();
    }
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