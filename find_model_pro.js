
import { GoogleGenerativeAI } from '@google/generative-ai';
import dotenv from 'dotenv';

dotenv.config();

const candidates = [
    'gemini-1.5-pro-latest',
    'gemini-1.5-pro',
    'gemini-1.5-pro-001',
    'gemini-1.5-pro-002',
    'gemini-pro', // Legacy 1.0
];

async function findWorkingModel() {
    const apiKey = process.env.GEMINI_API_KEY;
    const genAI = new GoogleGenerativeAI(apiKey);

    console.log("🔍 Buscando un modelo PRO con cuota disponible...");

    for (const modelName of candidates) {
        process.stdout.write(`Probando ${modelName}... `);
        try {
            const model = genAI.getGenerativeModel({ model: modelName });
            const result = await model.generateContent("Test corto.");
            console.log(`✅ ¡ÉXITO!`);
            console.log(`💡 Usa este modelo: ${modelName}`);
            return; 
        } catch (error) {
            console.log(`❌ Falló (${error.message.substring(0, 50)}...)`);
        }
    }
}

findWorkingModel();
