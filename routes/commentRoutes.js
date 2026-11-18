import express from 'express';
import { postCrearComentario, postCambiarComentarios } from '../controllers/commentController.js';

const router = express.Router();

router.post('/comment', postCrearComentario);
router.post('/comment/toggle', postCambiarComentarios);

export default router;