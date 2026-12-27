const form = document.getElementById('form-registo');
const mensagem = document.getElementById('mensagem');
const botao = document.getElementById('btn-registo');

form.addEventListener('submit', async (event) => {
    event.preventDefault();

    const nome = document.getElementById('nome').value.trim();
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    const confirmar = document.getElementById('confirmar-password').value;

    mensagem.textContent = '';
    mensagem.className = 'error';

    if(password !== confirmar){
        mensagem.textContent = 'As palavras-passe não coincidem.';
        return;
    }

    if(new TextEncoder().encode(password).length > 72){
        mensagem.textContent = 'A palavra-passe é demasiado longa.';
        return;
    }
    botao.disabled = true;

    try{
        const resposta = await fetch('/api/utilizadores/registo', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                nome,
                email,
                password
            })
        });
        const dados = await resposta.json();

        if(!resposta.ok){
            mensagem.textContent = dados.mensagem;
            return;
        }
        window.location.href = 'login.html?registo=sucesso';
    }catch(error){
        mensagem.textContent = 'Erro ao comunicar com o servidor.'
    }finally{
        botao.disabled = false;
    }
});