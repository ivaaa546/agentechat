import { supabase } from '../config/supabase.js';

/**
 * Inicia sesión de un administrador
 */
export const login = async (req, res) => {
    const { email, password } = req.body;

    try {
        if (!email || !password) {
            return res.status(400).json({ error: 'Email y password son requeridos.' });
        }

        const { data, error } = await supabase.auth.signInWithPassword({
            email,
            password,
        });

        if (error) throw error;

        return res.status(200).json({
            message: 'Login exitoso',
            session: data.session,
            user: data.user
        });

    } catch (error) {
        return res.status(401).json({ error: 'Error de autenticación', details: error.message });
    }
};

/**
 * Cierra la sesión actual
 */
export const logout = async (req, res) => {
    try {
        const { error } = await supabase.auth.signOut();
        if (error) throw error;
        return res.status(200).json({ message: 'Sesión cerrada' });
    } catch (error) {
        return res.status(500).json({ error: error.message });
    }
};

/**
 * Solicitud de registro de nuevo cliente (SaaS)
 * Crea un registro en estado 'pending'
 */
export const registerRequest = async (req, res) => {
    const { business_name, email, phone } = req.body;

    try {
        if (!business_name || !email || !phone) {
            return res.status(400).json({ error: 'Todos los campos son obligatorios: business_name, email, phone.' });
        }

        // Insertar cliente con estado pendiente
        const { data, error } = await supabase
            .from('clients')
            .insert([{
                business_name, // Nota: Asegúrate de que tu columna se llame business_name o name en la BD
                contact_email: email, // Asumiendo que guardas el email de contacto
                phone,
                account_status: 'pending',
                whatsapp_status: 'disconnected'
            }])
            .select();

        if (error) throw error;

        return res.status(201).json({
            message: 'Solicitud de registro recibida. Tu cuenta está en revisión.',
            client: data[0]
        });

    } catch (error) {
        console.error('Error en registerRequest:', error);
        return res.status(500).json({ error: 'Error interno al procesar registro.', details: error.message });
    }
};
