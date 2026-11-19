
import express from 'express';

import {postCrearReporte, getPerfilesDenunciados, postDarDeBajaPerfil, postDesestimarDenunciasPerfil} from '../controllers/reportController.js';

const router = express.Router();

router.post('/reportes', postCrearReporte);

router.get('/validador/perfiles', getPerfilesDenunciados);
router.post('/validador/perfiles/dar-de-baja', postDarDeBajaPerfil);
router.post('/validador/perfiles/desestimar', postDesestimarDenunciasPerfil);

export default router;
