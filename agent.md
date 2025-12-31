# 🤖 Project: Chatbot SaaS RAG (WhatsApp + Gemini)

## 📌 Descripción General
Plataforma SaaS para crear chatbots de WhatsApp inteligentes. Utiliza IA (Google Gemini) y RAG (Retrieval-Augmented Generation) para responder basándose en documentos propios de cada empresa (PDF, CSV).

---

## 🛠 Tech Stack

### Backend (Actual)
- **Runtime:** Node.js
- **Framework:** Express.js (ES Modules)
- **Base de Datos:** Supabase (PostgreSQL)
- **Auth:** Supabase Auth + JWT (para el Admin Dashboard)
- **AI Model:** Google Gemini (`gemini-flash-latest`)
- **WhatsApp Provider:** Evolution API v2
- **File Processing:** `multer`, `pdf-parse`, `csv-parser`

### Frontend (Próximamente)
- **Framework:** Next.js (React)
- **Objetivo:** Dashboard administrativo para gestionar clientes, subir archivos y ver métricas.

---

## 📂 Arquitectura del Backend (`src/`)

### 1. Controladores (`controllers/`)
- **`authController.js`**: Login administrativo y **Registro Público** de nuevos clientes (`POST /register`).
- **`clientController.js`**: CRUD de clientes. Gestión de estados (`pending`, `active`, `disconnected`).
- **`webhookController.js`**: Punto de entrada de mensajes de WhatsApp.
    - Identifica instancia -> Busca Cliente -> Genera Respuesta IA -> Guarda Historial.
- **`adminController.js`**: Manejo de subida de archivos vinculados a un `client_id`.

### 2. Servicios (`services/`)
- **`geminiService.js`**: Lógica de IA. Integra RAG inyectando contexto recuperado en el System Prompt.
- **`supabaseService.js`**:
    - `searchDocuments(query, clientId)`: Búsqueda de texto simple (`ilike`) filtrada por cliente.
    - *Pendiente:* Actualizar a búsqueda vectorial (Embeddings).
- **`fileService.js`**:
    - Sube archivos a Supabase Storage (Bucket: `agency-files`).
    - Procesa PDF (texto completo) y CSV (fila por fila).
    - Guarda en tabla `documents` con metadatos y `client_id`.
- **`evolutionService.js`**: Envío de mensajes a través de Evolution API.

### 3. Rutas (`routes/`)
- **`/api/register`**: Registro público de empresas.
- **`/api/webhook`**: Recepción de mensajes de WhatsApp.
- **`/api/admin/*`**: Rutas protegidas (Login, Aprobación de Clientes, Upload, Configuración).

---

## 🗃️ Esquema de Base de Datos (Supabase)

### Tabla: `clients`
- `id` (UUID): PK
- `business_name` (Text): Nombre del negocio.
- `phone` (Text): Teléfono de contacto.
- `whatsapp_instance_id` (Text): ID en Evolution API.
- `account_status` (Text): `'pending'`, `'active'`, `'suspended'`.
- `knowledge_text` (Text): Contexto base manual.
- `system_prompt` (Text): Personalidad del bot.

### Tabla: `documents`
- `id` (BigInt): PK
- `client_id` (UUID): FK -> clients.id
- `content` (Text): El texto extraído (chunks).
- `metadata` (JSONB): `{ "source": "menu.pdf", "file_url": "..." }`
- `embedding` (Vector): *Actualmente NULL. Preparado para vector(1536) o vector(768).*

---

## 🚀 Estado Actual (Checklist)

- [x] Servidor Express básico y configuración de entorno.
- [x] Integración con Evolution API (Webhook + Envío).
- [x] Integración con Gemini (Chat básico + Historial).
- [x] **Sistema RAG v1**: Subida de archivos (PDF/CSV) y búsqueda por texto (`ilike`).
- [x] **SaaS Workflow**: Registro público -> Estado Pendiente -> Aprobación Admin.
- [x] **Multi-tenancy**: Datos segregados por `client_id`.
- [ ] **RAG v2**: Implementar generación de Embeddings y Búsqueda Vectorial.
- [ ] **Frontend**: Crear Dashboard en Next.js.

## 📝 Reglas de Desarrollo
1.  **Seguridad**: Nunca exponer API Keys. Usar variables de entorno.
2.  **Aislamiento**: Toda consulta a `documents` o `chat_history` DEBE filtrar por `client_id`.
3.  **Convenciones**: Usar ES Modules (`import`/`export`). No usar `require`.
4.  **IA**: Usar `gemini-flash-latest` por velocidad y costo.

---

*Última actualización: 29 de Diciembre de 2025*