
import express from 'express';

import {postCrearReporte, getPerfilesDenunciados, postDarDeBajaPerfil, postDesestimarDenunciasPerfil, getPublicacionesDenunciadas, postDarDeBajaPublicacion,
    postDesestimarDenunciasPublicacion, getDenunciasComentarios, postEliminarComentario, postDesestimarDenunciaComentario} from '../controllers/reportController.js';

const router = express.Router();

router.post('/reportes', postCrearReporte);
router.get('/validador/perfiles', getPerfilesDenunciados);
router.post('/validador/perfiles/dar-de-baja', postDarDeBajaPerfil);
router.post('/validador/perfiles/desestimar', postDesestimarDenunciasPerfil);
router.get('/validador/publicaciones', getPublicacionesDenunciadas);
router.post('/validador/publicaciones/dar-de-baja', postDarDeBajaPublicacion);
router.post('/validador/publicaciones/desestimar', postDesestimarDenunciasPublicacion);
router.get('/reportes/comentarios', getDenunciasComentarios);
router.post('/reportes/comentarios/eliminar', postEliminarComentario);
router.post('/reportes/comentarios/desestimar', postDesestimarDenunciaComentario);

export default router;
