const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const db = require('./db');

function iniciarChat(server) {
    const io = new Server(server);

    io.use((socket, next) => {
        try {
            const token = socket.handshake.auth.token;

            socket.utilizador = jwt.verify(
                token,
                process.env.JWT_SECRET,
                { algorithms: ['HS256'] }
            );

            next();
        } catch (erro) {
            next(new Error('Token inválido ou expirado.'));
        }
    });

    io.on('connection', (socket) => {
        const idUtilizador = socket.utilizador.id_utilizador;

        socket.join(`utilizador:${idUtilizador}`);

        const tempoRestante = socket.utilizador.exp * 1000 - Date.now();

        const temporizador = setTimeout(() => {
            socket.disconnect(true);
        }, Math.max(0, tempoRestante));

        socket.on('historico', async (idClube, responder) => {
            if (typeof responder !== 'function') return;

            if (!Number.isSafeInteger(idClube) || idClube < 1 ||
                idClube > 4294967295) {
                return responder({
                    erro: 'ID do clube inválido.'
                });
            }

            try {
                const [membros] = await db.execute(
                    `SELECT id_membro FROM membro_clube
                     WHERE id_clube = ? AND id_utilizador = ?`,
                    [idClube, idUtilizador]
                );

                if (membros.length === 0) {
                    return responder({
                        erro: 'Não pertences a este clube.'
                    });
                }

                const [mensagens] = await db.execute(
                    `SELECT msg.id_mensagem, m.id_clube, m.id_utilizador,
                            u.nome, msg.texto, msg.data_hora
                     FROM mensagem msg
                     JOIN membro_clube m ON msg.id_membro = m.id_membro
                     JOIN utilizador u ON m.id_utilizador = u.id_utilizador
                     WHERE m.id_clube = ?
                     ORDER BY msg.id_mensagem DESC
                     LIMIT 100`,
                    [idClube]
                );

                responder(mensagens.reverse());

            } catch (erro) {
                console.error(erro);
                responder({
                    erro: 'Erro ao consultar mensagens.'
                });
            }
        });

        socket.on('enviarMensagem', async (dados, responder) => {
            if (typeof responder !== 'function') return;

            const idClube = Number(dados?.id_clube);
            const texto = typeof dados?.texto === 'string'
                ? dados.texto.trim() : '';

            if (!Number.isSafeInteger(idClube) || idClube < 1 ||
                idClube > 4294967295) {
                return responder({
                    erro: 'ID do clube inválido.'
                });
            }

            if (!texto || texto.length > 2000) {
                return responder({
                    erro: 'Mensagem inválida.'
                });
            }

            try {
                const [resultado] = await db.execute(
                    `INSERT INTO mensagem (id_membro, texto)
                     SELECT id_membro, ?
                     FROM membro_clube
                     WHERE id_clube = ? AND id_utilizador = ?`,
                    [texto, idClube, idUtilizador]
                );

                if (resultado.affectedRows === 0) {
                    return responder({
                        erro: 'Não pertences a este clube.'
                    });
                }

                const [mensagens] = await db.execute(
                    `SELECT msg.id_mensagem, m.id_clube, m.id_utilizador,
                            u.nome, msg.texto, msg.data_hora
                     FROM mensagem msg
                     JOIN membro_clube m ON msg.id_membro = m.id_membro
                     JOIN utilizador u ON m.id_utilizador = u.id_utilizador
                     WHERE msg.id_mensagem = ?`,
                    [resultado.insertId]
                );

                if (mensagens.length === 0) {
                    return responder({
                        erro: 'Mensagem indisponível.'
                    });
                }

                const [membros] = await db.execute(
                    `SELECT id_utilizador FROM membro_clube
                     WHERE id_clube = ?`,
                    [idClube]
                );

                for (const membro of membros) {
                    io.to(`utilizador:${membro.id_utilizador}`)
                        .emit('novaMensagem', mensagens[0]);
                }

                responder({
                    mensagem: 'Mensagem enviada.'
                });

            } catch (erro) {
                console.error(erro);
                responder({
                    erro: 'Erro ao enviar mensagem.'
                });
            }
        });

        socket.on('disconnect', () => {
            clearTimeout(temporizador);
        });
    });
}

module.exports = iniciarChat;