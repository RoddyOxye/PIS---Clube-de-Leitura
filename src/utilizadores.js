const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const db = require('./db');
const autenticar = require('./middleware/autenticacao');
const { OAuth2Client} = require('google-auth-library');
const googleClient = new OAuth2Client();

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

router.patch('/perfil', autenticar, async (req, res) => {
    const dados = req.body ?? {};

    if (
        typeof dados !== 'object' ||
        Array.isArray(dados) ||
        !Object.keys(dados).length ||
        !Object.keys(dados).every(campo =>
            ['nome', 'password_atual', 'nova_password'].includes(campo)
        )
    ) {
        return res.status(400).json({
            mensagem: 'Campos inválidos.'
        });
    }

    const { nome, password_atual, nova_password } = dados;

    const alterarPassword =
        password_atual !== undefined ||
        nova_password !== undefined;

    if (nome !== undefined && (
        typeof nome !== 'string' ||
        !nome.trim() ||
        nome.trim().length > 120
    )) {
        return res.status(400).json({
            mensagem: 'Nome inválido.'
        });
    }

    if (alterarPassword) {
        if (!req.utilizador.tem_password) {
            return res.status(403).json({
                mensagem: 'Esta conta utiliza autenticação Google.'
            });
        }

        if (
            typeof password_atual !== 'string' ||
            !password_atual ||
            Buffer.byteLength(password_atual) > 72 ||
            typeof nova_password !== 'string' ||
            nova_password.length < 15 ||
            Buffer.byteLength(nova_password) > 72
        ) {
            return res.status(400).json({
                mensagem: 'Palavra-passe inválida.'
            });
        }

        if (password_atual === nova_password) {
            return res.status(400).json({
                mensagem: 'A nova palavra-passe deve ser diferente da atual.'
            });
        }
    }

    const novoNome = nome?.trim() ?? req.utilizador.nome;
    const id = req.utilizador.id_utilizador;

    try {
        if (alterarPassword) {
            const [utilizadores] = await db.execute(
                'SELECT password_hash FROM utilizador WHERE id_utilizador = ?',
                [id]
            );

            if (!utilizadores.length) {
                return res.status(404).json({
                    mensagem: 'Utilizador não encontrado.'
                });
            }

            const hashAtual = utilizadores[0].password_hash;

            if (!hashAtual) {
                return res.status(403).json({
                    mensagem: 'Esta conta não possui uma palavra-passe própria.'
                });
            }

            const correta = await bcrypt.compare(
                password_atual,
                hashAtual
            );

            if (!correta) {
                return res.status(400).json({
                    mensagem: 'A palavra-passe atual está incorreta.'
                });
            }

            const novoHash = await bcrypt.hash(nova_password, 12);

            const [resultado] = await db.execute(
                `UPDATE utilizador
                 SET nome = COALESCE(?, nome), password_hash = ?
                 WHERE id_utilizador = ?
                 AND CAST(password_hash AS BINARY) = CAST(? AS BINARY)`,
                [nome?.trim() ?? null, novoHash, id, hashAtual]
            );

            if (!resultado.affectedRows) {
                return res.status(409).json({
                    mensagem: 'A conta foi alterada entretanto. Tenta novamente.'
                });
            }

        } else if (novoNome !== req.utilizador.nome) {
            const [resultado] = await db.execute(
                'UPDATE utilizador SET nome = ? WHERE id_utilizador = ?',
                [novoNome, id]
            );

            if (!resultado.affectedRows) {
                return res.status(404).json({
                    mensagem: 'Utilizador não encontrado.'
                });
            }
        }

        res.json({
            ...req.utilizador,
            nome: novoNome
        });

    } catch (erro) {
        console.error(erro);

        res.status(500).json({
            mensagem: 'Erro ao atualizar perfil.'
        });
    }
});

router.get('/perfil/clubes', autenticar, async (req, res) => {
    try {
        const [clubes] = await db.execute(
            `SELECT c.id_clube, c.nome, c.id_criador,
                    (
                        SELECT COUNT(*)
                        FROM membro_clube m
                        WHERE m.id_clube = c.id_clube
                    ) AS total_membros
             FROM membro_clube mc
             JOIN clube c ON mc.id_clube = c.id_clube
             WHERE mc.id_utilizador = ?
             ORDER BY c.nome, c.id_clube`,
            [req.utilizador.id_utilizador]
        );

        res.json(clubes);

    } catch (erro) {
        console.error(erro);

        res.status(500).json({
            mensagem: 'Erro ao consultar os teus clubes.'
        });
    }
});

router.post('/google', async (req, res) => {
    const { idToken } = req.body ?? {};

    if(typeof idToken !== 'string' || !idToken) {
        return res.status(400).json({ mensagem: 'Token do Google inválido.' });
    }
    
    if(!process.env.GOOGLE_CLIENT_ID) {
        return res.status(500).json({ mensagem: 'GOOGLE_CLIENT_ID não configurado.' });
    }
    let dados;

    try {
        const ticket = await googleClient.verifyIdToken({
            idToken,
            audience: process.env.GOOGLE_CLIENT_ID
        });
        dados = ticket.getPayload();

        if(!dados?.sub || !dados.email || !dados.email_verified) {
            return res.status(400).json({ mensagem: 'Token do Google inválido.' });
        }
    }catch (erro) {
        return res.status(401).json({ mensagem: 'Token do Google inválido.' });
    }

    try {
        const [utilizadores] = await db.execute(
            'SELECT * FROM utilizador WHERE google_sub = ?',
            [dados.sub]
        );
        let utilizador = utilizadores[0];

        if(!utilizador) {
            const [resultado] = await db.execute(
                'INSERT INTO utilizador (nome, email, google_sub, perfil) VALUES (?, ?, ?, ?)', [(dados.name || dados.email).slice(0, 120), dados.email.toLowerCase(), dados.sub, 'leitor']
            );
            utilizador = {
                id_utilizador: resultado.insertId,
                perfil: 'leitor'
            };
        }
        const token = jwt.sign(
            {
                id_utilizador: utilizador.id_utilizador,
                perfil: utilizador.perfil
            },
            process.env.JWT_SECRET,
            { algorithm: 'HS256', expiresIn: '1h' }
        );
        res.json({ mensagem: 'Login com Google efetuado com sucesso.', token });
    }catch (erro) {
        if(erro.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ mensagem: 'Este email já está registado.' });
        }
        console.error(erro);
        res.status(500).json({ mensagem: 'Erro ao iniciar sessão com Google.' });
    }
});

router.get('/google/config', (req, res) => {
    res.json({ clientId: process.env.GOOGLE_CLIENT_ID });
});

module.exports = router;