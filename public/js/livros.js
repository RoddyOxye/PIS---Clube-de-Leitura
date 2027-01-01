const form = document.getElementById('form-filtros');
const pesquisa = document.getElementById('pesquisa');
const genero = document.getElementById('genero');
const autor = document.getElementById('autor');
const container = document.getElementById('livros');
const total = document.getElementById('total-livros');
const btnLimpar = document.getElementById('btn-limpar');
const btnMais = document.getElementById('btn-mais');
const tituloResultados = document.getElementById('titulo-resultados');

let temporizador;
let pesquisaAtual = null;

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
    const termo = pesquisa.value.trim();
    const temFiltros = Boolean(genero.value || autor.value);
    const recomendacoes = !termo && !temFiltros;

    const estado = {
        termo: recomendacoes ? consultaRecomendacoes : termo,
        recomendacoes,
        locais: [],
        externos: [],
        pagina: 0,
        temMais: recomendacoes || (termo.length >= 2 && !temFiltros),
        ocupado: false,
        pendentes: 0,
        erros: []
    };

    pesquisaAtual = estado;

    container.replaceChildren();

    btnMais.hidden = true;
    total.textContent = 'A procurar livros...';

    tituloResultados.textContent = recomendacoes
        ? 'Recomendações de leitura'
        : 'Resultados da pesquisa';

    document.getElementById('estado-filtros').textContent =
        temFiltros
            ? 'Os filtros aplicam-se aos livros da nossa base de dados.'
            : '';

    const parametros = new URLSearchParams();

    if (termo) parametros.set('pesquisa', termo);
    if (genero.value) parametros.set('genero', genero.value);
    if (autor.value) parametros.set('autor', autor.value);

    const pedidos = [];

    if (!recomendacoes) {
        estado.pendentes++;

        pedidos.push(
            consultar(`/api/livros?${parametros}`)
                .then(livros => {
                    estado.locais = livros;
                })
                .catch(() => {
                    estado.erros.push('Erro ao carregar livros.');
                })
                .finally(() => {
                    estado.pendentes--;
                    mostrarResultados(estado);
                })
        );
    }

    if (estado.temMais) {
        estado.pendentes++;

        pedidos.push(
            pesquisarOpenLibrary(estado.termo, 1)
                .then(dados => {
                    estado.externos = dados.livros;
                    estado.pagina = 1;
                    estado.temMais = dados.temMais;
                })
                .catch(erro => {
                    estado.erros.push(erro.message);
                })
                .finally(() => {
                    estado.pendentes--;
                    mostrarResultados(estado);
                })
        );
    }

    await Promise.all(pedidos);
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

        if (livro.id_openlibrary &&
            obras.has(livro.id_openlibrary)) {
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
    if (estado !== pesquisaAtual) return;

    const externos = filtrarExternos(
        estado.locais,
        estado.externos
    );

    const fragmentoLocal = document.createDocumentFragment();
    const fragmentoExterno = document.createDocumentFragment();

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
            ''
        );
    }

    container.replaceChildren(
        fragmentoLocal,
        fragmentoExterno
    );

    atualizarEstado(estado);
}

function atualizarEstado(estado) {
    if (estado !== pesquisaAtual) return;

    const quantidade =
        container.querySelectorAll('.livro').length;

    total.textContent = `${quantidade} livros apresentados`;

    if (estado.pendentes > 0) {
        total.textContent = quantidade
            ? `${quantidade} livros apresentados · A procurar mais...`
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

    btnMais.hidden =
        !estado.temMais || estado.pendentes > 0;

    btnMais.disabled = estado.ocupado;

    btnMais.textContent = estado.ocupado
        ? 'A carregar...'
        : 'Carregar mais livros';
}

async function carregarMais() {
    const estado = pesquisaAtual;

    if (!estado || estado.ocupado ||
        !estado.temMais || estado.pendentes > 0) {
        return;
    }

    estado.ocupado = true;
    estado.erros = [];

    atualizarEstado(estado);

    try {
        const proximaPagina = estado.pagina + 1;

        const dados = await pesquisarOpenLibrary(
            estado.termo,
            proximaPagina
        );

        if (estado !== pesquisaAtual) return;

        const anteriores = filtrarExternos(
            estado.locais,
            estado.externos
        );

        const todos = filtrarExternos(
            estado.locais,
            [...estado.externos, ...dados.livros]
        );

        const novos = todos.slice(anteriores.length);

        estado.externos = todos;
        estado.pagina = proximaPagina;
        estado.temMais = dados.temMais;

        if (novos.length) {
            container.querySelector('.mensagem-vazia')?.remove();

            const fragmento = document.createDocumentFragment();

            mostrarLivrosExternos(fragmento, novos, '');

            container.appendChild(fragmento);
        }

    } catch (erro) {
        estado.erros.push(erro.message);

    } finally {
        estado.ocupado = false;

        atualizarEstado(estado);
    }
}

pesquisa.addEventListener('input', () => {
    clearTimeout(temporizador);

    pesquisaAtual = null;
    btnMais.hidden = true;

    total.textContent = 'A procurar livros...';

    temporizador = setTimeout(carregarLivros, 300);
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

btnMais.addEventListener('click', carregarMais);

window.addEventListener('pageshow', event => {
    if (event.persisted) {
        window.location.reload();
    }
});

carregarPagina();