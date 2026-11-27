import express from 'express';
import { postMeInteresa } from '../controllers/interestController.js';
import { soloUsuario } from '../middlewares/roles.js';

const router = express.Router();

router.post('/me-interesa', soloUsuario, postMeInteresa);

export default router;