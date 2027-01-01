const btnListasLivro = document.getElementById('btn-listas-livro');
const modalListasLivro = document.getElementById('modal-listas-livro');
const opcoesListasLivro = document.getElementById('opcoes-listas-livro');
const estadoListasLivro = document.getElementById('estado-listas-livro');
const btnFecharListas = document.getElementById('btn-fechar-listas');
const btnConcluirListas = document.getElementById('btn-concluir-listas');

let aAdicionarLista = false;

function iniciarListasLivro() {
    btnListasLivro.disabled = false;
}

function mostrarMensagemListas(mensagem, erro = false) {
    estadoListasLivro.textContent = mensagem;
    estadoListasLivro.classList.toggle('erro', erro);
}

async function abrirListasLivro() {
    btnListasLivro.disabled = true;

    opcoesListasLivro.replaceChildren();

    mostrarMensagemListas('A carregar listas...');

    modalListasLivro.showModal();

    try {
        const listas = await consultar('/api/listas');

        if (listas.length === 0) {
            mostrarMensagemListas(
                'Ainda não tens listas de leitura. Cria uma para começares.'
            );

            return;
        }

        const listasComLivros = await Promise.all(
            listas.map(lista =>
                consultar(`/api/listas/${lista.id_lista}`)
            )
        );

        listasComLivros.forEach(lista => {
            const adicionado = lista.livros.some(livro =>
                Number(livro.id_livro) === idLivro ||
                (isbnLivro && livro.isbn === isbnLivro)
            );

            mostrarOpcaoLista(lista, adicionado);
        });

        mostrarMensagemListas('');

    } catch (erro) {
        mostrarMensagemListas(erro.message, true);

    } finally {
        btnListasLivro.disabled = false;
    }
}

function mostrarOpcaoLista(lista, adicionado) {
    const opcao = document.createElement('div');
    opcao.className = 'opcao-lista-livro';

    const nome = document.createElement('span');
    nome.className = 'nome-lista-livro';
    nome.textContent = lista.nome;

    const botao = document.createElement('button');
    botao.type = 'button';
    botao.className = 'btn-adicionar-lista';

    botao.dataset.adicionado = String(adicionado);

    botao.textContent = adicionado
        ? '✓ Adicionado'
        : 'Adicionar';

    botao.disabled = adicionado;

    botao.addEventListener('click', () => {
        adicionarLivroLista(lista.id_lista, botao);
    });

    opcao.append(nome, botao);

    opcoesListasLivro.appendChild(opcao);
}

function bloquearBotoesListas(bloquear) {
    const botoes = opcoesListasLivro.querySelectorAll(
        '.btn-adicionar-lista'
    );

    botoes.forEach(botao => {
        botao.disabled =
            bloquear || botao.dataset.adicionado === 'true';
    });
}

async function adicionarLivroLista(idLista, botao) {
    if (aAdicionarLista) return;

    aAdicionarLista = true;
    btnListasLivro.disabled = true;

    bloquearBotoesListas(true);

    botao.textContent = 'A adicionar...';

    mostrarMensagemListas('');

    try {
        const id = await importarLivro();

        const resposta = await enviarJSON(
            `/api/listas/${idLista}/livros`,
            'POST',
            { id_livro: id }
        );

        if (resposta.status === 409) {
            mostrarMensagemListas(
                'Este livro já estava nesta lista.'
            );

        } else {
            await lerResposta(resposta);

            mostrarMensagemListas(
                'Livro adicionado à lista com sucesso!'
            );
        }

        botao.dataset.adicionado = 'true';
        botao.textContent = '✓ Adicionado';

    } catch (erro) {
        botao.textContent = 'Adicionar';

        mostrarMensagemListas(erro.message, true);

    } finally {
        aAdicionarLista = false;
        btnListasLivro.disabled = false;

        bloquearBotoesListas(false);
    }
}

function fecharListasLivro() {
    modalListasLivro.close();
}

btnListasLivro.addEventListener(
    'click',
    abrirListasLivro
);

btnFecharListas.addEventListener(
    'click',
    fecharListasLivro
);

btnConcluirListas.addEventListener(
    'click',
    fecharListasLivro
);