import express from 'express';
import {getMisColecciones,postCrearColeccion, postGuardarEnColeccion,postCrearYGuardar, postEliminarColeccion,postQuitarPostDeColeccion} from '../controllers/collectionController.js';
import { soloUsuario } from '../middlewares/roles.js';

const router = express.Router();

router.get('/collections', soloUsuario, getMisColecciones);
router.post('/collections/crear', soloUsuario, postCrearColeccion);
router.post('/collections/guardar-post', soloUsuario, postGuardarEnColeccion);
router.post('/collections/crear-y-guardar', soloUsuario, postCrearYGuardar);
router.post('/collections/eliminar', soloUsuario, postEliminarColeccion);
router.post('/collections/quitar-post', soloUsuario, postQuitarPostDeColeccion);

export default router;