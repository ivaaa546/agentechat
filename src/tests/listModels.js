/**
 * Script simple para listar modelos disponibles en Gemini API
 */

import { GoogleGenerativeAI } from '@google/generative-ai';
import { env } from '../config/env.js';

const genAI = new GoogleGenerativeAI(env.GEMINI_API_KEY);

async function listModels() {
    try {
        console.log('Intentando con diferentes nombres de modelos...\n');

        const modelsToTry = [
            'gemini-pro',
            'gemini-1.5-flash',
            'gemini-1.5-flash-002',
            'gemini-1.5-flash-latest',
            'models/gemini-1.5-flash',
            'models/gemini-pro',
        ];

        for (const modelName of modelsToTry) {
            try {
                console.log(`Probando: ${modelName}`);
                const model = genAI.getGenerativeModel({ model: modelName });
                const result = await model.generateContent('Hola');
                const response = await result.response;
                console.log(`✅ ${modelName} FUNCIONA!`);
                console.log(`Respuesta: ${response.text().substring(0, 50)}...\n`);
                break;
            } catch (error) {
                console.log(`❌ ${modelName} falló: ${error.message}\n`);
            }
        }

    } catch (error) {
        console.error('Error:', error.message);
    }
}

listModels();
