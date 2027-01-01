const selectEstado = document.getElementById('estado-leitura');

const controlosBiblioteca =
    document.getElementById('controlos-biblioteca');

const btnRemover =
    document.getElementById('btn-remover-biblioteca');

const estadoBiblioteca =
    document.getElementById('estado-biblioteca');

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

            if (!Number.isSafeInteger(id) ||
                id < 1 || id > 4294967295) {
                throw new Error('ID inválido.');
            }

            idLivro = id;

            await Promise.all([
                consultar(`/api/livros/${id}`)
                    .then(livro => {
                        isbnLivro = livro.isbn;
                        mostrarDetalhes(livro, false);
                    }),

                carregarEstadoBiblioteca()
            ]);
        }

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

    const generos = (livro.generos || []).map(genero =>
        typeof genero === 'string' ? genero : genero.nome
    );

    document.getElementById('generos').textContent =
        generos.join(' · ');

    mostrarCampo('ano', livro.ano_publicacao);
    mostrarCampo('paginas', livro.numero_paginas);
    mostrarCampo('isbn', livro.isbn);

    document.querySelector('#campo-ano span').textContent =
        externo ? 'Primeira publicação' : 'Ano de publicação';

    document.getElementById('classificacao').textContent =
        livro.classificacao_media != null
            ? `★ ${Number(livro.classificacao_media).toFixed(1)} / 5`
            : 'Ainda sem avaliações dos membros';

    document.getElementById('sinopse').textContent =
        livro.sinopse || '';

    document.getElementById('seccao-sinopse').hidden =
        !livro.sinopse;

    document.getElementById('estado-detalhes').textContent = '';

    document.getElementById('estado').hidden = true;
    document.getElementById('conteudo').hidden = false;

    document.title = `${livro.titulo} | Clube de Leitura`;
}

// Biblioteca pessoal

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

        estadoBiblioteca.textContent = estadoLeitura
            ? 'Este livro está na tua biblioteca.'
            : 'Escolhe um estado para adicionar o livro.';

        controlosBiblioteca.disabled = false;

    } catch (erro) {
        estadoBiblioteca.textContent =
            'Erro ao consultar a biblioteca. Atualiza a página.';
    }
}

function atualizarControlosBiblioteca() {
    selectEstado.value = estadoLeitura;
    btnRemover.hidden = !estadoLeitura;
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
            dados.mensagem || 'Não foi possível realizar a operação.'
        );
    }

    return dados;
}

async function importarLivro() {
    if (idLivro !== null) {
        return idLivro;
    }

    const resposta = await enviarJSON(
        '/api/openlibrary/importar',
        'POST',
        { isbn: isbnLivro }
    );

    const dados = await lerResposta(resposta);
    const id = Number(dados.id_livro);

    if (!Number.isSafeInteger(id) ||
        id < 1 || id > 4294967295) {
        throw new Error('ID do livro inválido.');
    }

    idLivro = id;

    return idLivro;
}

async function guardarEstadoLeitura() {
    const novoEstado = selectEstado.value;

    if (!novoEstado || novoEstado === estadoLeitura) {
        return;
    }

    controlosBiblioteca.disabled = true;

    estadoBiblioteca.textContent = 'A guardar...';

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

        estadoBiblioteca.textContent =
            'Estado de leitura guardado com sucesso!';

    } catch (erro) {
        estadoBiblioteca.textContent = erro.message;

    } finally {
        atualizarControlosBiblioteca();
        controlosBiblioteca.disabled = false;
    }
}

async function removerDaBiblioteca() {
    if (!idLivro || !estadoLeitura) {
        return;
    }

    controlosBiblioteca.disabled = true;

    estadoBiblioteca.textContent = 'A remover livro...';

    try {
        const resposta = await pedidoAPI(
            `/api/biblioteca/${idLivro}`,
            { method: 'DELETE' }
        );

        if (!resposta.ok && resposta.status !== 404) {
            await lerResposta(resposta);
        }

        estadoLeitura = '';

        estadoBiblioteca.textContent =
            'Livro removido da biblioteca.';

    } catch (erro) {
        estadoBiblioteca.textContent = erro.message;

    } finally {
        atualizarControlosBiblioteca();
        controlosBiblioteca.disabled = false;
    }
}

// Eventos

selectEstado.addEventListener(
    'change',
    guardarEstadoLeitura
);

btnRemover.addEventListener(
    'click',
    removerDaBiblioteca
);

window.addEventListener('pageshow', event => {
    if (event.persisted) {
        window.location.reload();
    }
});

carregarPagina();