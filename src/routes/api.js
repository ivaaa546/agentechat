import express from 'express';
import webhookRoutes from './webhookRoutes.js';
import adminRoutes from './adminRoutes.js';
import { registerRequest } from '../controllers/authController.js';

const router = express.Router();

/**
 * Router principal de la API
 * Agrupa todas las rutas bajo /api
 */

// Rutas públicas
router.post('/register', registerRequest);

// Rutas del webhook bajo /api/webhook
router.use('/webhook', webhookRoutes);

// Rutas administrativas bajo /api/admin
router.use('/admin', adminRoutes);

export default router;
