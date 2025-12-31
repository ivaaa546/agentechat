import { processAndSaveFile } from '../services/fileService.js';

export const uploadFile = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'No se ha subido ningún archivo.' });
        }

        const { client_id } = req.body;
        if (!client_id) {
            return res.status(400).json({ error: 'Falta el parámetro client_id.' });
        }

        const result = await processAndSaveFile(req.file, client_id);

        return res.status(200).json({
            message: 'Archivo subido y procesado exitosamente.',
            details: result
        });

    } catch (error) {
        console.error('Error en controlador uploadFile:', error);
        return res.status(500).json({ 
            error: 'Error interno al procesar el archivo.', 
            details: error.message 
        });
    }
};
