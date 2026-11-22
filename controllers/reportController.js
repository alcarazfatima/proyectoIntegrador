
import { Report, User, Post, Image, Comment } from '../models/sync.js';
import { crearNotificacion } from './notificationController.js';

const CANTIDAD_MINIMA_DENUNCIAS = 4;

async function obtenerDenunciasValidasDePerfil(perfilId) {
    const denuncias = await Report.findAll({
        where: {
            tipo: 'usuario',
            referencia_id: perfilId,
            estado: 'pendiente'
        }
    });

    const denunciantes = new Set(
        denuncias.map(denuncia => denuncia.userId)
    );

    return {
        denuncias,
        cantidadDenunciantes: denunciantes.size
    };
}

async function obtenerDenunciasValidasDePublicacion(postId) {

    const denuncias = await Report.findAll({
        where: {
            tipo: 'imagen',
            referencia_id: postId,
            estado: 'pendiente'
        },
        include: [{
            model: User,
            as: 'denunciante',
            attributes: [
                'id',
                'username',
                'firstName',
                'lastName'
            ]
        }],
        order: [
            ['createdAt', 'ASC']
        ]
    });

    const denunciantes = new Set(
        denuncias.map(
            denuncia => denuncia.userId
        )
    );

    return {
        denuncias,
        cantidadDenunciantes:
            denunciantes.size
    };
}

function esValidador(req, res) {
    if (!req.session?.user) {
        res.redirect('/auth/login');
        return false;
    }

    if (req.session.user.rol !== 'validador') {
        res.status(403).send('No tenés permiso para acceder a esta sección');
        return false;
    }

    return true;
}

export const postCrearReporte = async (req, res) => {
    try {
        if (!req.session?.user) {
            return res.redirect('/auth/login');
        }

        const { tipo, motivo, descripcion, referencia_id } = req.body;
        const userId = req.session.user.id;
        const backUrl = req.get('Referer') || '/';

        if (!tipo || !motivo || !referencia_id) {
            return res.redirect(backUrl);
        }

        // Validaciones adicionales para denuncias de perfiles.
        if (tipo === 'usuario') {
            const perfilId = Number(referencia_id);

            if (!Number.isInteger(perfilId) || perfilId <= 0 || perfilId === userId) {
                return res.redirect(backUrl);
            }

            const perfil = await User.findByPk(perfilId);

            if (!perfil || !perfil.activo) {
                return res.redirect(backUrl);
            }

            // Evita que una misma persona acumule varias denuncias
            // pendientes contra el mismo perfil.
            const denunciaExistente = await Report.findOne({
                where: {
                    tipo: 'usuario',
                    referencia_id: perfilId,
                    userId,
                    estado: 'pendiente'
                }
            });

            if (denunciaExistente) {
                return res.redirect(backUrl);
            }
        }

        if (tipo === 'imagen') {

            const postId =
                Number(referencia_id);

            if (!Number.isInteger(postId) || postId <= 0) {
                return res.redirect(backUrl);
            }

            const post = await Post.findByPk(postId);

            if (!post ||post.status !== 'active') {
                return res.redirect(
                    backUrl
                );
            }

            // El autor no puede denunciar su propio post
            if (post.userId === userId) {
                return res.redirect(backUrl);
            }

            // Una persona no puede acumular varias denuncias pendientes sobre la misma publicaicon 
            const denunciaExistente =
                await Report.findOne({
                    where: {
                        tipo: 'imagen',
                        referencia_id:
                            postId,
                        userId,
                        estado: 'pendiente'
                    }
                });

            if (denunciaExistente) {
                return res.redirect(backUrl);
            }
        }

        if (tipo === 'comentario') {
            const comentarioId = Number(referencia_id);
        
            if (!Number.isInteger(comentarioId) || comentarioId <= 0) {
                return res.redirect(backUrl);
            }
        
            const comentario = await Comment.findByPk(comentarioId, {
                include: [{
                    model: Post,
                    attributes: ['id', 'userId', 'status']
                }]
            });
        
            if (!comentario || !comentario.Post) {
                return res.redirect(backUrl);
            }
        
            // solo se pueden denunciar comentarios de publicaciones activas.
            if (comentario.Post.status !== 'active') {
                return res.redirect(backUrl);
            }
        
            // El autor de la publicacion no puede denunciar un comentario propio.
            if (comentario.userId === comentario.Post.userId) {
                return res.redirect(backUrl);
            }
        
            // El usuario que escribio el comentario tampoco puede denunciar su propio comentario.
            if (comentario.userId === userId) {
                return res.redirect(backUrl);
            }
        
            // Evita denuncias pendientes duplicadas del mismo usuario
            const denunciaExistente = await Report.findOne({
                where: {
                    tipo: 'comentario',
                    referencia_id: comentarioId,
                    userId,
                    estado: 'pendiente'
                }
            });
        
            if (denunciaExistente) {
                return res.redirect(backUrl);
            }
        }

        await Report.create({
            tipo,
            motivo,
            descripcion:
                descripcion
                    ? descripcion.trim()
                    : null,
            referencia_id,
            userId,
            estado: 'pendiente'
        });

        if (tipo === 'imagen') {
            const post = await Post.findByPk(Number(referencia_id));
        
            if (post) {
                const denunciasPendientes = await Report.findAll({
                    where: {
                        tipo: 'imagen',
                        referencia_id: Number(referencia_id),
                        estado: 'pendiente'
                    }
                });
        
                const cantidadDenunciantes = new Set(
                    denunciasPendientes.map(denuncia => denuncia.userId)
                ).size;
        
                if (
                    cantidadDenunciantes === 1 ||
                    cantidadDenunciantes === CANTIDAD_MINIMA_DENUNCIAS
                ) {
                    await crearNotificacion({
                        receptorId: post.userId,
                        actorId: userId,
                        tipo: 'denuncia',
                        referenciaId: post.id
                    });
                }
            }
        }

        if (tipo === 'comentario') {
            const comentario = await Comment.findByPk(Number(referencia_id), {
                include: [{
                    model: Post,
                    attributes: ['id', 'userId', 'status']
                }]
            });
        
            if (comentario && comentario.Post) {
                await crearNotificacion({
                    receptorId: comentario.Post.userId,
                    actorId: userId,
                    tipo: 'denuncia_comentario',
                    referenciaId: comentario.id
                });
            }
        }
        
        res.redirect(backUrl);

    } catch (error) {
        console.error('Error al procesar la denuncia', error);
        res.status(500).send('Error en el servidor al enviar la denuncia');
    }
};

