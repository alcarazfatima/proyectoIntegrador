export function soloUsuario(req, res, next) {
    if (!req.session?.user) {
        return res.redirect('/auth/login');
    }

    if (req.session.user.rol !== 'usuario') {
        return res.status(403).send('No tenés permiso para acceder a esta sección');
    }

    next();
}

export function soloValidador(req, res, next) {
    if (!req.session?.user) {
        return res.redirect('/auth/login');
    }

    if (req.session.user.rol !== 'validador') {
        return res.status(403).send('No tenés permiso para acceder a esta sección');
    }

    next();
}

export function bloquearValidador(req, res, next) {
    if (req.session?.user?.rol === 'validador') {
        return res.redirect('/validador/publicaciones');
    }

    next();
}