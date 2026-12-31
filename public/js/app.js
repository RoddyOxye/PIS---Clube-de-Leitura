async function carregarPagina() {
    const estado = document.getElementById('estado');

    try {
        const utilizador = await verificarSessao();

        carregarHeader(utilizador);

        document.getElementById('nome-utilizador').textContent =
            `Olá, ${utilizador.nome}!`;

        document.getElementById('perfil-utilizador').textContent =
            `Perfil: ${utilizador.perfil}`;

        estado.hidden = true;

        document.getElementById('conteudo').hidden = false;

    } catch (erro) {
        estado.textContent = erro.message;
    }
}

window.addEventListener('pageshow', (event) => {
    if (event.persisted) {
        window.location.reload();
    }
});

carregarPagina();