// Panel de perfiles denunciados para el validador.
export const getPerfilesDenunciados = async (req, res) => {
    try {
        if (!esValidador(req, res)) return;

        const denuncias = await Report.findAll({
            where: {
                tipo: 'usuario',
                estado: 'pendiente'
            },
            include: [{
                model: User,
                as: 'denunciante',
                attributes: ['id', 'username', 'firstName', 'lastName']
            }],
            order: [['createdAt', 'ASC']]
        });

        // Agrupamos las denuncias por perfil denunciado.
        const grupos = new Map();

        for (const denuncia of denuncias) {
            const perfilId = Number(denuncia.referencia_id);

            if (!grupos.has(perfilId)) {
                grupos.set(perfilId, {
                    perfilId,
                    denuncias: [],
                    denunciantes: new Set()
                });
            }

            const grupo = grupos.get(perfilId);
            grupo.denuncias.push(denuncia);
            grupo.denunciantes.add(denuncia.userId);
        }

        const perfilesDenunciados = [];

        for (const grupo of grupos.values()) {
            // Deben ser al menos 4 personas diferentes.
            if (grupo.denunciantes.size < CANTIDAD_MINIMA_DENUNCIAS) {
                continue;
            }

            const perfil = await User.findByPk(grupo.perfilId, {
                attributes: ['id', 'username', 'firstName', 'lastName', 'email', 'activo']
            });

            if (!perfil || !perfil.activo) {
                continue;
            }

            perfilesDenunciados.push({
                perfil,
                cantidadDenuncias: grupo.denunciantes.size,
                denuncias: grupo.denuncias
            });
        }

        res.render('validadorPerfiles', {
            user: req.session.user,
            perfilesDenunciados
        });

    } catch (error) {
        console.error('Error al cargar perfiles denunciados:', error);
        res.status(500).send('Error al cargar el panel de moderación');
    }
};

