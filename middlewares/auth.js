
import { Notification, Message, User } from "../models/sync.js";

export async function auth(req, res, next) {
    res.locals.currentPath = req.path;

    try {
        const miId = req.session?.user?.id;

        if (miId) {
            const usuarioActual = await User.findByPk(miId, {
                attributes: ['id', 'activo']
            });

            if (!usuarioActual || !usuarioActual.activo) {
                return req.session.destroy(() => {
                    res.redirect('/auth/login');
                });
            }

            res.locals.notiNoLeida = await Notification.count({
                where: {
                    receptorId: miId,
                    leida: false
                }
            });

            res.locals.mensajesSinLeer = await Message.count({
                where: {
                    receptorId: miId,
                    leido: false
                }
            });

        } else {
            res.locals.notiNoLeida = 0;
            res.locals.mensajesSinLeer = 0;
        }

        next();

    } catch (error) {
        console.error('Error en middleware auth:', error);
        res.locals.notiNoLeida = 0;
        res.locals.mensajesSinLeer = 0;
        next();
    }
}
