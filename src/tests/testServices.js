/**
 * Script de prueba para validar los servicios
 * Ejecutar con: node src/tests/testServices.js
 */

import { generateResponse } from '../services/geminiService.js';

async function testGeminiService() {
    console.log('=== Probando Servicio de Gemini ===\n');

    const systemPrompt = 'Eres un asistente amable de una cafetería.';
    const contextText = `
    Cafetería El Buen Sabor
    - Horario: Lunes a Viernes de 8am a 8pm
    - Especialidades: Café americano, Cappuccino, Latte
    - Precios: Café americano $30, Cappuccino $45, Latte $50
    - También vendemos pasteles y galletas
  `;
    const userMessage = '¿Cuál es tu horario de atención?';

    try {
        const response = await generateResponse(userMessage, contextText, systemPrompt);
        console.log('\n📝 Pregunta:', userMessage);
        console.log('🤖 Respuesta:', response);
        console.log('\n✅ Prueba exitosa!\n');
    } catch (error) {
        console.error('\n❌ Error en la prueba:', error.message, '\n');
    }
}

// Ejecutar prueba
testGeminiService();
