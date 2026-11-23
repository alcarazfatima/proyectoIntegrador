import { Comment, Post } from "../models/sync.js";
import { crearNotificacion } from "./notificationController.js";
import { alertaYVolver } from "../utils/alerta.js";

export const postCrearComentario = async (req, res) => {

    try {
        if (!req.session || !req.session.user) {
            return alertaYVolver(res, req, 401, 'Tenes que estar logueado para comentar');
        }

        const userId = req.session.user.id;
        const { postId, content } = req.body; // vienen del formulario de pug

        if (!content || content.trim() === '') {
            return res.redirect('/home');
        }

        const publicacion = await Post.findByPk(postId);

        if (!publicacion) {
            return res.status(404).send('Publicación no encontrada');
        }

        if (!publicacion.allowComments) {
            return res.redirect(req.get('referer') || '/home');
        }

        if (!publicacion || publicacion.status !== 'active') {
            return res.status(404).send('Publicación no encontrada');
        }

        const nuevoComentario = await Comment.create({
            content: content,
            postId: postId,
            userId: userId
        });

        //busco la publicaicon para saber quien en el dueño del post (el receptor)

        if (publicacion) {
            // solo cuando el comentario es de otro, no del dueño del post

            await crearNotificacion({
                receptorId: publicacion.userId,
                actorId: userId,
                tipo: 'comentario',
                referenciaId: nuevoComentario.id
            });

        }

        res.redirect(req.get('referer') || '/home');

    } catch (error) {
        console.error('Error al crear comentario', error)
        res.status(500).send('Error en el servidor' + error.message);
    }
};
export const postCambiarComentarios = async (req, res) => {

    try {
        if (!req.session || !req.session.user) {
            return res.redirect('/auth/login');
        }

        const { postId } = req.body;
        const userId = req.session.user.id;

        const publicacion = await Post.findByPk(postId);

        if (!publicacion) {
            return res.status(404).send('Publicación no encontrada');
        }

        // Solo el dueño puede cerrar o volver a abrir los comentarios
        if (publicacion.userId !== userId) {
            return res.status(403).send('No tenés permiso para modificar los comentarios de esta publicación');
        }

        publicacion.allowComments = !publicacion.allowComments;

        await publicacion.save();

        res.redirect(req.get('referer') || '/home');

    } catch (error) {
        console.error('Error al cambiar el estado de los comentarios', error);
        res.status(500).send('Error en el servidor: ' + error.message);
    }
};