# 💻 Project: Chatbot SaaS Frontend (Next.js)

## 📌 Descripción
Panel de administración (Dashboard) para que los dueños de negocios gestionen sus chatbots, carguen documentos, vean el historial de mensajes y aprueben nuevos registros.

---

## 🛠 Tech Stack Recomendado
- **Framework:** Next.js 14+ (App Router)
- **Lenguaje:** TypeScript / JavaScript
- **Styling:** Tailwind CSS + Shadcn/UI (Componentes modernos)
- **State Management:** TanStack Query (React Query) para llamadas a la API.
- **Iconos:** Lucide React.
- **Auth:** Integración con Supabase Auth (Shared session con el backend).

---

## 🗺️ Estructura de Vistas (Vistas Principales)

### 1. Public / Auth
- `/login`: Acceso para administradores.
- `/register`: Formulario público para nuevos negocios (envía a `POST /api/register`).

### 2. Admin Dashboard (Protected)
- `/admin/overview`: Métricas rápidas (mensajes enviados, clientes activos, solicitudes pendientes).
- `/admin/requests`: Lista de clientes en estado `pending` con botón de **Aprobar**.
- `/admin/clients`: Directorio de clientes registrados.
- `/admin/clients/[id]`: Detalle del cliente, configuración de `system_prompt` y `knowledge_text`.

### 3. Knowledge Base
- `/admin/clients/[id]/upload`: Zona de Drag & Drop para subir PDFs y CSVs (conecta con `POST /api/admin/upload`).
- `/admin/clients/[id]/documents`: Lista de archivos cargados y procesados.

---

## 🔌 Conexión con el Backend
- **Base URL:** `http://localhost:3000/api` (o la URL de producción).
- **Endpoints Clave:**
  - `POST /register`: Solicitud de acceso.
  - `POST /admin/login`: Inicio de sesión.
  - `GET /admin/clients?status=pending`: Listar solicitudes.
  - `PUT /admin/clients/:id/approve`: Activar cuenta.
  - `POST /admin/upload`: Subida de archivos (Multipart/form-data con `client_id`).

---

## 🎨 Guía de Estilo y UX
- **Modo:** Dark Mode / Light Mode mediante `next-themes`.
- **Feedback:** Uso de Toasts (Sonner o React Hot Toast) para confirmar subidas de archivos y aprobaciones.
- **Layout:** Sidebar lateral persistente en la sección administrativa.

---

## 📝 Reglas de Desarrollo Frontend
1. **Validación:** Validar formularios en el lado del cliente (Zod + React Hook Form).
2. **Seguridad:** Almacenar tokens de sesión de forma segura o usar Supabase Auth Helpers.
3. **Optimización:** Usar Server Components donde sea posible para mayor velocidad.
4. **Responsividad:** El Dashboard debe ser 100% Mobile Friendly (para que el admin gestione desde el celular).

---
*Última actualización: 29 de Diciembre de 2025*
