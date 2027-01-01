function carregarHeader(utilizador) {
    const header = document.getElementById('header');

    const paginaAtual =
        window.location.pathname.split('/').pop() || 'index.html';

    const paginas = [
        { nome: 'Início', url: 'index.html', disponivel: true },
        { nome: 'Livros', url: 'livros.html', disponivel: true },
        { nome: 'Biblioteca', url: 'biblioteca.html', disponivel: true },
        { nome: 'Listas', url: 'listas.html', disponivel: true },
        { nome: 'Clubes', url: 'clubes.html', disponivel: true },
        { nome: 'Sessões', url: 'sessoes.html', disponivel: false },
        { nome: 'Perfil', url: 'perfil.html', disponivel: false }
    ];

    if (utilizador.perfil === 'administrador') {
        paginas.push({
            nome: 'Administração',
            url: 'admin.html',
            disponivel: false
        });
    }

    const navegacao = paginas.map(pagina => {
        if (!pagina.disponivel) {
            return `<span class="indisponivel" aria-disabled="true">
                        ${pagina.nome}
                    </span>`;
        }

        const ativo = paginaAtual === pagina.url || (paginaAtual === 'clube.html' && pagina.url === 'clubes.html');

        return `<a href="${pagina.url}"
                   class="${ativo ? 'ativo' : ''}"
                   ${ativo ? 'aria-current="page"' : ''}>
                    ${pagina.nome}
                </a>`;
    }).join('');

    header.innerHTML = `
        <div class="cabecalho">
            <div class="cabecalho-superior">

                <a href="index.html" class="marca">
                    Clube de Leitura
                </a>

                <div class="utilizador">
                    <span id="nome-header"></span>

                    <button id="btn-logout">
                        Terminar sessão
                    </button>
                </div>

            </div>

            <nav class="navegacao" aria-label="Navegação principal">
                ${navegacao}
            </nav>
        </div>
    `;

    document.getElementById('nome-header').textContent =
        utilizador.nome;

    document.getElementById('btn-logout')
        .addEventListener('click', terminarSessao);

    header.hidden = false;
}