/**
 * Script para probar el webhook simulando un mensaje de Evolution API
 * Ejecutar con: node src/tests/testWebhook.js
 */

import axios from 'axios';

const WEBHOOK_URL = 'http://localhost:3000/api/webhook';

// Payload simulado de Evolution API v2
const mockWebhookPayload = {
    instance: 'mi-instancia-test', // Debe coincidir con whatsapp_instance_id en Supabase
    data: {
        key: {
            remoteJid: '5212345678901@s.whatsapp.net',
            fromMe: false,
            id: 'ABC123'
        },
        message: {
            conversation: '¿Cuál es tu horario de atención?'
        },
        messageTimestamp: Date.now()
    }
};

async function testWebhook() {
    console.log('🧪 Probando Webhook...\n');
    console.log('Payload a enviar:', JSON.stringify(mockWebhookPayload, null, 2));
    console.log('');

    try {
        const response = await axios.post(WEBHOOK_URL, mockWebhookPayload, {
            headers: { 'Content-Type': 'application/json' }
        });

        console.log('✅ Respuesta del webhook:', response.data);
        console.log('\n💡 Revisa los logs del servidor para ver el proceso completo');

    } catch (error) {
        console.error('❌ Error al enviar webhook:', error.message);
        if (error.response) {
            console.error('Detalles:', error.response.data);
        }
    }
}

// Health check primero
async function checkHealth() {
    try {
        const response = await axios.get('http://localhost:3000/api/webhook/health');
        console.log('✅ Webhook health check:', response.data);
        console.log('');
    } catch (error) {
        console.error('❌ El servidor no está respondiendo. Asegúrate de ejecutar: npm run dev');
        process.exit(1);
    }
}

// Ejecutar pruebas
(async () => {
    await checkHealth();
    await testWebhook();
})();
