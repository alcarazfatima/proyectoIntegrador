import express from 'express';
import multer from 'multer';
import {getHome, getCrearPost, postCrearPost, getEditarPost,postEditarPost} from '../controllers/postController.js';
import {soloUsuario,bloquearValidador} from '../middlewares/roles.js';

const router = express.Router();

const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024 }
});

// Home social: el validador no entra
router.get('/home', bloquearValidador, getHome);

// Crear y editar publicaciones: solamente usuarios
router.get('/newPost', soloUsuario, getCrearPost);
router.post('/newPost', soloUsuario, upload.array('imagenes', 5), postCrearPost);

router.get('/posts/:id/editar', soloUsuario, getEditarPost);
router.post(
    '/posts/:id/editar',
    soloUsuario,
    upload.array('imagenes', 5),
    postEditarPost
);

export default router;