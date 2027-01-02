const db = require('../src/db');


async function criarAdmin() {
    const email = process.argv[2]?.trim().toLowerCase();
    let ligacao;
    let bloqueado = false;
    const nomeBloqueado = 'clube_leitura:primeiro_admin';

    try{
        if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            throw new Error('Indica um email válido.');
        }

        ligacao = await db.getConnection();
        const [bloqueio] = await ligacao.execute(
            'SELECT GET_LOCK(?, 5) AS obtido',
            [nomeBloqueado]
        );

        if(Number(bloqueio[0].obtido) !== 1) {
            throw new Error('Não foi possível iniciar a operação.');
        }
        bloqueado = true;

        const [utilizadores] = await ligacao.execute(
            'SELECT id_utilizador, nome, email, perfil FROM utilizador WHERE email = ?',
            [email]
        );

        if(utilizadores.length === 0) {
            throw new Error('Utilizdor não encontrado.');
        }
        const utilizador = utilizadores[0];

        if(utilizador.perfil === 'administrador') {
            console.log('Este utilizador já é administrador.');
            return;
        }

        const [administradores] = await ligacao.execute(
            "SELECT id_utilizador FROM utilizador WHERE perfil = 'administrador' LIMIT 1"
        );

        if(administradores.length > 0) {
            throw new Error(' Já existe um administrador no sistema.');
        }

        const [resultado] = await ligacao.execute(
            `UPDATE utilizador
            SET perfil = 'administrador'
            WHERE id_utilizador = ?
            AND perfil = 'leitor'`,
            [utilizador.id_utilizador]
        );

        if(resultado.affectedRows !== 1) {
            throw new Error('Não foi possivel criar administrador.');
        }

        console.log('Administrador criado com sucesso.');
        console.log(`Nome: ${utilizador.nome}`);
        console.log(`Email: ${utilizador.email}`);
        console.log('Perfil: administrador');
    } finally {
        if(ligacao) {
            try {
                if(bloqueado) {
                    await ligacao.execute('SELECT RELEASE_LOCK(?)', [nomeBloqueado]);
                }
                ligacao.release();
            } catch {
                ligacao.destroy();
            }
        }
        await db.end();
    }
}
criarAdmin().catch(erro => {
    console.error(erro.message);
    process.exitCode = 1;
});