import { supabase } from '../config/supabase.js';

/**
 * Busca documentos relevantes en la base de conocimientos.
 * Utiliza búsqueda de texto simple (ilike) en la columna 'content'.
 * 
 * @param {string} query - El término o frase a buscar.
 * @param {string} clientId - ID del cliente para filtrar los documentos.
 * @returns {Promise<string>} - Contenido combinado de los documentos encontrados.
 */
export async function searchDocuments(query, clientId) {
    try {
        if (!query || !clientId) return '';

        // 1. Limpiar y fragmentar la consulta en palabras clave
        // Quitamos palabras de parada (stop words) comunes en consultas de precios
        const stopWords = ['precio', 'cuanto', 'venden', 'tiene', 'tienes', 'donde', 'estos', 'esta', 'estara', 'costo', 'valor', 'lista', 'inventario'];

        const words = query.toLowerCase()
            .replace(/[.,/#!$%^&*;:{}=\-_`~()¿?]/g, "")
            .split(/\s+/)
            .filter(word => word.length > 3 && !stopWords.includes(word)); // Solo palabras significativas que no sean stop words

        if (words.length === 0) {
            // Si no hay palabras largas, intentamos con la consulta original limpia
            words.push(query.toLowerCase().trim());
        }

        console.log(`🔍 Buscando palabras clave: ${words.join(', ')}`);

        // 2. Realizar búsquedas por cada palabra clave
        // Nota: En una implementación ideal usaríamos pgvector o Full Text Search.
        // Aquí optimizamos la búsqueda iterativa para mejorar el acierto.
        let allMatches = [];

        for (const word of words.slice(0, 5)) { // Limitamos a las primeras 5 palabras clave
            const { data, error } = await supabase
                .from('documents')
                .select('content')
                .eq('client_id', clientId)
                .ilike('content', `%${word}%`)
                .limit(2);

            if (!error && data) {
                allMatches = [...allMatches, ...data];
            }
        }

        // Eliminar duplicados si los hay
        const uniqueContent = [...new Set(allMatches.map(doc => doc.content))];

        if (uniqueContent.length === 0) {
            console.log('⚠️ No se encontraron coincidencias para las palabras clave.');
            return '';
        }

        // Combinar los contenidos encontrados (máximo 5 para no saturar el contexto)
        const combinedContent = uniqueContent.slice(0, 5).join('\n\n');

        console.log(`✅ Documentos encontrados para "${query}": ${uniqueContent.length} fragmentos.`);
        return combinedContent;

    } catch (err) {
        console.error('Error inesperado en searchDocuments:', err.message);
        return '';
    }
}
