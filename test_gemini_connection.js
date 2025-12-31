
import { GoogleGenerativeAI } from '@google/generative-ai';
import dotenv from 'dotenv';

dotenv.config();

async function testGemini() {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
        console.error('❌ No se encontró GEMINI_API_KEY en .env');
        return;
    }

    const genAI = new GoogleGenerativeAI(apiKey);
    const modelName = 'gemini-flash-lite-latest';

    console.log(`🔍 Probando conexión con modelo: ${modelName}`);

    try {
        const model = genAI.getGenerativeModel({ model: modelName });
        const result = await model.generateContent("Hola, esto es una prueba de conexión. Responde con 'OK' si me recibes.");
        const response = await result.response;
        console.log(`✅ Respuesta exitosa: ${response.text()}`);
    } catch (error) {
        console.error('❌ Error conectando con Gemini:', error.message);
        if (error.response) {
            console.error('Detalles:', error.response);
        }
    }
}

testGemini();
