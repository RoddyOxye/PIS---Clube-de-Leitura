const formCritica = document.getElementById('form-critica');
const textoCritica = document.getElementById('texto-critica');
const listaCriticas = document.getElementById('lista-criticas');
const estadoCriticas = document.getElementById('estado-criticas');
const btnPublicarCritica = document.getElementById('btn-publicar-critica');
const btnCancelarCritica = document.getElementById('btn-cancelar-critica');

let idUtilizadorCriticas;
let idLivroCriticas;
let importarLivroCritica;
let minhaCritica = null;
let ocupadoCriticas = false;

async function iniciarCriticas(
    idUtilizador,
    idLivro,
    isbn,
    importar
) {
    idUtilizadorCriticas = Number(idUtilizador);
    idLivroCriticas = idLivro;
    importarLivroCritica = importar;

    try {
        if (!idLivroCriticas && isbn) {
            const livros = await consultar(
                `/api/livros?pesquisa=${encodeURIComponent(isbn)}`
            );

            const existente = livros.find(
                livro => livro.isbn === isbn
            );

            if (existente) {
                idLivroCriticas = Number(existente.id_livro);
            }
        }

        await carregarCriticas();

    } catch (erro) {
        mostrarEstadoCriticas(
            'Não foi possível carregar as críticas.',
            true
        );
    }
}

async function carregarCriticas() {
    const criticas = idLivroCriticas
        ? await consultar(
            `/api/criticas?id_livro=${idLivroCriticas}`
        )
        : [];

    minhaCritica = criticas.find(critica =>
        Number(critica.id_utilizador) === idUtilizadorCriticas
    ) || null;

    atualizarClassificacao(criticas);
    apresentarCriticas(criticas);
    reporFormulario();

    mostrarEstadoCriticas('');
}

function criarEstrelas(classificacao) {
    const quantidade = Math.max(
        0,
        Math.min(5, Math.round(Number(classificacao) || 0))
    );

    return '★'.repeat(quantidade) +
        '☆'.repeat(5 - quantidade);
}

function atualizarClassificacao(criticas) {
    const total = criticas.length;

    const media = total
        ? criticas.reduce(
            (soma, critica) =>
                soma + Number(critica.classificacao),
            0
        ) / total
        : 0;

    const mediaFormatada = media.toFixed(1);

    document.getElementById('media-criticas').textContent =
        total ? mediaFormatada : '—';

    document.getElementById('estrelas-media').textContent =
        criarEstrelas(media);

    document.getElementById('total-criticas').textContent =
        total === 1 ? '1 crítica' : `${total} críticas`;

    document.getElementById('classificacao').textContent =
        total
            ? `★ ${mediaFormatada} / 5 · ${total} ${total === 1 ? 'crítica' : 'críticas'}`
            : 'Ainda sem avaliações dos membros';
}

function apresentarCriticas(criticas) {
    listaCriticas.replaceChildren();

    if (!criticas.length) {
        mostrarMensagem(
            listaCriticas,
            'Ainda não existem críticas para este livro.'
        );

        return;
    }

    criticas.forEach(critica => {
        const cartao = document.createElement('article');
        cartao.className = 'cartao-critica';

        const cabecalho = document.createElement('div');
        cabecalho.className = 'cabecalho-critica';

        const avatar = document.createElement('span');
        avatar.className = 'avatar-critica';
        avatar.textContent =
            (critica.nome || '?').charAt(0).toUpperCase();

        const informacao = document.createElement('div');
        informacao.className = 'informacao-critica';

        const nome = document.createElement('strong');
        nome.textContent = critica.nome;

        const data = document.createElement('p');
        data.className = 'data-critica';

        data.textContent = new Date(
            critica.data
        ).toLocaleDateString('pt-PT');

        informacao.append(nome, data);

        const estrelas = document.createElement('span');
        estrelas.className = 'estrelas-critica';
        estrelas.textContent = criarEstrelas(critica.classificacao);

        estrelas.setAttribute(
            'aria-label',
            `${critica.classificacao} de 5 estrelas`
        );

        cabecalho.append(
            avatar,
            informacao,
            estrelas
        );

        const texto = document.createElement('p');
        texto.className = 'texto-critica';
        texto.textContent = critica.texto;

        cartao.append(cabecalho, texto);

        if (Number(critica.id_utilizador) === idUtilizadorCriticas) {
            const acoes = document.createElement('div');
            acoes.className = 'acoes-critica';

            const btnEditar = document.createElement('button');
            btnEditar.type = 'button';
            btnEditar.textContent = 'Editar';

            btnEditar.addEventListener('click', () => {
                editarCritica(critica);
            });

            const btnEliminar = document.createElement('button');
            btnEliminar.type = 'button';
            btnEliminar.className = 'eliminar-critica';
            btnEliminar.textContent = 'Eliminar';

            btnEliminar.addEventListener('click', () => {
                eliminarCritica(critica.id_critica);
            });

            acoes.append(btnEditar, btnEliminar);
            cartao.appendChild(acoes);
        }

        listaCriticas.appendChild(cartao);
    });
}