export const postDarDeBajaPerfil = async (req, res) => {
    try {
        if (!esValidador(req, res)) return;

        const perfilId = Number(req.body.perfilId);

        if (!Number.isInteger(perfilId) || perfilId <= 0) {
            return res.redirect('/validador/perfiles');
        }

        const perfil = await User.findByPk(perfilId);

        if (!perfil || !perfil.activo) {
            return res.redirect('/validador/perfiles');
        }

        const {
            cantidadDenunciantes
        } = await obtenerDenunciasValidasDePerfil(perfilId);

        // El validador solo puede actuar si se alcanzaron
        // 4 denuncias de usuarios diferentes.
        if (cantidadDenunciantes < CANTIDAD_MINIMA_DENUNCIAS) {
            return res.redirect('/validador/perfiles');
        }

        perfil.activo = false;
        await perfil.save();

        await Report.update(
            { estado: 'ejecutada' },
            {
                where: {
                    tipo: 'usuario',
                    referencia_id: perfilId,
                    estado: 'pendiente'
                }
            }
        );

        res.redirect('/validador/perfiles');

    } catch (error) {
        console.error('Error al dar de baja el perfil:', error);
        res.status(500).send('Error al dar de baja el perfil');
    }
};

// El validador desestima las denuncias y mantiene activa la cuenta.
export const postDesestimarDenunciasPerfil = async (req, res) => {
    try {
        if (!esValidador(req, res)) return;

        const perfilId = Number(req.body.perfilId);

        if (!Number.isInteger(perfilId) || perfilId <= 0) {
            return res.redirect('/validador/perfiles');
        }

        const perfil = await User.findByPk(perfilId);

        if (!perfil || !perfil.activo) {
            return res.redirect('/validador/perfiles');
        }

        const {
            cantidadDenunciantes
        } = await obtenerDenunciasValidasDePerfil(perfilId);

        // El validador solo puede desestimar cuando
        // existen al menos 4 denunciantes diferentes.
        if (cantidadDenunciantes < CANTIDAD_MINIMA_DENUNCIAS) {
            return res.redirect('/validador/perfiles');
        }

        await Report.update(
            { estado: 'desestimada' },
            {
                where: {
                    tipo: 'usuario',
                    referencia_id: perfilId,
                    estado: 'pendiente'
                }
            }
        );

        res.redirect('/validador/perfiles');

    } catch (error) {
        console.error('Error al desestimar denuncias:', error);
        res.status(500).send('Error al desestimar las denuncias');
    }
};
export const getPublicacionesDenunciadas = async (req, res) => {
    try {

            if (!esValidador(req, res)) {
                return;
            }

            const denuncias =
                await Report.findAll({
                    where: {
                        tipo: 'imagen',
                        estado: 'pendiente'
                    },
                    include: [{
                        model: User,
                        as: 'denunciante',
                        attributes: [
                            'id',
                            'username',
                            'firstName',
                            'lastName'
                        ]
                    }],
                    order: [
                        ['createdAt', 'ASC']
                    ]
                });

            const grupos = new Map();

            for (const denuncia of denuncias) {
                const postId = Number(denuncia.referencia_id);

                if (!grupos.has(postId)) {
                    grupos.set(
                        postId,
                        {
                            postId,
                            denuncias: [],
                            denunciantes:
                                new Set()
                        }
                    );
                }

                const grupo = grupos.get(postId);

                grupo.denuncias.push(denuncia);

                grupo.denunciantes.add(denuncia.userId);
            }

            const publicacionesDenunciadas =[];

            for (const grupo of grupos.values()) {
                if (grupo.denunciantes.size < CANTIDAD_MINIMA_DENUNCIAS) {
                    continue;
                }

                const post = await Post.findByPk(
                        grupo.postId,
                        {
                            include: [
                                {
                                    model: User,
                                    attributes: [
                                        'id',
                                        'username',
                                        'firstName',
                                        'lastName'
                                    ]
                                },
                                {
                                    model: Image
                                }
                            ]
                        }
                    );

                if (!post || post.status !== 'active') {
                    continue;
                }

                const imagenPrincipal =
                    post.Images &&
                    post.Images.length > 0
                        ? post.Images[0]
                        : null;

                if (imagenPrincipal) {
                    imagenPrincipal.srcBase64 =
                        `data:image/${imagenPrincipal.extension};base64,${imagenPrincipal.data.toString('base64')}`;
                }

                publicacionesDenunciadas.push({
                    post,
                    imagenPrincipal,
                    cantidadDenuncias:
                        grupo.denunciantes.size,
                    denuncias:
                        grupo.denuncias
                });
            }

            res.render('validadorPublicaciones',
                {
                    user:
                        req.session.user,
                    publicacionesDenunciadas
                }
            );

        } catch (error) {
            console.error('Error al cargar publicaciones denunciadas:',error);
            res.status(500).send('Error al cargar el panel de publicaciones');
        }
    };

