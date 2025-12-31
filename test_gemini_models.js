
import { GoogleGenerativeAI } from '@google/generative-ai';
import dotenv from 'dotenv';

dotenv.config();

async function listModels() {
    const apiKey = process.env.GEMINI_API_KEY;
    const genAI = new GoogleGenerativeAI(apiKey); // No especificamos modelo aquí

    // La librería cliente actual podría no tener un método directo 'listModels' expuesto fácilmente en la clase principal
    // o requiere usar el ModelManager si existe.
    // Sin embargo, el error anterior sugirió "Call ListModels".
    
    // Intentaremos una llamada REST directa para listar modelos si la librería no ayuda,
    // pero primero intentemos un modelo más estándar como 'gemini-pro' para ver si ese funciona.
    
    console.log("Intentando con 'gemini-pro'...");
    try {
        const model = genAI.getGenerativeModel({ model: 'gemini-pro' });
        const result = await model.generateContent("Test");
        console.log("✅ 'gemini-pro' funciona.");
    } catch (e) {
        console.log("❌ 'gemini-pro' falló:", e.message);
    }
}

listModels();
