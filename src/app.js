import express from 'express';
import cors from 'cors';
import { env } from './config/env.js';
import apiRouter from './routes/api.js';

const app = express();

// Middlewares globales
app.use(cors());
app.use(express.json({ limit: '100mb' }));
app.use(express.urlencoded({ extended: true, limit: '100mb' }));

// Rutas de la API
app.use('/api', apiRouter);

// Iniciar servidor
const PORT = env.PORT;
app.listen(PORT, '0.0.0.0', () => {
    console.log(` Servidor corriendo en http://localhost:${PORT}`);
    console.log(` Evolution API URL: ${env.EVOLUTION_API_URL}`);
});

export default app;
