import express from 'express';
import {getPerfilusuario, postSeguirUsuario, postDejarDeSeguir} from '../controllers/userController.js';
import { getBuscarPublicaciones } from '../controllers/searchController.js';
import {soloUsuario,bloquearValidador} from '../middlewares/roles.js';

const router = express.Router();

router.get('/profile/:username', bloquearValidador, getPerfilusuario);

router.post('/follow', soloUsuario, postSeguirUsuario);
router.post('/follow/dejarDeSeguir', soloUsuario, postDejarDeSeguir);

router.get('/search', bloquearValidador, getBuscarPublicaciones);

export default router;