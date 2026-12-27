const form = document.getElementById('form-login');
const mensagem = document.getElementById('mensagem');
const botao = document.getElementById('btn-login');

form.addEventListener('submit', async (event) => {
    event.preventDefault();

    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;

    mensagem.textContent = '';
    botao.disabled = true;

    try{
        const resposta = await fetch('/api/utilizadores/login', {
            method: 'POST',
            headers: {
                'Content-Type':'application/json'
            },
            body: JSON.stringify({
                email,
                password
            })
        });
        const dados = await resposta.json();

        if(!resposta.ok){
            mensagem.textContent = dados.mensagem;
            mensagem.className = 'error';
            return;
        }
        localStorage.setItem('token', dados.token);

        mensagem.textContent = 'Login efetuado com sucesso.';
        mensagem.className = 'success';
    }catch(error){
        mensagem.textContent = 'Ocorreu um erro ao efetuar o login.';
        mensagem.className = 'error';
    }finally{
        botao.disabled = false;
    }
});

const parametros = new URLSearchParams(window.location.search);

if(parametros.get('registo') === 'sucesso'){
    mensagem.textContent = 'Conta criada com sucesso! Inicia Sessão.';
    mensagem.className = 'success';
    history.replaceState({}, document.title, window.location.pathname);
}