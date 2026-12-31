const mensagemGoogle = document.getElementById('mensagem-google');

async function iniciarGoogle() {
    try{
        const resposta = await fetch('/api/utilizadores/google/config');
        const dados = await resposta.json();

        if(!resposta.ok || !dados.clientId) {
            throw new Error();
        }

        google.accounts.id.initialize({
            client_id: dados.clientId,
            callback: autenticarGoogle,
            auto_select: false
        });

        google.accounts.id.renderButton(
            document.getElementById('google-button'),
            {
                theme: 'outline',
                size: 'large',
                text: 'signin_with',
                locale: 'pt',
            }
        );
    }catch (erro) {
        mensagemGoogle.textContent = 'Google indisponível. Por favor, tente novamente mais tarde.';
        mensagemGoogle.className = 'erro';
    }
}

async function autenticarGoogle(credenciais) {
    mensagemGoogle.textContent = '';

    try{
        const resposta = await fetch('/api/utilizadores/google', {
            method: 'POST',
            headers: {
                'Content-type' : 'application/json'
            },
            body: JSON.stringify({ idToken: credenciais.credential})
        });
        const dados = await resposta.json();

        if(!resposta.ok) {
            mensagemGoogle.textContent = dados.mensagem;
            mensagemGoogle.className = 'erro';
            return;
        }
        localStorage.setItem('token', dados.token);

        mensagemGoogle.textContent = 'Login com google efetuado com sucesso. A redirecionar...';
        mensagemGoogle.className = 'sucesso';
    }catch (erro) {
        mensagemGoogle.textContent = 'Erro ao iniciar sessão com Google. Por favor, tente novamente mais tarde.';
        mensagemGoogle.className = 'erro';
    }
}
iniciarGoogle();