import express from 'express';
import {getChatConUsuario, getConversaciones, postEnviarMensaje} from '../controllers/messageController.js';
import { soloUsuario } from '../middlewares/roles.js';

const router = express.Router();

router.get('/:userId', soloUsuario, getChatConUsuario);
router.get('/', soloUsuario, getConversaciones);
router.post('/enviar', soloUsuario, postEnviarMensaje);

export default router;