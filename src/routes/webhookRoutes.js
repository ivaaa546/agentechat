import express from 'express';
import { handleWebhook, webhookHealth } from '../controllers/webhookController.js';

const router = express.Router();

/**
 * Rutas del Webhook de WhatsApp
 * Evolution API enviará los mensajes a POST /webhook
 */

// Endpoint principal del webhook
router.post('/', handleWebhook);

// Endpoint de health check
router.get('/health', webhookHealth);

export default router;
