const express = require('express');
const app = express();
const port = 3000;

app.get('/api/estado', (req, res) => {
    res.json({ mensagem: 'API do Clube de Leitura está a funcionar!' });
});

app.listen(port, () => {
    console.log('Servidor disponível em http://localhost:' + port);
})