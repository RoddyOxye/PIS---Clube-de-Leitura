async function verificarAPI(){
    const estado = document.getElementById('estado');

    try{
        const resposta = await fetch('/api/estado');

        if(!resposta.ok){
            throw new Error();
        }
        const dados = await resposta.json();
        estado.textContent = dados.mensagem;
    } catch (error) {
        estado.textContent = 'Erro ao comunicar com a API.';
    }
}

verificarAPI();