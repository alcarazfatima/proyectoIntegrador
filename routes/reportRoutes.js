import express from 'express';
import { postCrearReporte } from '../controllers/reportController.js';

const router = express.Router();

router.post('/reportes', postCrearReporte);

export default router;