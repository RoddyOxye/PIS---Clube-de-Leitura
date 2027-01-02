const recursos = {
    livros: {
        singular: 'livro',
        plural: 'livros',
        id: 'id_livro',
        campo: 'titulo',
        maxLength: 255
    },
    autores: {
        singular: 'autor',
        plural: 'autores',
        id: 'id_autor',
        campo: 'nome',
        maxLength: 150
    },
    generos: {
        singular: 'género',
        plural: 'géneros',
        id: 'id_genero',
        campo: 'nome',
        maxLength: 100
    }
};

const dadosAdmin = {
    livros: [],
    autores: [],
    generos: []
};

const estado = document.getElementById('estado');
const conteudo = document.getElementById('conteudo');
const pesquisa = document.getElementById('pesquisa');
const tabela = document.getElementById('registos');
const mensagemAdmin = document.getElementById('mensagem-admin');
const mensagemModal = document.getElementById('mensagem-modal');
const modal = document.getElementById('modal-admin');
const form = document.getElementById('form-admin');
const camposForm = document.getElementById('campos-form');
const camposLivro = document.getElementById('campos-livro');
const nome = document.getElementById('nome');
const isbn = document.getElementById('isbn');
const ano = document.getElementById('ano');
const paginas = document.getElementById('paginas');
const capa = document.getElementById('capa');
const sinopse = document.getElementById('sinopse');
const opcoesAutores = document.getElementById('opcoes-autores');
const opcoesGeneros = document.getElementById('opcoes-generos');
const pesquisaAutores = document.getElementById('pesquisa-autores');
const pesquisaGeneros = document.getElementById('pesquisa-generos');
const btnNovo = document.getElementById('btn-novo');
const btnFechar = document.getElementById('btn-fechar');
const btnCancelar = document.getElementById('btn-cancelar');
const btnAnterior = document.getElementById('btn-anterior');
const btnSeguinte = document.getElementById('btn-seguinte');

let recursoAtual = 'livros';
let registoAtual = null;
let paginaAtual = 1;
let ocupado = false;

const registosPorPagina = 15;

async function carregarPagina() {
    try {
        const utilizador = await verificarSessao();

        carregarHeader(utilizador);

        if (utilizador.perfil !== 'administrador') {
            estado.textContent = 'Não tens permissão para aceder a esta página.';
            return;
        }

        await carregarDados();

        mostrarSeccao();

        estado.hidden = true;
        conteudo.hidden = false;

    } catch (erro) {
        estado.textContent = erro.message;
    }
}

async function apiAdmin(url, metodo = 'GET', dados) {
    const opcoes = {
        method: metodo
    };

    if (dados !== undefined) {
        opcoes.headers = {
            'Content-Type': 'application/json'
        };

        opcoes.body = JSON.stringify(dados);
    }

    const resposta = await pedidoAPI(url, opcoes);

    const resultado = resposta.status === 204
        ? null
        : await resposta.json();

    if (!resposta.ok) {
        throw new Error(
            resultado?.mensagem || 'Não foi possível concluir a operação.'
        );
    }

    return resultado;
}

async function carregarDados() {
    const [livros, autores, generos] = await Promise.all([
        apiAdmin('/api/livros'),
        apiAdmin('/api/autores'),
        apiAdmin('/api/generos')
    ]);

    dadosAdmin.livros = livros;
    dadosAdmin.autores = autores;
    dadosAdmin.generos = generos;

    Object.keys(recursos).forEach(recurso => {
        document.getElementById(`total-${recurso}`).textContent =
            dadosAdmin[recurso].length;
    });
}

async function atualizarDados() {
    try {
        await carregarDados();
        apresentarRegistos();

    } catch (erro) {
        mostrarMensagem(
            mensagemAdmin,
            'A operação foi concluída, mas não foi possível atualizar a lista. Atualiza a página.',
            true
        );
    }
}

