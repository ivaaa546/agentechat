import axios from 'axios';
import { supabase } from '../config/supabase.js';
import { env } from '../config/env.js';

const CLIENT_ID = '756f1688-40b9-4078-a060-e1d155de5690';
// Generar nombre de instancia como lo hace el controlador
const INSTANCE_NAME = `client_${CLIENT_ID.replace(/-/g, '').substring(0, 10)}`;

async function debugInstanceCreation() {
    console.log(`🔍 Debugging para Cliente ID: ${CLIENT_ID}`);
    console.log(`🎯 Nombre de instancia objetivo: ${INSTANCE_NAME}`);

    // 1. Verificar estado actual en BD
    const { data: client, error } = await supabase
        .from('clients')
        .select('*')
        .eq('id', CLIENT_ID)
        .single();

    if (error) {
        console.error('❌ Error leyendo Supabase:', error.message);
        return;
    }
    console.log('📊 Estado actual en BD:', {
        id: client.id,
        whatsapp_instance_id: client.whatsapp_instance_id
    });

    // 2. Intentar crear instancia en Evolution
    console.log('\n🚀 Intentando crear instancia en Evolution API...');
    try {
        const createUrl = `${env.EVOLUTION_API_URL}/instance/create`;
        const payload = {
            instanceName: INSTANCE_NAME,
            qrcode: true,
            integration: 'WHATSAPP-BAILEYS'
        };
        console.log('Sending payload:', payload);

        const response = await axios.post(createUrl, payload, {
            headers: { 'apikey': env.EVOLUTION_API_KEY }
        });

        console.log('✅ Respuesta Evolution:', response.status, response.data);

    } catch (evoError) {
        console.error('⚠️ Error Evolution:', evoError.response?.data || evoError.message);
        // Si ya existe, seguimos
    }

    // 3. Intentar actualizar Supabase
    console.log('\n💾 Intentando actualizar Supabase...');
    const { data: updateData, error: updateError } = await supabase
        .from('clients')
        .update({ whatsapp_instance_id: INSTANCE_NAME })
        .eq('id', CLIENT_ID)
        .select();

    if (updateError) {
        console.error('❌ Error actualizando Supabase:', updateError.message);
    } else {
        console.log('✅ Supabase actualizado:', updateData);
    }
}

debugInstanceCreation();
