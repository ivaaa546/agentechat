# 🤖 Agente IA WhatsApp & CRM — Atención al Cliente con RAG

Sistema backend escalable en **Node.js y Express** que automatiza la atención al cliente por **WhatsApp** utilizando **Google Gemini** y arquitectura **RAG (Retrieval-Augmented Generation)**. Permite a las empresas subir su propia base de conocimientos (`PDF`, `Excel`, `CSV`) para responder consultas con total precisión.

---

## ✨ Características Principales

- 📲 **Integración con WhatsApp:** Conexión bidireccional en tiempo real mediante **Evolution API**.
- 🧠 **Base de Conocimientos con RAG:** Carga y vectorización de documentos corporativos (`PDF`, `XLSX`, `CSV`) para respuestas basadas en datos reales del negocio.
- 🤖 **Impulsado por Google Gemini:** Comprensión contextual de conversaciones y generación de respuestas naturales.
- 🗄️ **Persistencia y Vectores en Supabase:** Gestión de contactos, historial de conversaciones y búsqueda vectorial con PostgreSQL (`pgvector`).

---

## 🛠️ Stack Tecnológico

- **Backend:** Node.js, Express
- **IA & Embeddings:** Google Gemini API
- **Mensajería WhatsApp:** Evolution API
- **Base de Datos & Vector Store:** Supabase (PostgreSQL + `pgvector`)

---

## 🚀 Instalación y Uso Local

1. **Clonar el repositorio:**
   ```bash
   git clone https://github.com/ivaaa546/agentechat.git
   cd agentechat
   ```

2. **Instalar dependencias:**
   ```bash
   npm install
   ```

3. **Configurar variables de entorno (`.env`):**
   ```env
   PORT=3000
   GEMINI_API_KEY=tu_api_key_de_gemini
   SUPABASE_URL=tu_supabase_url
   SUPABASE_KEY=tu_supabase_key
   EVOLUTION_API_URL=tu_evolution_api_url
   EVOLUTION_API_KEY=tu_evolution_api_key
   ```

4. **Iniciar el servidor:**
   ```bash
   npm run dev
   ```
