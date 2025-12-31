import fs from 'fs';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const pdf = require('pdf-parse');
const csv = require('csv-parser');
const xlsx = require('xlsx');
import { supabase } from '../config/supabase.js';

/**
 * Normaliza las llaves de un objeto (quita acentos, convierte a minúsculas, quita espacios)
 * @param {Object} obj 
 * @returns {Object}
 */
function normalizeObjectKeys(obj) {
    const normalized = {};
    for (const key in obj) {
        if (!key) continue;
        const normalizedKey = key.trim().toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "") // Quitar acentos
            .replace(/\s+/g, '_'); // Espacios por guión bajo
        normalized[normalizedKey] = obj[key];
    }
    return normalized;
}

/**
 * Procesa y guarda un archivo en la base de conocimientos.
 * @param {Object} file - Objeto file de Multer
 * @returns {Promise<Object>} Resultado de la operación
 */
export async function processAndSaveFile(file, clientId) {
    const filePath = file.path;
    let fileUrl = '';

    try {
        console.log(`🚀 Iniciando procesamiento de archivo: ${file.originalname} para Cliente ID: ${clientId}`);

        if (!clientId) {
            throw new Error('El Client ID es obligatorio para procesar archivos.');
        }

        // --- PASO A: Subir archivo a Supabase Storage ---
        const fileContent = fs.readFileSync(filePath);
        // Crear un nombre de archivo limpio para storage
        const storageFileName = `${clientId}/${Date.now()}_${file.originalname.replace(/[^a-zA-Z0-9.-]/g, '_')}`;

        const { data: uploadData, error: uploadError } = await supabase
            .storage
            .from('agency-files')
            .upload(storageFileName, fileContent, {
                contentType: file.mimetype,
                upsert: false
            });

        if (uploadError) {
            throw new Error(`Error subiendo a Storage: ${uploadError.message}`);
        }

        // Obtener URL pública
        const { data: publicUrlData } = supabase
            .storage
            .from('agency-files')
            .getPublicUrl(storageFileName);

        fileUrl = publicUrlData.publicUrl;
        console.log(`✅ Archivo subido a Storage: ${fileUrl}`);


        // --- PASO B: Procesamiento del contenido ---
        let documentsToSave = [];

        if (file.mimetype === 'application/pdf') {
            console.log(' Procesando PDF...');
            const data = await pdf(fileContent);
            const text = data.text;

            if (!text || text.trim().length === 0) {
                throw new Error('No se pudo extraer texto del PDF.');
            }

            documentsToSave.push({
                client_id: clientId,
                content: text,
                metadata: {
                    source: file.originalname,
                    type: 'policy',
                    file_url: fileUrl
                }
            });

        } else if (
            file.mimetype === 'text/csv' ||
            file.mimetype === 'application/csv' ||
            file.mimetype === 'text/x-csv' ||
            file.mimetype === 'application/x-csv' ||
            file.mimetype === 'text/x-comma-separated-values' ||
            file.mimetype === 'text/comma-separated-values'
        ) {
            console.log('📊 Procesando CSV...');

            const rawResults = [];
            await new Promise((resolve, reject) => {
                fs.createReadStream(filePath)
                    .pipe(csv())
                    .on('data', (data) => rawResults.push(data))
                    .on('end', resolve)
                    .on('error', reject);
            });

            // Normalizar y transformar filas a documentos
            documentsToSave = rawResults.map(row => {
                const normalizedRow = normalizeObjectKeys(row);

                // Mapeo robusto con sinónimos
                const nombre = normalizedRow.nombre || normalizedRow.articulo || normalizedRow.producto || normalizedRow.aticulo || 'N/A';
                const descripcion = normalizedRow.descripcion || normalizedRow.detalle || '';
                const precio = normalizedRow.precio || normalizedRow.costo || 'Consultar';
                const stock = normalizedRow.stock || normalizedRow.cantidad || normalizedRow.existencia || 'Consultar';

                const content = `Producto: ${nombre}. 
Descripción: ${descripcion}. 
Precio: ${precio}. 
Stock: ${stock}.`;

                return {
                    client_id: clientId,
                    content: content,
                    metadata: {
                        source: file.originalname,
                        type: 'product',
                        price: precio,
                        file_url: fileUrl
                    }
                };
            });

        } else if (file.mimetype.includes('excel') || file.mimetype.includes('spreadsheet')) {
            console.log('📊 Procesando Excel (.xlsx / .xls)...');

            // Leer buffer con xlsx
            const workbook = xlsx.read(fileContent, { type: 'buffer' });
            const sheetName = workbook.SheetNames[0]; // Usar primera hoja
            const sheet = workbook.Sheets[sheetName];

            // Verificamos si hay una fila de título antes de la cabecera real
            const rowsAsArrays = xlsx.utils.sheet_to_json(sheet, { header: 1 });
            let headerRowIndex = 0;

            // Buscamos la fila que contenga palabras clave de cabecera en las primeras 10 filas
            for (let i = 0; i < Math.min(rowsAsArrays.length, 10); i++) {
                const row = (rowsAsArrays[i] || []).map(c => String(c || '').toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""));
                if (row.includes('articulo') || row.includes('producto') || row.includes('nombre') || row.includes('precio') || row.includes('aticulo')) {
                    headerRowIndex = i;
                    break;
                }
            }

            console.log(`✅ Fila de cabecera Excel detectada en índice: ${headerRowIndex}`);
            const rawResults = xlsx.utils.sheet_to_json(sheet, { range: headerRowIndex });

            console.log(`Filas encontradas en Excel: ${rawResults.length}`);
            if (rawResults.length > 0) console.log('Cabeceras detectadas:', Object.keys(rawResults[0]));

            documentsToSave = rawResults.map(row => {
                const normalizedRow = normalizeObjectKeys(row);

                const nombre = normalizedRow.nombre || normalizedRow.articulo || normalizedRow.producto || normalizedRow.aticulo || normalizedRow.descripcion_articulo || 'N/A';
                const descripcion = normalizedRow.descripcion || normalizedRow.detalle || '';
                const precio = normalizedRow.precio || normalizedRow.costo || 'Consultar';
                const stock = normalizedRow.stock || normalizedRow.cantidad || normalizedRow.existencia || 'Consultar';

                const finalNombre = (nombre === 'N/A' && (descripcion && descripcion.length > 2)) ? descripcion : nombre;

                const content = `Producto: ${finalNombre}. 
Descripción: ${descripcion}. 
Precio: ${precio}. 
Stock: ${stock}.`;

                return {
                    client_id: clientId,
                    content: content,
                    metadata: {
                        source: file.originalname,
                        type: 'product',
                        price: precio,
                        file_url: fileUrl
                    }
                };
            }).filter(doc => !doc.content.includes('Producto: N/A.'));

        } else {
            throw new Error('Tipo de archivo no soportado para extracción de texto.');
        }

        console.log(`📝 Se generaron ${documentsToSave.length} fragmentos/documentos.`);


        // --- Guardar en tabla 'documents' ---
        if (documentsToSave.length > 0) {
            const { error: dbError } = await supabase
                .from('documents')
                .insert(documentsToSave);

            if (dbError) throw new Error(`Error guardando en BD: ${dbError.message}`);
        }

        return { success: true, message: 'Archivo procesado correctamente', count: documentsToSave.length };

    } catch (error) {
        console.error('❌ Error en processAndSaveFile:', error);
        throw error;
    } finally {
        // --- PASO C: Limpieza ---
        try {
            if (fs.existsSync(filePath)) {
                fs.unlinkSync(filePath);
            }
        } catch (cleanupError) {
            console.error('Error al borrar archivo temporal:', cleanupError);
        }
    }
}