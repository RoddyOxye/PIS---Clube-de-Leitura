const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const db = require('./db');
const autenticar = require('./middleware/autenticacao');

if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET não configurado.');
}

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
            mensagem: 'Palavra-passe inválida.'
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
        res.status(500).json({ mensagem: 'Erro ao registar utilizador.' });
    }
});

router.post('/login', async (req, res) => {
    const { email, password } = req.body ?? {};

    if (typeof email !== 'string' || !email.trim() ||
        typeof password !== 'string' || !password ||
        Buffer.byteLength(password) > 72 || email.length > 254) {
        return res.status(400).json({
            mensagem: 'Email ou palavra-passe inválidos.'
        });
    }

    try {
        const [utilizadores] = await db.execute(
            'SELECT * FROM utilizador WHERE email = ?',
            [email.trim().toLowerCase()]
        );

        const utilizador = utilizadores[0];

        if (!utilizador || !utilizador.password_hash ||
            !await bcrypt.compare(password, utilizador.password_hash)) {
            return res.status(401).json({
                mensagem: 'Email ou palavra-passe incorretos.'
            });
        }

        const token = jwt.sign(
            {
                id_utilizador: utilizador.id_utilizador,
                perfil: utilizador.perfil
            },
            process.env.JWT_SECRET,
            { algorithm: 'HS256', expiresIn: '1h' }
        );

        res.json({
            mensagem: 'Login efetuado com sucesso.',
            token
        });

    } catch (erro) {
        console.error(erro);
        res.status(500).json({ mensagem: 'Erro ao iniciar sessão.' });
    }
});

router.get('/perfil', autenticar, async (req, res) => {
    res.json(req.utilizador);
});

module.exports = router;