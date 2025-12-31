import { createClient } from '@supabase/supabase-js';
import { env } from './env.js';

/**
 * Cliente Admin de Supabase
 * 
 * Regla 4A: Usa siempre la SERVICE_ROLE_KEY
 * El Backend actúa como Administrador; se salta las políticas RLS 
 * (Row Level Security) para procesar la lógica de la IA.
 */
export const supabase = createClient(
    env.SUPABASE_URL,
    env.SUPABASE_SERVICE_ROLE_KEY,
    {
        auth: {
            autoRefreshToken: false,
            persistSession: false,
        },
    }
);