function mostrarSeccao() {
    const recurso = recursos[recursoAtual];
    const mostrarLivros = recursoAtual === 'livros';

    document.getElementById('titulo-seccao').textContent =
        `Gestão de ${recurso.plural}`;

    btnNovo.textContent = `+ Novo ${recurso.singular}`;

    pesquisa.placeholder = `Pesquisar ${recurso.plural}...`;

    document.getElementById('coluna-nome').textContent =
        mostrarLivros ? 'Título' : 'Nome';

    document.getElementById('coluna-isbn').hidden = !mostrarLivros;
    document.getElementById('coluna-ano').hidden = !mostrarLivros;

    document.querySelectorAll('.separador').forEach(botao => {
        const ativo = botao.dataset.recurso === recursoAtual;

        botao.classList.toggle('ativo', ativo);
        botao.setAttribute('aria-pressed', String(ativo));
    });

    apresentarRegistos();
}

function normalizar(texto) {
    return String(texto ?? '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase();
}

function apresentarRegistos() {
    const recurso = recursos[recursoAtual];
    const termo = normalizar(pesquisa.value.trim());

    const registos = dadosAdmin[recursoAtual].filter(registo => {
        const texto = [
            registo[recurso.id],
            registo[recurso.campo],
            registo.isbn
        ].join(' ');

        return normalizar(texto).includes(termo);
    });

    const totalPaginas = Math.max(
        1,
        Math.ceil(registos.length / registosPorPagina)
    );

    paginaAtual = Math.min(paginaAtual, totalPaginas);

    const inicio = (paginaAtual - 1) * registosPorPagina;

    const resultados = registos.slice(
        inicio,
        inicio + registosPorPagina
    );

    tabela.replaceChildren();

    document.getElementById('total-resultados').textContent =
        registos.length === 1
            ? '1 registo'
            : `${registos.length} registos`;

    if (resultados.length === 0) {
        const linha = document.createElement('tr');
        const celula = document.createElement('td');

        celula.colSpan = recursoAtual === 'livros' ? 5 : 3;
        celula.className = 'sem-registos';
        celula.textContent = 'Não foram encontrados resultados.';

        linha.appendChild(celula);
        tabela.appendChild(linha);

    } else {
        resultados.forEach(registo => {
            tabela.appendChild(criarLinha(registo));
        });
    }

    document.getElementById('paginacao').hidden =
        totalPaginas <= 1;

    document.getElementById('pagina-atual').textContent =
        `Página ${paginaAtual} de ${totalPaginas}`;

    btnAnterior.disabled = paginaAtual <= 1;
    btnSeguinte.disabled = paginaAtual >= totalPaginas;
}

function criarCelula(texto, classe = '') {
    const celula = document.createElement('td');

    celula.textContent = texto ?? '—';

    if (classe) {
        celula.className = classe;
    }

    return celula;
}

function criarLinha(registo) {
    const recurso = recursos[recursoAtual];
    const linha = document.createElement('tr');

    linha.appendChild(
        criarCelula(registo[recurso.id])
    );

    linha.appendChild(
        criarCelula(registo[recurso.campo], 'titulo-registo')
    );

    if (recursoAtual === 'livros') {
        linha.appendChild(criarCelula(registo.isbn));
        linha.appendChild(criarCelula(registo.ano_publicacao));
    }

    const celulaAcoes = document.createElement('td');

    const acoes = document.createElement('div');
    acoes.className = 'acoes-registo';

    const btnEditar = document.createElement('button');

    btnEditar.type = 'button';
    btnEditar.className = 'btn-editar';
    btnEditar.textContent = 'Editar';

    btnEditar.addEventListener('click', () => {
        abrirFormulario(registo);
    });

    const btnApagar = document.createElement('button');

    btnApagar.type = 'button';
    btnApagar.className = 'btn-apagar';
    btnApagar.textContent = 'Eliminar';

    btnApagar.addEventListener('click', () => {
        apagarRegisto(registo);
    });

    acoes.append(btnEditar, btnApagar);
    celulaAcoes.appendChild(acoes);
    linha.appendChild(celulaAcoes);

    return linha;
}

function criarOpcoes(container, registos, campoId, selecionados = []) {
    container.replaceChildren();

    const ids = new Set(
        selecionados.map(registo => Number(registo[campoId]))
    );

    if (registos.length === 0) {
        const texto = document.createElement('p');

        texto.textContent =
            'Ainda não existem opções. Cria primeiro um registo.';

        container.appendChild(texto);
        return;
    }

    registos.forEach(registo => {
        const label = document.createElement('label');
        label.className = 'opcao-admin';

        const checkbox = document.createElement('input');

        checkbox.type = 'checkbox';
        checkbox.value = registo[campoId];
        checkbox.checked = ids.has(Number(registo[campoId]));

        const texto = document.createElement('span');
        texto.textContent = registo.nome;

        label.append(checkbox, texto);
        container.appendChild(label);
    });
}

function filtrarOpcoes(container, termo) {
    container.querySelectorAll('.opcao-admin').forEach(opcao => {
        opcao.hidden = !normalizar(opcao.textContent)
            .includes(normalizar(termo));
    });
}

function obterSelecionados(container) {
    return Array.from(
        container.querySelectorAll('input:checked')
    ).map(input => Number(input.value));
}

async function abrirFormulario(registo = null) {
    if (ocupado) return;

    ocupado = true;
    btnNovo.disabled = true;

    mostrarMensagem(mensagemAdmin, '');
    mostrarMensagem(mensagemModal, '');

    try {
        const recurso = recursos[recursoAtual];
        const eLivro = recursoAtual === 'livros';

        registoAtual = registo;

        form.reset();

        camposLivro.hidden = !eLivro;
        camposLivro.disabled = !eLivro;

        nome.maxLength = recurso.maxLength;

        document.getElementById('label-nome').textContent =
            eLivro ? 'Título' : 'Nome';

        document.getElementById('titulo-modal').textContent =
            registo
                ? `Editar ${recurso.singular}`
                : `Novo ${recurso.singular}`;

        if (eLivro && registo) {
            registoAtual = await apiAdmin(
                `/api/livros/${registo.id_livro}`
            );
        }

        if (registoAtual) {
            nome.value = registoAtual[recurso.campo];
        }

        if (eLivro) {
            isbn.value = registoAtual?.isbn ?? '';
            ano.value = registoAtual?.ano_publicacao ?? '';
            paginas.value = registoAtual?.numero_paginas ?? '';
            capa.value = registoAtual?.capa_url ?? '';
            sinopse.value = registoAtual?.sinopse ?? '';

            criarOpcoes(
                opcoesAutores,
                dadosAdmin.autores,
                'id_autor',
                registoAtual?.autores ?? []
            );

            criarOpcoes(
                opcoesGeneros,
                dadosAdmin.generos,
                'id_genero',
                registoAtual?.generos ?? []
            );
        }

        modal.showModal();
        nome.focus();

    } catch (erro) {
        mostrarMensagem(
            mensagemAdmin,
            erro.message,
            true
        );

    } finally {
        ocupado = false;
        btnNovo.disabled = false;
    }
}

function fecharModal() {
    if (!ocupado) {
        modal.close();
    }
}

function obterDados() {
    const valorNome = nome.value.trim();

    if (!valorNome) {
        throw new Error('Preenche o nome ou título.');
    }

    if (recursoAtual !== 'livros') {
        return {
            nome: valorNome
        };
    }

    const autores = obterSelecionados(opcoesAutores);
    const generos = obterSelecionados(opcoesGeneros);

    const dados = {
        titulo: valorNome,
        isbn: isbn.value.trim(),
        ano_publicacao: ano.value ? Number(ano.value) : null,
        numero_paginas: paginas.value ? Number(paginas.value) : null,
        capa_url: capa.value.trim() || null,
        sinopse: sinopse.value.trim() || null
    };

    if (!/^97[89]\d{10}$/.test(dados.isbn)) {
        throw new Error('Indica um ISBN-13 válido.');
    }

    if (!autores.length &&
        (!registoAtual || registoAtual.autores?.length)) {

        throw new Error('Seleciona pelo menos um autor.');
    }

    if (!generos.length &&
        (!registoAtual || registoAtual.generos?.length)) {

        throw new Error('Seleciona pelo menos um género.');
    }

    if (autores.length) {
        dados.autores = autores;
    }

    if (generos.length) {
        dados.generos = generos;
    }

    return dados;
}

async function guardarRegisto(event) {
    event.preventDefault();

    if (ocupado) return;

    try {
        const dados = obterDados();
        const recurso = recursos[recursoAtual];
        const editar = registoAtual !== null;

        const url = editar
            ? `/api/${recursoAtual}/${registoAtual[recurso.id]}`
            : `/api/${recursoAtual}`;

        ocupado = true;
        camposForm.disabled = true;
        btnFechar.disabled = true;

        mostrarMensagem(
            mensagemModal,
            'A guardar...'
        );

        await apiAdmin(
            url,
            editar ? 'PATCH' : 'POST',
            dados
        );

        modal.close();

        mostrarMensagem(
            mensagemAdmin,
            editar
                ? 'Registo atualizado com sucesso!'
                : 'Registo criado com sucesso!'
        );

        await atualizarDados();

    } catch (erro) {
        mostrarMensagem(
            mensagemModal,
            erro.message,
            true
        );

    } finally {
        ocupado = false;
        camposForm.disabled = false;
        btnFechar.disabled = false;
    }
}

async function apagarRegisto(registo) {
    if (ocupado) return;

    const recurso = recursos[recursoAtual];

    let texto =
        `Tens a certeza de que pretendes eliminar "${registo[recurso.campo]}"?`;

    if (recursoAtual === 'livros') {
        texto += '\n\nEsta ação também elimina as críticas e referências ao livro nas bibliotecas e listas pessoais.';
    }

    if (!window.confirm(texto)) return;

    ocupado = true;
    btnNovo.disabled = true;

    mostrarMensagem(mensagemAdmin, 'A eliminar registo...');

    try {
        await apiAdmin(
            `/api/${recursoAtual}/${registo[recurso.id]}`,
            'DELETE'
        );

        mostrarMensagem(
            mensagemAdmin,
            'Registo eliminado com sucesso!'
        );

        await atualizarDados();

    } catch (erro) {
        mostrarMensagem(
            mensagemAdmin,
            erro.message,
            true
        );

    } finally {
        ocupado = false;
        btnNovo.disabled = false;
    }
}

function mostrarMensagem(elemento, texto, erro = false) {
    elemento.textContent = texto;
    elemento.classList.toggle('erro', erro);
}

document.querySelectorAll('.separador').forEach(botao => {
    botao.addEventListener('click', () => {
        if (ocupado) return;

        recursoAtual = botao.dataset.recurso;
        paginaAtual = 1;
        pesquisa.value = '';

        mostrarMensagem(mensagemAdmin, '');

        mostrarSeccao();
    });
});

pesquisa.addEventListener('input', () => {
    paginaAtual = 1;
    apresentarRegistos();
});

pesquisaAutores.addEventListener('input', () => {
    filtrarOpcoes(opcoesAutores, pesquisaAutores.value);
});

pesquisaGeneros.addEventListener('input', () => {
    filtrarOpcoes(opcoesGeneros, pesquisaGeneros.value);
});

btnNovo.addEventListener('click', () => {
    abrirFormulario();
});

btnAnterior.addEventListener('click', () => {
    paginaAtual--;
    apresentarRegistos();
});

btnSeguinte.addEventListener('click', () => {
    paginaAtual++;
    apresentarRegistos();
});

btnFechar.addEventListener('click', fecharModal);
btnCancelar.addEventListener('click', fecharModal);

form.addEventListener('submit', guardarRegisto);

modal.addEventListener('cancel', event => {
    if (ocupado) {
        event.preventDefault();
    }
});

window.addEventListener('pageshow', event => {
    if (event.persisted) {
        window.location.reload();
    }
});

carregarPagina();