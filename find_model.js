
import { GoogleGenerativeAI } from '@google/generative-ai';
import dotenv from 'dotenv';

dotenv.config();

const candidates = [
    'gemini-2.0-flash-lite-preview-02-05',
    'gemini-2.0-flash-lite-preview',
    'gemini-exp-1206',
    'gemini-2.0-flash-exp',
    'gemini-2.5-flash-preview-tts' // A veces funcionan para texto
];

async function findWorkingModel() {
    const apiKey = process.env.GEMINI_API_KEY;
    const genAI = new GoogleGenerativeAI(apiKey);

    console.log("🔍 Buscando un modelo con cuota disponible...");

    for (const modelName of candidates) {
        process.stdout.write(`Probando ${modelName}... `);
        try {
            const model = genAI.getGenerativeModel({ model: modelName });
            const result = await model.generateContent("Test corto.");
            const response = await result.response;
            console.log(`✅ ¡ÉXITO!`);
            console.log(`💡 Usa este modelo: ${modelName}`);
            return; // Terminar al encontrar uno
        } catch (error) {
            if (error.message.includes('429') || error.message.includes('quota')) {
                console.log(`❌ Cuota excedida.`);
            } else if (error.message.includes('404')) {
                console.log(`❌ No encontrado/No soportado.`);
            } else {
                console.log(`❌ Error: ${error.message.split(':')[0]}`);
            }
        }
    }
    console.log("⚠️ No se encontraron modelos disponibles en la lista de candidatos.");
}

findWorkingModel();