export const postDarDeBajaPublicacion = async (req, res) => {
        try {
            if (!esValidador(req, res)) {
                return;
            }

            const postId =
                Number(
                    req.body.postId
                );

            if (!Number.isInteger(postId) || postId <= 0) {
                return res.redirect(
                    '/validador/publicaciones'
                );
            }

            const post =await Post.findByPk(postId);

            if (!post || post.status !== 'active') {
                return res.redirect('/validador/publicaciones');
            }

            const {cantidadDenunciantes} = await obtenerDenunciasValidasDePublicacion(postId);

            if (cantidadDenunciantes < CANTIDAD_MINIMA_DENUNCIAS) {
                return res.redirect('/validador/publicaciones');
            }

            // La publicacion deja de aparecer en el Home, pero no se eliminade la base.
            post.status = 'removed';

            await post.save();

            // Todas las denuncias pendientes pasan a ejecutadas.
            await Report.update(
                {
                    estado: 'ejecutada'
                },
                {
                    where: {
                        tipo: 'imagen',
                        referencia_id:
                            postId,
                        estado: 'pendiente'
                    }
                }
            );

            // si el usuario llego a 3 publicaciones removidas, se desactiva su cuenta.
            const publicacionesEliminadas = await Post.count({
                    where: {
                        userId: post.userId,
                        status: 'removed'
                    }
                });

            if (publicacionesEliminadas >= 3) {

                const autor =
                    await User.findByPk(
                        post.userId
                    );

                if (autor &&autor.activo) {
                    autor.activo = false;
                    await autor.save();
                }
            }

            res.redirect('/validador/publicaciones');

        } catch (error) {
            console.error('Error al dar de baja la publicación:',error);
            res.status(500).send('Error al dar de baja la publicación');
        }
    };

