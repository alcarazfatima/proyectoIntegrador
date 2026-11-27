import express from 'express';
import { postValorar } from '../controllers/ratingController.js';
import { soloUsuario } from '../middlewares/roles.js';

const router = express.Router();

router.post('/posts/rating', soloUsuario, postValorar);

export default router;