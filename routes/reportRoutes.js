import express from 'express';

import {
    postCrearReporte,
    getPerfilesDenunciados,
    postDarDeBajaPerfil,
    postDesestimarDenunciasPerfil,
    getPublicacionesDenunciadas,
    postDarDeBajaPublicacion,
    postDesestimarDenunciasPublicacion,
    getDenunciasComentarios,
    postEliminarComentario,
    postDesestimarDenunciaComentario} from '../controllers/reportController.js';

import {soloUsuario, soloValidador} from '../middlewares/roles.js';

const router = express.Router();

// Denuncias realizadas por usuarios
router.post('/reportes', soloUsuario, postCrearReporte);

// Moderación exclusiva del validador
router.get('/validador/perfiles', soloValidador, getPerfilesDenunciados);
router.post('/validador/perfiles/dar-de-baja', soloValidador, postDarDeBajaPerfil);
router.post('/validador/perfiles/desestimar', soloValidador, postDesestimarDenunciasPerfil);

router.get('/validador/publicaciones', soloValidador, getPublicacionesDenunciadas);
router.post('/validador/publicaciones/dar-de-baja', soloValidador, postDarDeBajaPublicacion);
router.post('/validador/publicaciones/desestimar', soloValidador, postDesestimarDenunciasPublicacion);

// Denuncias de comentarios: las gestiona el autor de la publicación
router.get('/reportes/comentarios', soloUsuario, getDenunciasComentarios);
router.post('/reportes/comentarios/eliminar', soloUsuario, postEliminarComentario);
router.post('/reportes/comentarios/desestimar', soloUsuario, postDesestimarDenunciaComentario);

export default router;