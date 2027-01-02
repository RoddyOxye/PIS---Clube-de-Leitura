const jwt = require('jsonwebtoken');
const db = require('../db');

async function autenticar(req, res, next) {
    const authorization = req.headers.authorization;

    if (!authorization || !authorization.startsWith('Bearer ')) {
        return res.status(401).json({
            mensagem: 'Token de autenticação não fornecido.'
        });
    }

    const token = authorization.split(' ')[1];

    let dados;

    try {
        dados = jwt.verify(token, process.env.JWT_SECRET, {
            algorithms: ['HS256']
        });

    } catch (erro) {
        return res.status(401).json({
            mensagem: 'Token de autenticação inválido ou expirado.'
        });
    }

    try {
        const [utilizadores] = await db.execute(
            `SELECT id_utilizador, nome, email, perfil,
                    password_hash IS NOT NULL AS tem_password
             FROM utilizador
             WHERE id_utilizador = ?`,
            [dados.id_utilizador]
        );

        if (utilizadores.length === 0) {
            return res.status(401).json({
                mensagem: 'Utilizador não encontrado.'
            });
        }

        req.utilizador = {
            ...utilizadores[0],
            tem_password: Boolean(utilizadores[0].tem_password)
        };

        next();

    } catch (erro) {
        console.error(erro);

        res.status(500).json({
            mensagem: 'Erro ao autenticar utilizador.'
        });
    }
}

module.exports = autenticar;