function atualizarEstrelas() {
    const selecionada = Number(
        formCritica.querySelector(
            'input[name="classificacao"]:checked'
        )?.value || 0
    );

    formCritica.querySelectorAll('.estrela').forEach(estrela => {
        const valor = Number(
            estrela.querySelector('input').value
        );

        estrela.classList.toggle(
            'ativa',
            valor <= selecionada
        );
    });
}

function reporFormulario() {
    formCritica.reset();

    atualizarEstrelas();

    document.getElementById('titulo-form-critica').textContent =
        'Escreve a tua crítica';

    btnPublicarCritica.textContent = 'Publicar crítica';

    btnCancelarCritica.hidden = true;
    formCritica.hidden = Boolean(minhaCritica);
}

function editarCritica(critica) {
    if (ocupadoCriticas) return;

    textoCritica.value = critica.texto;

    formCritica.querySelectorAll(
        'input[name="classificacao"]'
    ).forEach(input => {
        input.checked =
            Number(input.value) === Number(critica.classificacao);
    });

    atualizarEstrelas();

    document.getElementById('titulo-form-critica').textContent =
        'Editar a tua crítica';

    btnPublicarCritica.textContent = 'Guardar alterações';

    btnCancelarCritica.hidden = false;
    formCritica.hidden = false;

    mostrarEstadoCriticas('');

    textoCritica.focus();
}

async function guardarCritica(event) {
    event.preventDefault();

    if (ocupadoCriticas) return;

    const classificacao = Number(
        formCritica.querySelector(
            'input[name="classificacao"]:checked'
        )?.value
    );

    const texto = textoCritica.value.trim();

    if (!Number.isInteger(classificacao) ||
        classificacao < 1 ||
        classificacao > 5) {

        mostrarEstadoCriticas(
            'Seleciona uma classificação entre 1 e 5 estrelas.',
            true
        );

        return;
    }

    if (!texto) {
        mostrarEstadoCriticas(
            'Escreve uma crítica antes de publicar.',
            true
        );

        return;
    }

    bloquearCriticas(true);

    mostrarEstadoCriticas('A guardar crítica...');

    try {
        let resposta;

        if (minhaCritica) {
            resposta = await enviarJSON(
                `/api/criticas/${minhaCritica.id_critica}`,
                'PATCH',
                { classificacao, texto }
            );

        } else {
            if (!idLivroCriticas) {
                idLivroCriticas = await importarLivroCritica();
            }

            resposta = await enviarJSON(
                '/api/criticas',
                'POST',
                {
                    id_livro: idLivroCriticas,
                    classificacao,
                    texto
                }
            );
        }

        if (resposta.status === 409) {
            await carregarCriticas();

            mostrarEstadoCriticas(
                'Já tens uma crítica para este livro. Podes editá-la.',
                true
            );

            return;
        }

        await lerResposta(resposta);

        await atualizarAposAlteracao(
            'Crítica guardada com sucesso!'
        );

    } catch (erro) {
        mostrarEstadoCriticas(erro.message, true);

    } finally {
        bloquearCriticas(false);
    }
}

async function eliminarCritica(id) {
    if (ocupadoCriticas) return;

    if (!window.confirm('Queres eliminar a tua crítica?')) {
        return;
    }

    bloquearCriticas(true);

    mostrarEstadoCriticas('A eliminar crítica...');

    try {
        const resposta = await pedidoAPI(
            `/api/criticas/${id}`,
            { method: 'DELETE' }
        );

        if (!resposta.ok) {
            await lerResposta(resposta);
        }

        await atualizarAposAlteracao(
            'Crítica eliminada com sucesso.'
        );

    } catch (erro) {
        mostrarEstadoCriticas(erro.message, true);

    } finally {
        bloquearCriticas(false);
    }
}

async function atualizarAposAlteracao(mensagem) {
    try {
        await carregarCriticas();

        mostrarEstadoCriticas(mensagem);

    } catch {
        formCritica.hidden = true;
        listaCriticas.replaceChildren();

        mostrarEstadoCriticas(
            'A alteração foi guardada. Atualiza a página para consultar as críticas.'
        );
    }
}

function bloquearCriticas(ocupado) {
    ocupadoCriticas = ocupado;

    formCritica.querySelectorAll(
        'input, textarea, button'
    ).forEach(elemento => {
        elemento.disabled = ocupado;
    });

    listaCriticas.querySelectorAll('button').forEach(botao => {
        botao.disabled = ocupado;
    });
}

function mostrarEstadoCriticas(mensagem, erro = false) {
    estadoCriticas.textContent = mensagem;
    estadoCriticas.classList.toggle('erro', erro);
}

formCritica.addEventListener(
    'change',
    atualizarEstrelas
);

formCritica.addEventListener(
    'submit',
    guardarCritica
);

btnCancelarCritica.addEventListener('click', () => {
    reporFormulario();
    mostrarEstadoCriticas('');
});