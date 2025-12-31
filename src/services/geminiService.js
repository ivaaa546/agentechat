import { GoogleGenerativeAI } from '@google/generative-ai';
import { env } from '../config/env.js';
import { searchDocuments } from './supabaseService.js';

/**
 * Servicio de IA - Google Gemini
 * 
 * Regla 4B: 
 * - Modelo: gemini-1.5-flash (Optimizado para velocidad/costo)
 * - Estrategia de Prompting: Inyecta clients.knowledge_text directamente en el prompt del sistema
 * - Manejo de Errores: Envuelve siempre las llamadas a la IA en bloques try/catch
 * 
 * NOTA: El nombre exacto del modelo puede variar según la versión de la API.
 * Nombres comunes: 'gemini-1.5-flash-002', 'gemini-1.5-flash', 'gemini-pro'
 * Verifica que tu GEMINI_API_KEY funcione correctamente.
 */

const genAI = new GoogleGenerativeAI(env.GEMINI_API_KEY);

/**
 * Genera una respuesta usando Google Gemini
 * @param {string} userMessage - Mensaje del usuario
 * @param {string} contextText - Texto de contexto del negocio (knowledge_text del cliente)
 * @param {string} systemPrompt - Prompt del sistema que define el comportamiento del bot
 * @returns {Promise<string>} Respuesta generada por la IA
 */
export async function generateResponse(userMessage, contextText, systemPrompt, clientId) {
    try {
        // Inicializar el modelo (usando gemini-flash-lite-latest por memoria del usuario)
        const model = genAI.getGenerativeModel({
            model: 'gemini-flash-lite-latest',
        });

        // Buscar información relevante en documentos (RAG)
        const documentContext = await searchDocuments(userMessage, clientId);
        const augmentedContext = documentContext
            ? `${contextText}\n\nINFORMACIÓN ADICIONAL ENCONTRADA:\n${documentContext}`
            : contextText;

        // Construir el prompt completo inyectando el contexto enriquecido
        const fullPrompt = `
${systemPrompt}

CONTEXTO DEL NEGOCIO:
${augmentedContext}

---

INSTRUCCIONES:
- Responde basándote ÚNICAMENTE en el contexto del negocio proporcionado arriba.
- Si la pregunta no puede responderse con la información disponible, indica amablemente que no tienes esa información.
- Mantén un tono profesional y amigable.
- Respuestas concisas y claras.

PREGUNTA DEL USUARIO:
${userMessage}
`.trim();

        console.log(' Generando respuesta con Gemini...');

        // Generar contenido
        const result = await model.generateContent(fullPrompt);
        const response = await result.response;
        const text = response.text();

        console.log(' Respuesta generada exitosamente');
        return text;

    } catch (error) {
        console.error(' Error al generar respuesta con Gemini:', error.message);

        // Manejo de errores específicos
        if (error.message?.includes('API key')) {
            throw new Error('Error de autenticación con Gemini API. Verifica tu API key.');
        }

        if (error.message?.includes('quota')) {
            throw new Error('Cuota de API de Gemini excedida. Intenta nuevamente más tarde.');
        }

        // Error genérico
        throw new Error(`Error en el servicio de IA: ${error.message}`);
    }
}

/**
 * Genera una respuesta con historial de conversación
 * @param {Array<{role: string, message: string}>} chatHistory - Historial de la conversación
 * @param {string} contextText - Texto de contexto del negocio
 * @param {string} systemPrompt - Prompt del sistema
 * @returns {Promise<string>} Respuesta generada por la IA
 */
export async function generateResponseWithHistory(chatHistory, contextText, systemPrompt, clientId) {
    try {
        const model = genAI.getGenerativeModel({
            model: 'gemini-flash-lite-latest',
        });

        // Extraer el último mensaje del usuario para la búsqueda
        const lastUserMessage = chatHistory.slice().reverse().find(msg => msg.role === 'user')?.message || '';

        // Buscar información relevante en documentos (RAG)
        const documentContext = await searchDocuments(lastUserMessage, clientId);
        const augmentedContext = documentContext
            ? `${contextText}\n\nINFORMACIÓN ADICIONAL ENCONTRADA:\n${documentContext}`
            : contextText;

        // Construir el prompt con historial
        let conversationContext = chatHistory.map(msg => {
            const role = msg.role === 'user' ? 'USUARIO' : 'ASISTENTE';
            return `${role}: ${msg.message}`;
        }).join('\n\n');

        const fullPrompt = `
${systemPrompt}

CONTEXTO DEL NEGOCIO:
${augmentedContext}

---

HISTORIAL DE CONVERSACIÓN:
${conversationContext}

---

INSTRUCCIONES:
- Responde basándote en el contexto del negocio y el historial de la conversación.
- Mantén coherencia con las respuestas anteriores.
- Si la pregunta no puede responderse con la información disponible, indica amablemente que no tienes esa información.
`.trim();

        console.log(' Generando respuesta con historial...');

        const result = await model.generateContent(fullPrompt);
        const response = await result.response;
        const text = response.text();

        console.log(' Respuesta con historial generada exitosamente');
        return text;

    } catch (error) {
        console.error(' Error al generar respuesta con historial:', error.message);
        throw new Error(`Error en el servicio de IA: ${error.message}`);
    }
}
