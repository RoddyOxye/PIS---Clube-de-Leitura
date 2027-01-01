const container = document.getElementById('livros');
const pesquisa = document.getElementById('pesquisa');
const total = document.getElementById('total-resultados');

const separadores =
    document.querySelectorAll('.separador');

const estadosLeitura = {
    quero_ler: 'Quero ler',
    a_ler: 'A ler',
    lido: 'Lido'
};

let livrosBiblioteca = [];
let estadoSelecionado = '';
let bibliotecaCarregada = false;

async function carregarPagina() {
    const estado = document.getElementById('estado');

    try {
        const utilizador = await verificarSessao();

        carregarHeader(utilizador);

        estado.hidden = true;
        document.getElementById('conteudo').hidden = false;

        await carregarLivros();

    } catch (erro) {
        estado.hidden = false;
        estado.textContent = erro.message;
    }
}

async function carregarLivros() {
    total.textContent = 'A carregar biblioteca...';

    try {
        livrosBiblioteca = await consultar('/api/biblioteca');

        bibliotecaCarregada = true;

        atualizarContadores();
        apresentarLivros();

    } catch (erro) {
        total.textContent = '';

        mostrarMensagem(
            container,
            'Não foi possível carregar a biblioteca.'
        );
    }
}

function atualizarContadores() {
    document.getElementById('total-todos').textContent =
        livrosBiblioteca.length;

    document.getElementById('total-quero-ler').textContent =
        livrosBiblioteca.filter(
            livro => livro.estado === 'quero_ler'
        ).length;

    document.getElementById('total-a-ler').textContent =
        livrosBiblioteca.filter(
            livro => livro.estado === 'a_ler'
        ).length;

    document.getElementById('total-lidos').textContent =
        livrosBiblioteca.filter(
            livro => livro.estado === 'lido'
        ).length;
}

function normalizar(texto) {
    return texto
        .normalize('NFD')
        .replace(/\p{Diacritic}/gu, '')
        .toLowerCase()
        .trim();
}

function apresentarLivros() {
    if (!bibliotecaCarregada) return;

    const termo = normalizar(pesquisa.value);
    const isbnPesquisa = termo.replace(/[\s-]/g, '');

    const livros = livrosBiblioteca.filter(livro => {
        const correspondeEstado =
            !estadoSelecionado ||
            livro.estado === estadoSelecionado;

        const correspondePesquisa =
            !termo ||
            normalizar(livro.titulo).includes(termo) ||
            (/^\d+$/.test(isbnPesquisa) &&
                livro.isbn.includes(isbnPesquisa));

        return correspondeEstado && correspondePesquisa;
    });

    total.textContent = livros.length === 1
        ? '1 livro'
        : `${livros.length} livros`;

    container.replaceChildren();

    if (livros.length === 0) {
        mostrarMensagem(
            container,
            obterMensagemVazia()
        );

        return;
    }

    livros.forEach(livro => {
        const cartao = criarCartaoLivro(livro);

        const estado = document.createElement('span');

        estado.className = 'estado-livro';

        if (estadosLeitura[livro.estado]) {
            estado.classList.add(livro.estado);
        }

        estado.textContent =
            estadosLeitura[livro.estado] || livro.estado;

        const link = document.createElement('a');

        link.className = 'acao-livro';
        link.href = `livro.html?id=${livro.id_livro}`;
        link.textContent = 'Ver livro';

        cartao.append(estado, link);

        container.appendChild(cartao);
    });
}

function obterMensagemVazia() {
    if (pesquisa.value.trim()) {
        return 'Nenhum livro corresponde à tua pesquisa.';
    }

    if (estadoSelecionado === 'quero_ler') {
        return 'Ainda não tens livros que queiras ler.';
    }

    if (estadoSelecionado === 'a_ler') {
        return 'Ainda não estás a ler nenhum livro.';
    }

    if (estadoSelecionado === 'lido') {
        return 'Ainda não marcaste nenhum livro como lido.';
    }

    return 'A tua biblioteca ainda está vazia. Explora novos livros!';
}

separadores.forEach(separador => {
    separador.addEventListener('click', () => {
        estadoSelecionado = separador.dataset.estado;

        separadores.forEach(item => {
            const ativo = item === separador;

            item.classList.toggle('ativo', ativo);

            item.setAttribute(
                'aria-pressed',
                String(ativo)
            );
        });

        apresentarLivros();
    });
});

pesquisa.addEventListener('input', apresentarLivros);

window.addEventListener('pageshow', event => {
    if (event.persisted) {
        window.location.reload();
    }
});

carregarPagina();