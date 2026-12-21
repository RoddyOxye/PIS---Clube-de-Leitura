function administrador(req, res, next) {
    if(!req.utilizador){
        return res.status(401).json({ mensagem: 'Utilizador não autenticado.' });
    }
    if(req.utilizador.perfil !== 'administrador'){
        return res.status(403).json({ mensagem: 'Acesso negado. Apenas administradores podem aceder a este recurso.' });
    }
    next();
}

module.exports = administrador;