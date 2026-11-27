import express from 'express';
import {getNotification, postMarcarLeida} from '../controllers/notificationController.js';
import { soloUsuario } from '../middlewares/roles.js';

const router = express.Router();

router.get('/notifications', soloUsuario, getNotification);
router.post('/notifications/:id/leer', soloUsuario, postMarcarLeida);

export default router;