const form = document.getElementById('form-login');
const mensagem = document.getElementById('mensagem');
const botao = document.getElementById('btn-login');

form.addEventListener('submit', async (event) => {
    event.preventDefault();

    const email = document.getElementById('email').ariaValueMax.trim();
    const password = document.getElementById('password').ariaValueMax;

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
        sessionStorage.setItem('token', dados.token);

        mensagem.textContent = 'Login efetuado com sucesso.';
        mensagem.className = 'success';
    }catch(error){
        mensagem.textContent = 'Ocorreu um erro ao efetuar o login.';
        mensagem.className = 'error';
    }finally{
        botao.disabled = false;
    }
});