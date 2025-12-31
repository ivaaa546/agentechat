
import { GoogleGenerativeAI } from '@google/generative-ai';
import dotenv from 'dotenv';

dotenv.config();

async function testSpecificModel(modelName) {
    const apiKey = process.env.GEMINI_API_KEY;
    const genAI = new GoogleGenerativeAI(apiKey);
    try {
        const model = genAI.getGenerativeModel({ model: modelName });
        const result = await model.generateContent("Responder con un solo punto.");
        console.log(`✅ ${modelName} funciona.`);
        return true;
    } catch (e) {
        console.log(`❌ ${modelName} falló: ${e.message.substring(0, 50)}...`);
        return false;
    }
}

async function run() {
    const models = ['gemini-1.5-flash', 'gemini-1.5-flash-8b', 'gemini-1.0-pro'];
    for (const m of models) {
        if (await testSpecificModel(m)) return;
    }
}
run();
