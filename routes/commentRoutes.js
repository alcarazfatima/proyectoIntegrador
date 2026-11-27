import express from 'express';
import {postCrearComentario, postCambiarComentarios} from '../controllers/commentController.js';
import { soloUsuario } from '../middlewares/roles.js';

const router = express.Router();

router.post('/comment', soloUsuario, postCrearComentario);
router.post('/comment/toggle', soloUsuario, postCambiarComentarios);

export default router;