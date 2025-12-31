import { supabase } from '../config/supabase.js';
const CLIENT_ID = '756f1688-40b9-4078-a060-e1d155de5690';
async function check() {
    const { data } = await supabase.from('clients').select('whatsapp_instance_id').eq('id', CLIENT_ID).single();
    console.log('INSTANCE ID:', data?.whatsapp_instance_id);
}
check();
