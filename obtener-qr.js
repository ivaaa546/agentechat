import axios from 'axios';
import fs from 'fs';

const API_KEY = 'MI_API_KEY_SECRETA';
const BASE_URL = 'http://localhost:8080';

async function obtenerQR() {
    try {
        console.log('Conectando a Evolution API...\n');

        // Listar instancias
        const { data: instances } = await axios.get(`${BASE_URL}/instance/fetchInstances`, {
            headers: { 'apikey': API_KEY }
        });

        if (instances.length === 0) {
            console.log('No hay instancias. Creando una nueva...\n');
            const createResponse = await axios.post(`${BASE_URL}/instance/create`, {
                instanceName: 'chatbot_1',
                qrcode: true,
                integration: 'WHATSAPP-BAILEYS'
            }, {
                headers: { 'apikey': API_KEY, 'Content-Type': 'application/json' }
            });

            console.log('Instancia creada:', createResponse.data.instance?.instanceName);
        }

        // Obtener la primera instancia
        const instance = instances[0]?.name || 'chatbot_1';
        console.log(`\nObteniendo QR para instancia: ${instance}\n`);

        // Método 1: Conectar
        try {
            const { data } = await axios.get(`${BASE_URL}/instance/connect/${instance}`, {
                headers: { 'apikey': API_KEY }
            });

            if (data.base64) {
                console.log('='.repeat(60));
                console.log('QR CODE ENCONTRADO!');
                console.log('='.repeat(60));
                console.log('\n📱 COPIA TODO ESTO Y PÉGALO EN EL NAVEGADOR:\n');
                console.log(data.base64);
                console.log('\n' + '='.repeat(60));

                // Guardar en archivo HTML
                const html = `
<!DOCTYPE html>
<html>
<head>
    <title>QR Code - WhatsApp</title>
    <style>
        body {
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            min-height: 100vh;
            margin: 0;
            background: #111;
            color: white;
            font-family: Arial, sans-serif;
        }
        h1 { color: #25D366; }
        img { max-width: 400px; border: 10px solid white; border-radius: 20px; }
        p { margin-top: 20px; font-size: 18px; }
    </style>
</head>
<body>
    <h1>📱 Escanea este QR con WhatsApp</h1>
    <img src="${data.base64}" alt="QR Code">
    <p>WhatsApp → Configuración → Dispositivos vinculados → Vincular dispositivo</p>
</body>
</html>
`;
                fs.writeFileSync('qr-code.html', html);
                console.log('\n✅ QR guardado en: qr-code.html');
                console.log('👉 Abre ese archivo en tu navegador para ver el QR\n');
            } else {
                console.log('❌ No se encontró el QR. Respuesta:', JSON.stringify(data, null, 2));
            }
        } catch (error) {
            console.log('El endpoint /connect no funcionó. Probando /qr...');

            // Método 2: QR endpoint
            const { data } = await axios.get(`${BASE_URL}/instance/qr/${instance}`, {
                headers: { 'apikey': API_KEY }
            });
            console.log('Respuesta /qr:', JSON.stringify(data, null, 2));
        }

    } catch (error) {
        console.error('❌ Error:', error.response?.data || error.message);
    }
}

obtenerQR();
