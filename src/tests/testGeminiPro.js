/**
 * Script rápido para probar si gemini-pro funciona
 */

import { GoogleGenerativeAI } from '@google/generative-ai';
import { env } from '../config/env.js';

const genAI = new GoogleGenerativeAI(env.GEMINI_API_KEY);

async function testGeminiPro() {
    console.log('🧪 Probando modelo gemini-pro...\n');

    try {
        const model = genAI.getGenerativeModel({ model: 'gemini-pro' });
        const result = await model.generateContent('¿Cuál es la capital de Francia?');
        const response = await result.response;
        const text = response.text();

        console.log('✅ ¡gemini-pro funciona!');
        console.log('Respuesta:', text.substring(0, 100) + '...\n');

    } catch (error) {
        console.error('❌ Error:', error.message);
    }
}

testGeminiPro();
