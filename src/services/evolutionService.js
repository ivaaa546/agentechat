import axios from 'axios';
import { env } from '../config/env.js';

/**
 * Servicio para integración con Evolution API v2
 */

/**
 * Envía un mensaje de texto
 * @param {string} instanceId
 * @param {string} remoteJid
 * @param {string} text
 */
export async function sendMessage(instanceId, remoteJid, text) {
    try {
        const url = `${env.EVOLUTION_API_URL}/message/sendText/${instanceId}`;

        // Determinar el destino correcto
        const target = remoteJid.includes('@') ? remoteJid : `${remoteJid}@s.whatsapp.net`;

        // Los LIDs NO pueden recibir mensajes directamente via Evolution API v2 (da error 400)
        if (target.includes('@lid')) {
            console.log(`⚠️ Registro: Intento de envío a LID ${target} saltado (no soportado para envío)`);
            return { skipped: true, reason: 'lid_not_supported' };
        }

        // Verificar existencia para números normales
        const exists = await checkNumberExists(instanceId, target);
        if (!exists) {
            console.log(`⚠️ Registro: El número ${target} no parece existir en WhatsApp.`);
            return { skipped: true, reason: 'number_not_exists' };
        }

        const payload = {
            number: target,
            text: text,
            delay: 1000,
            linkPreview: true
        };

        const headers = {
            'Content-Type': 'application/json',
            'apikey': env.EVOLUTION_API_KEY,
        };

        console.log(`[Evolution] Enviando mensaje a: ${target}`);
        const response = await axios.post(url, payload, { headers });
        console.log(`✅ Mensaje enviado a ${target}`);
        return response.data;
    } catch (error) {
        console.error('❌ Error al enviar mensaje via Evolution API:', error.message);
        if (error.response) {
            console.error('Detalles:', JSON.stringify(error.response.data, null, 2));
        }
        throw error;
    }
}

/**
 * Busca información de un contacto en Evolution API v2
 * Útil para verificar si un JID (incluyendo LID) existe en los contactos
 */
export async function findContact(instanceId, jid) {
    try {
        // Endpoint correcto en v2: POST /chat/findContacts/{instance}
        const url = `${env.EVOLUTION_API_URL}/chat/findContacts/${instanceId}`;
        const headers = {
            'apikey': env.EVOLUTION_API_KEY,
            'Content-Type': 'application/json'
        };

        const payload = {
            where: {
                id: jid
            }
        };

        const response = await axios.post(url, payload, { headers });

        // La API devuelve un array de contactos
        const data = response.data;
        if (Array.isArray(data) && data.length > 0) {
            console.log(`✅ Contacto encontrado: ${data[0].name || data[0].pushName || 'Sin nombre'} (${jid})`);
            return data[0];
        }

        console.log(`⚠️ Contacto ${jid} no encontrado en la lista de contactos.`);
        return null;

    } catch (error) {
        console.error(`⚠️ Error buscando contacto ${jid}:`, error.message);
        return null;
    }
}

/**
 * Intenta resolver un LID a un JID real buscando en todos los contactos
 */
export async function resolveLid(instanceId, lid) {
    try {
        // En v2.2.3, si findContacts con 'id' falla o da 404, listamos todos
        // El endpoint findContacts sin 'where' suele devolver la lista
        const url = `${env.EVOLUTION_API_URL}/chat/findContacts/${instanceId}`;
        const headers = {
            'apikey': env.EVOLUTION_API_KEY,
            'Content-Type': 'application/json'
        };

        console.log(`🔍 Intentando listar contactos para resolver LID ${lid}...`);
        const response = await axios.post(url, {}, { headers }); // Enviar vacío para traer todos

        const contacts = Array.isArray(response.data) ? response.data : (response.data.data || []);

        // Buscamos un contacto cuyo id o lid coincida
        const contact = contacts.find(c => c.id === lid || c.lid === lid || c.number === lid.split('@')[0]);

        if (contact && contact.id && contact.id.includes('@s.whatsapp.net')) {
            console.log(`✅ LID ${lid} resuelto a ${contact.id} (Nombre: ${contact.pushName || 'N/A'})`);
            return contact.id;
        }

        return null;
    } catch (error) {
        console.error(`❌ Error en resolveLid (v2):`, error.message);
        return null;
    }
}

/**
 * Obtiene el JID del dueño de la instancia
 */
export async function getOwnerJID(instanceId) {
    try {
        const url = `${env.EVOLUTION_API_URL}/instance/connectionState/${instanceId}`;
        const headers = { 'apikey': env.EVOLUTION_API_KEY };

        const response = await axios.get(url, { headers });
        const data = response.data?.instance || response.data;

        const owner = data.ownerJid || data.owner || data.number;
        if (owner) {
            return owner.split(':')[0] + '@s.whatsapp.net';
        }
        return null;
    } catch (error) {
        console.error('❌ Error obteniendo Owner JID:', error.message);
        return null;
    }
}

/**
 * Verifica si un número de teléfono o JID existe en WhatsApp
 * @param {string} instanceId
 * @param {string} number - Número/JID (ej. 5491112345678, 5491112345678@s.whatsapp.net, 123@lid)
 * @returns {boolean} true si existe, false si no
 */
export async function checkNumberExists(instanceId, number) {
    try {
        // Para LIDs (@lid), asumimos que existen ya que son JIDs válidos de WhatsApp
        if (number.includes('@lid')) {
            console.log(`✅ Asumiendo que LID ${number} existe (JID válido)`);
            return true;
        }

        const url = `${env.EVOLUTION_API_URL}/chat/whatsappNumbers/${instanceId}`;
        const headers = {
            'Content-Type': 'application/json',
            'apikey': env.EVOLUTION_API_KEY,
        };

        // Extraer solo números del JID si incluye @
        const cleanNumber = number.replace('@s.whatsapp.net', '').replace('@lid', '');

        const payload = {
            numbers: [cleanNumber]
        };

        const response = await axios.post(url, payload, { headers });
        const data = response.data;

        // La respuesta típica es un array de objetos con { exists: true/false, jid: "...", number: "..." }
        if (Array.isArray(data) && data.length > 0) {
            const result = data[0];
            return result.exists === true;
        }

        return false;
    } catch (error) {
        console.error(`⚠️ Error verificando existencia del número ${number}:`, error.message);
        // En caso de error, asumimos que no existe para evitar envíos fallidos
        return false;
    }
}

/**
 * Obtiene el estado de la instancia
 */
export async function getInstanceStatus(instanceId) {
    try {
        const url = `${env.EVOLUTION_API_URL}/instance/connectionState/${instanceId}`;
        const headers = { 'apikey': env.EVOLUTION_API_KEY };
        const response = await axios.get(url, { headers });
        return response.data;
    } catch (error) {
        console.error(`❌ Error al obtener estado de instancia ${instanceId}:`, error.message);
        throw error;
    }
}
