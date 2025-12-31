/**
 * Punto de entrada alternativo del proyecto
 * 
 * NOTA: El punto de entrada principal es src/app.js
 * Este archivo existe por compatibilidad con package.json
 * pero el servidor ya se inicia desde src/app.js
 */

import './src/app.js';

// Ruta de prueba
app.get('/', (req, res) => {
    res.json({
        message: 'Backend de Chatbots con IA - API funcionando',
        status: 'ok'
    });
});
