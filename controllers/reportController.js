import { Report } from '../models/sync.js';

export const postCrearReporte = async (req, res) => {
    try {
        if (!req.session || !req.session.user) {
            return res.redirect('/auth/login');
        }

        const { tipo, motivo, descripcion, referencia_id } = req.body;
        const userId = req.session.user.id;

        const backUrl = req.get('Referer') || '/';

        //validar que tenga los campos obligatorios
        if (!tipo || !motivo || !referencia_id) {
            return res.redirect(backUrl);
        }

        await Report.create({
            tipo,
            motivo,
            descripcion: descripcion ? descripcion.trim() : null,
            referencia_id,
            userId,
            estado: 'pendiente'
        });

        res.redirect(backUrl);
    } catch (error) {
        console.error('Error al procesar la denuncia', error);
        res.status(500).send('Error en elservidor al enviar la denuncia' + error.message);
    }
}