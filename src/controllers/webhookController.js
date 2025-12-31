import { supabase } from '../config/supabase.js';
import { generateResponse } from '../services/geminiService.js';
import { sendMessage, findContact, resolveLid, getOwnerJID } from '../services/evolutionService.js';

// Cache para los JIDs de los dueños de las instancias (evita consultas repetitivas)
const instanceOwners = new Map();

/**
 * Controlador de Webhook para mensajes de WhatsApp
 * 
 * Regla 4C: Manejo de Evolution API
 */

/**
 * Procesa mensajes entrantes de WhatsApp
 */
export async function handleWebhook(req, res) {
    try {
        // Responder inmediatamente a Evolution API
        res.status(200).json({ status: 'received' });

        const webhookData = req.body;

        // Solo procesar mensajes nuevos (upsert)
        if (webhookData.event !== 'messages.upsert') {
            return;
        }

        // PASO 1: Validar y extraer datos del webhook
        const { instance, data } = webhookData;

        // Filtrar si no hay datos de mensaje o si el mensaje es de grupo (por ahora solo 1:1)
        if (!data || !data.key || !data.message || data.key.remoteJid.includes('@g.us')) {
            return;
        }

        // Evitar procesar mensajes enviados por el bot
        if (data.key.fromMe) {
            return;
        }

        const instanceId = instance;
        let remoteJid = data.key.remoteJid;

        // --- PREVENCIÓN DE RESPUESTA A UNO MISMO ---
        let ownerJid = instanceOwners.get(instanceId);
        if (!ownerJid) {
            ownerJid = await getOwnerJID(instanceId);
            if (ownerJid) instanceOwners.set(instanceId, ownerJid);
        }

        // Si el remoteJid es el mismo que el dueño, ignoramos para no entrar en bucle
        if (ownerJid && remoteJid.includes(ownerJid.split('@')[0])) {
            console.log(`[Webhook] ⏭ Ignorando mensaje: El destinatario es el propio bot o dueño (${remoteJid})`);
            return;
        }

        // --- MANEJO DE LIDs (Linked Devices - @lid) ---
        if (remoteJid.includes('@lid')) {
            console.log(`[Webhook] ⚠️ LID detectado: ${remoteJid}`);

            // 1. Intentar obtener el número real desde 'participant'
            if (data.key.participant && data.key.participant.includes('@s.whatsapp.net')) {
                console.log(`[Webhook] ✅ Real JID desde participant: ${data.key.participant}`);
                remoteJid = data.key.participant;
            } else {
                // 2. Intentar buscar rápido en la API
                const contactInfo = await findContact(instanceId, remoteJid);
                const fastRealJid = contactInfo?.id || (Array.isArray(contactInfo) && contactInfo[0]?.id);

                if (fastRealJid && fastRealJid.includes('@s.whatsapp.net')) {
                    console.log(`[Webhook] ✅ Real JID desde findContact: ${fastRealJid}`);
                    remoteJid = fastRealJid;
                } else {
                    // 3. Fallback pesado: Escanear lista completa de contactos
                    const slowRealJid = await resolveLid(instanceId, remoteJid);
                    if (slowRealJid) {
                        remoteJid = slowRealJid;
                    } else {
                        console.log(`[Webhook] ⚠️ No se pudo resolver el LID ${remoteJid}. Se intentará usar tal cual.`);
                    }
                }
            }
        }

        // Intentar obtener el texto del mensaje
        let userMessage =
            data.message?.conversation ||
            data.message?.extendedTextMessage?.text ||
            data.message?.imageMessage?.caption ||
            null;

        if (!userMessage) return;

        console.log(`[Webhook] 📩 Mensaje de ${remoteJid}: "${userMessage.substring(0, 50)}..."`);

        // PASO 3: Buscar al cliente en Supabase usando la instancia
        console.log(`🔍 Buscando cliente en DB para instancia: ${instanceId}`);
        const { data: client, error: clientError } = await supabase
            .from('clients')
            .select('*')
            .eq('whatsapp_instance_id', instanceId)
            // .eq('whatsapp_status', 'connected') // Eliminado para evitar bloqueos si el estado no se actualizó
            .single();

        if (clientError) {
            console.error('❌ Error Supabase buscando cliente:', clientError);
        }

        if (!client) {
            console.error('❌ Cliente NO encontrado para la instancia:', instanceId);
            return;
        }

        console.log(`✅ Cliente encontrado: ${client.business_name} (ID: ${client.id})`);

        // PASO 4: Generar respuesta con Gemini usando el knowledge_text del cliente
        let aiResponse;
        try {
            aiResponse = await generateResponse(
                userMessage,
                client.knowledge_text || 'Sin información específica del negocio.',
                client.system_prompt || 'Eres un asistente virtual amable y profesional.',
                client.id // ID del cliente para RAG
            );
            console.log(`🤖 Respuesta generada: ${aiResponse.substring(0, 100)}...`);
        } catch (aiError) {
            console.error(' Error al generar respuesta con IA:', aiError.message);
            if (aiError.message.includes('Quota') || aiError.message.includes('429')) {
                aiResponse = 'Lo siento, mis neuronas están agotadas por hoy (Límite de cuota IA alcanzado). Pero recibí tu mensaje correctamente.';
            } else {
                aiResponse = 'Disculpa, estoy teniendo problemas técnicos. Por favor intenta de nuevo en un momento.';
            }
        }

        // PASO 5: Enviar respuesta usando Evolution Service
        try {
            const sendResult = await sendMessage(instanceId, remoteJid, aiResponse);
            if (sendResult?.skipped) {
                console.log('⏭️ Envío omitido (número no existe o LID irresoluble)');
            } else {
                console.log(' Respuesta enviada exitosamente');
            }
        } catch (sendError) {
            console.error(' Error al enviar mensaje:', sendError.message);
        }

        // PASO 6: Guardar historial en Supabase
        try {
            // Guardar mensaje del usuario
            await supabase.from('chat_history').insert({
                client_id: client.id,
                user_phone: remoteJid,
                role: 'user',
                message: userMessage,
            });

            // Guardar respuesta del asistente
            await supabase.from('chat_history').insert({
                client_id: client.id,
                user_phone: remoteJid,
                role: 'assistant',
                message: aiResponse,
            });

            console.log('💾 Historial guardado en Supabase');
        } catch (historyError) {
            console.error('⚠️ Error al guardar historial:', historyError.message);
            // No bloqueamos el flujo si falla el guardado del historial
        }

        console.log(' Mensaje procesado completamente\n');

    } catch (error) {
        console.error(' Error general en webhook:', error.message);
        console.error(error.stack);
    }
}

/**
 * Endpoint de prueba para verificar que el webhook está funcionando
 * @param {Object} req - Request de Express
 * @param {Object} res - Response de Express
 */
export function webhookHealth(req, res) {
    res.json({
        status: 'ok',
        message: 'Webhook endpoint está funcionando',
        timestamp: new Date().toISOString()
    });
}
