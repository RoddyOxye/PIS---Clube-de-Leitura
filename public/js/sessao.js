function obterToken() {
    return localStorage.getItem('token');
}

function iniciarSessao(token) {
    localStorage.setItem('token', token);
    window.location.replace('index.html');
}

function terminarSessao() {
    localStorage.removeItem('token');
    window.location.replace('login.html');
}

async function pedidoAPI(url, opcoes = {}) {
    const token = obterToken();

    if(!token){
        terminarSessao();
        throw new Error('Sessão inexistente.');
    }
    const headers = new Headers(opcoes.headers);

    headers.set('Authorization', `Bearer ${token}`);

    const resposta = await fetch(url, {
        ...opcoes,
        headers
    });

    if(resposta.status === 401) {
        terminarSessao();
        throw new Error('Sessão expirada.');
    }

    return resposta;
}

async function verificarSessao() {
    const resposta = await pedidoAPI('/api/utilizadores/perfil');

    if(!resposta.ok) {
        throw new Error('Erro ao consultar perfil do utilizador.');
    }
    return resposta.json();
}

async function consultar(url) {
    const resposta = await pedidoAPI(url);

    if (!resposta.ok) {
        throw new Error('Erro ao carregar dados.');
    }

    return resposta.json();
}