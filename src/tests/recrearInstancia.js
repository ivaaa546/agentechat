/**
 * Script para eliminar y recrear una instancia de Evolution API
 * Esto fuerza la generación de un nuevo QR code
 */

import axios from 'axios';

const EVOLUTION_URL = 'http://localhost:8080';
const API_KEY = 'MI_API_KEY_SECRETA';
const INSTANCE_NAME = 'prueba_1';

async function recrearInstancia() {
    const headers = {
        'apikey': API_KEY,
        'Content-Type': 'application/json'
    };

    console.log('🗑️  Eliminando instancia antigua...');
    try {
        await axios.delete(`${EVOLUTION_URL}/instance/delete/${INSTANCE_NAME}`, { headers });
        console.log('✅ Instancia eliminada\n');
    } catch (error) {
        console.log('⚠️  Instancia no existía o ya fue eliminada\n');
    }

    // Esperar un segundo
    await new Promise(resolve => setTimeout(resolve, 1000));

    console.log('🔄 Creando nueva instancia...');
    try {
        const response = await axios.post(`${EVOLUTION_URL}/instance/create`, {
            instanceName: INSTANCE_NAME,
            qrcode: true,
            integration: 'WHATSAPP-BAILEYS'
        }, { headers });

        console.log('✅ Instancia creada!\n');

        if (response.data.qrcode) {
            console.log('📱 QR CODE ENCONTRADO!');
            console.log('=====================================');
            console.log('Base64:', response.data.qrcode.base64?.substring(0, 100) + '...');
            console.log('\n🔗 Copia este base64 completo y pégalo en el navegador:');
            console.log(response.data.qrcode.base64);
            console.log('=====================================\n');
        } else {
            console.log('⚠️  QR no incluido en respuesta. Consultando...\n');

            // Esperar un segundo
            await new Promise(resolve => setTimeout(resolve, 1000));

            // Obtener QR
            const qrResponse = await axios.get(`${EVOLUTION_URL}/instance/connect/${INSTANCE_NAME}`, { headers });

            if (qrResponse.data.base64) {
                console.log('📱 QR CODE ENCONTRADO!');
                console.log('=====================================');
                console.log('🔗 Copia este base64 completo y pégalo en el navegador:');
                console.log(qrResponse.data.base64);
                console.log('=====================================\n');
            }
        }

    } catch (error) {
        console.error('❌ Error:', error.response?.data || error.message);
    }
}

recrearInstancia();
