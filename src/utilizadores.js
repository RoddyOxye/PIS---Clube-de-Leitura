const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const db = require('./db');

router.post('/registo', async (req, res) => {
    const { nome, email, password } = req.body ?? {};

    if (typeof nome !== 'string' ||
        !nome.trim() || nome.length > 120) {
        return res.status(400).json({ mensagem: 'Nome inválido.' });
    }

    if (typeof email !== 'string' || email.length > 254 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return res.status(400).json({ mensagem: 'Email inválido.' });
    }

    if (typeof password !== 'string' ||
        password.length < 15 || Buffer.byteLength(password) > 72) {
        return res.status(400).json({
            mensagem: 'A palavra-passe deve ter pelo menos 15 caracteres e até 72 bytes.'
        });
    }

    try {
        const passwordHash = await bcrypt.hash(password, 12);

        const [resultado] = await db.execute(
            `INSERT INTO utilizador (nome, email, password_hash, perfil)
             VALUES (?, ?, ?, ?)`,
            [nome.trim(), email.toLowerCase(), passwordHash, 'leitor']
        );

        res.status(201).json({
            id_utilizador: resultado.insertId,
            mensagem: 'Utilizador registado com sucesso.'
        });

    } catch (erro) {
        if (erro.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                mensagem: 'Este email já está registado.'
            });
        }

        console.error(erro);
        res.status(500).json({
            mensagem: 'Erro ao registar utilizador.'
        });
    }
});

module.exports = router;