export const postDesestimarDenunciasPublicacion = async (req, res) => {
        try {
            if (!esValidador(req, res)) {
                return;
            }

            const postId = Number(req.body.postId);

            if (!Number.isInteger(postId) || postId <= 0) {
                return res.redirect('/validador/publicaciones');
            }

            const post = await Post.findByPk(postId);
            if (!post || post.status !== 'active') {
                return res.redirect('/validador/publicaciones');
            }

            const {cantidadDenunciantes} = await obtenerDenunciasValidasDePublicacion(postId);

            if (cantidadDenunciantes < CANTIDAD_MINIMA_DENUNCIAS) {
                return res.redirect('/validador/publicaciones');
            }

            await Report.update(
                {
                    estado: 'desestimada'
                },
                {
                    where: {
                        tipo: 'imagen',
                        referencia_id:
                            postId,
                        estado: 'pendiente'
                    }
                }
            );

            res.redirect('/validador/publicaciones');

        } catch (error) {
            console.error('Error al desestimar las denuncias de la publicación:', error);
            res.status(500).send('Error al desestimar las denuncias');
        }
    };
    export const getDenunciasComentarios = async (req, res) => {
        try {
            if (!req.session?.user) {
                return res.redirect('/auth/login');
            }
    
            const userId = req.session.user.id;
    
            const denuncias = await Report.findAll({
                where: {
                    tipo: 'comentario',
                    estado: 'pendiente'
                },
                include: [{
                    model: User,
                    as: 'denunciante',
                    attributes: [
                        'id',
                        'username',
                        'firstName',
                        'lastName'
                    ]
                }],
                order: [['createdAt', 'DESC']]
            });
    
            const denunciasComentarios = [];
    
            for (const denuncia of denuncias) {
                const comentario = await Comment.findByPk(
                    denuncia.referencia_id,
                    {
                        include: [
                            {
                                model: User,
                                attributes: [
                                    'id',
                                    'username',
                                    'firstName',
                                    'lastName'
                                ]
                            },
                            {
                                model: Post,
                                attributes: [
                                    'id',
                                    'title',
                                    'userId',
                                    'status'
                                ]
                            }
                        ]
                    }
                );
    
                if (!comentario || !comentario.Post) {
                    continue;
                }
    
                // Solo el autor de la publicación puede
                // gestionar las denuncias de sus comentarios.
                if (comentario.Post.userId !== userId) {
                    continue;
                }
    
                if (comentario.Post.status !== 'active') {
                    continue;
                }
    
                denunciasComentarios.push({
                    denuncia,
                    comentario
                });
            }
    
            res.render('denunciasComentarios', {
                user: req.session.user,
                denunciasComentarios
            });
    
        } catch (error) {
            console.error('Error al cargar las denuncias de comentarios:', error);
            res.status(500).send('Error al cargar las denuncias de comentarios');
        }
    };
    
    export const postEliminarComentario = async (req, res) => {
        try {
            if (!req.session?.user) {
                return res.redirect('/auth/login');
            }
    
            const comentarioId = Number(req.body.comentarioId);
            const userId = req.session.user.id;
    
            if (!Number.isInteger(comentarioId) || comentarioId <= 0) {
                return res.redirect('/reportes/comentarios');
            }
    
            const comentario = await Comment.findByPk(
                comentarioId,
                {
                    include: [{
                        model: Post,
                        attributes: ['id', 'userId', 'status']
                    }]
                }
            );
    
            if (!comentario || !comentario.Post) {
                return res.redirect('/reportes/comentarios');
            }
    
            // Solo el autor de la publicación puede borrar
            // comentarios denunciados de esa publicación.
            if (comentario.Post.userId !== userId) {
                return res.status(403).send('No tenés permiso para eliminar este comentario');
            }
    
            if (comentario.Post.status !== 'active') {
                return res.redirect('/reportes/comentarios');
            }
    
            // Baja lógica gracias a paranoid: true en Comment.
            await comentario.destroy();
    
            // Las denuncias pendientes sobre ese comentario
            // pasan a ejecutadas.
            await Report.update(
                {
                    estado: 'ejecutada'
                },
                {
                    where: {
                        tipo: 'comentario',
                        referencia_id: comentarioId,
                        estado: 'pendiente'
                    }
                }
            );
    
            res.redirect('/reportes/comentarios');
    
        } catch (error) {
            console.error('Error al eliminar el comentario denunciado:', error);
            res.status(500).send('Error al eliminar el comentario');
        }
    };
    export const postDesestimarDenunciaComentario = async (req, res) => {
        try {
            if (!req.session?.user) {
                return res.redirect('/auth/login');
            }
    
            const denunciaId = Number(req.body.denunciaId);
            const userId = req.session.user.id;
    
            if (!Number.isInteger(denunciaId) || denunciaId <= 0) {
                return res.redirect('/reportes/comentarios');
            }
    
            const denuncia = await Report.findOne({
                where: {
                    id: denunciaId,
                    tipo: 'comentario',
                    estado: 'pendiente'
                }
            });
    
            if (!denuncia) {
                return res.redirect('/reportes/comentarios');
            }
    
            const comentario = await Comment.findByPk(
                denuncia.referencia_id,
                {
                    include: [{
                        model: Post,
                        attributes: ['id', 'userId', 'status']
                    }]
                }
            );
    
            if (!comentario || !comentario.Post) {
                return res.redirect('/reportes/comentarios');
            }
    
            // Solo el autor de la publicación puede desestimar
            if (comentario.Post.userId !== userId) {
                return res.status(403).send('No tenés permiso para desestimar esta denuncia');
            }
    
            await denuncia.update({
                estado: 'desestimada'
            });
    
            res.redirect('/reportes/comentarios');
    
        } catch (error) {
            console.error('Error al desestimar la denuncia del comentario:', error);
            res.status(500).send('Error al desestimar la denuncia');
        }
    };
