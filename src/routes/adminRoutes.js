import express from 'express';
import * as authController from '../controllers/authController.js';
import * as clientController from '../controllers/clientController.js';
import { uploadFile } from '../controllers/adminController.js';
import { upload } from '../middlewares/upload.js';

const router = express.Router();

// --- Rutas de Autenticación ---
router.post('/login', authController.login);
router.post('/logout', authController.logout);

// --- Rutas de Gestión de Clientes ---
// GET soporta ?status=pending
router.get('/clients', clientController.getClients);
router.post('/clients', clientController.createClient);
// Actualizar cliente (PUT para compatibilidad con frontend)
router.put('/clients/:id', clientController.updateClient);
router.post('/clients/:id', clientController.updateClient); // Alias para POST

// Obtener QR de conexión
router.get('/clients/:id/qr', clientController.getClientQR);

// Aprobar cliente
router.put('/clients/:clientId/approve', clientController.approveClient);

// --- Rutas de Archivos (Conocimiento) ---
router.post('/upload', upload.single('file'), uploadFile);

export default router;
