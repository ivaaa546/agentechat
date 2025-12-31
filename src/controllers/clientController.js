import { supabase } from '../config/supabase.js';
import axios from 'axios';
import { env } from '../config/env.js';

/**
 * Obtener todos los clientes
 * Soporta filtrado por estado: ?status=pending
 */
export const getClients = async (req, res) => {
    try {
        const { status } = req.query;

        let query = supabase.from('clients').select('*');

        if (status) {
            query = query.eq('account_status', status);
        }

        const { data, error } = await query;

        if (error) throw error;
        return res.status(200).json(data);
    } catch (error) {
        return res.status(500).json({ error: error.message });
    }
};

/**
 * Crear un nuevo cliente (negocio) - Método Admin directo
 */
export const createClient = async (req, res) => {
    const { name, phone, knowledge_text, system_prompt } = req.body;

    try {
        const { data, error } = await supabase
            .from('clients')
            .insert([{
                name, // Mantenemos compatibilidad con columna existente
                phone,
                knowledge_text,
                system_prompt,
                account_status: 'active' // Creado por admin, nace activo
            }])
            .select();

        if (error) throw error;
        return res.status(201).json(data[0]);
    } catch (error) {
        return res.status(500).json({ error: error.message });
    }
};

/**
 * Actualizar configuración de un cliente
 */
export const updateClient = async (req, res) => {
    const { id } = req.params;
    const updates = req.body;

    try {
        const { data, error } = await supabase
            .from('clients')
            .update(updates)
            .eq('id', id)
            .select();

        if (error) throw error;
        return res.status(200).json(data[0]);
    } catch (error) {
        return res.status(500).json({ error: error.message });
    }
};

/**
 * Aprobar un cliente (cambiar estado a active)
 */
export const approveClient = async (req, res) => {
    const { clientId } = req.params;

    try {
        const { data, error } = await supabase
            .from('clients')
            .update({ account_status: 'active' })
            .eq('id', clientId)
            .select();

        if (error) throw error;

        if (!data || data.length === 0) {
            return res.status(404).json({ error: 'Cliente no encontrado' });
        }

        return res.status(200).json({
            message: 'Cliente aprobado exitosamente',
            client: data[0]
        });
    } catch (error) {
        return res.status(500).json({ error: error.message });
    }
};

/**
 * Obtener QR para vincular WhatsApp
 * Proxy hacia Evolution API
 */
export const getClientQR = async (req, res) => {
    const { id } = req.params;
    let currentInstanceName = null; // Variable de alcance superior para el catch

    try {
        // 1. Obtener la instancia del cliente
        const { data: client, error } = await supabase
            .from('clients')
            .select('id, whatsapp_instance_id')
            .eq('id', id)
            .single();

        if (error || !client) {
            return res.status(404).json({ error: 'Cliente no encontrado.' });
        }

        currentInstanceName = client.whatsapp_instance_id;
        let qrCode = null;
        let responseData = {};

        // 2. Si NO tiene instancia, crear una nueva
        if (!currentInstanceName) {
            currentInstanceName = `client_${client.id.replace(/-/g, '').substring(0, 10)}`; // Nombre seguro
            console.log(`🆕 Creando nueva instancia para cliente: ${currentInstanceName}`);

            try {
                const createUrl = `${env.EVOLUTION_API_URL}/instance/create`;
                const createResponse = await axios.post(createUrl, {
                    instanceName: currentInstanceName,
                    qrcode: true,
                    integration: 'WHATSAPP-BAILEYS'
                }, {
                    headers: { 'apikey': env.EVOLUTION_API_KEY }
                });

                // Guardar en Supabase
                await supabase
                    .from('clients')
                    .update({ whatsapp_instance_id: currentInstanceName })
                    .eq('id', id);

                responseData = createResponse.data;
                // Al crear, a veces el QR viene directo en response.data.qrcode.base64
                if (responseData.qrcode && responseData.qrcode.base64) {
                    qrCode = responseData.qrcode.base64;
                }

            } catch (createError) {
                // Si ya existe (puedo pasar si falló la actualización en BD antes), intentamos usarla
                console.log('⚠️ La instancia podría ya existir, intentando conectar...');
            }
        }

        // 3. Solicitar QR de conexión (si no lo obtuvimos al crear)
        if (!qrCode) {
            const connectUrl = `${env.EVOLUTION_API_URL}/instance/connect/${currentInstanceName}`;
            console.log(`📡 Solicitando QR a: ${connectUrl}`);

            const connectResponse = await axios.get(connectUrl, {
                headers: { 'apikey': env.EVOLUTION_API_KEY }
            });

            responseData = connectResponse.data;
            qrCode = responseData.base64 || responseData.qrcode?.base64;
        }

        // 4. Devolver respuesta
        return res.status(200).json({
            ...responseData,
            qr: qrCode
        });

    } catch (error) {
        // Manejo específico: Si la instancia no existe en Evolution (404) pero sí en BD (o intentamos usarla)
        // Usamos currentInstanceName que guardamos antes del error
        if (error.response && error.response.status === 404 && currentInstanceName) {
            console.log(`⚠️ La instancia ${currentInstanceName} no existe (404). Recreando...`);
            try {
                const createUrl = `${env.EVOLUTION_API_URL}/instance/create`;
                const createResponse = await axios.post(createUrl, {
                    instanceName: currentInstanceName,
                    qrcode: true,
                    integration: 'WHATSAPP-BAILEYS'
                }, {
                    headers: { 'apikey': env.EVOLUTION_API_KEY }
                });

                const responseData = createResponse.data;
                const qrCode = responseData.qrcode?.base64;

                console.log('✅ Enviando QR recuperado al frontend');
                return res.status(200).json({
                    ...responseData,
                    qr: qrCode
                });

            } catch (recreateError) {
                console.error('❌ Error fatal recreando instancia:', recreateError.message);
                return res.status(500).json({ error: 'No se pudo recuperar la instancia. Contacte soporte.' });
            }
        }

        console.error('❌ Error obteniendo QR:', error.message);
        if (error.response) {
            return res.status(error.response.status).json(error.response.data);
        }
        return res.status(500).json({ error: error.message });
    }
};
