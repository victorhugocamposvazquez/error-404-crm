# Product Definition — Error 404 · Studio CRM

## 1. Visión del Producto
**Error 404 · Studio CRM** es el CRM operativo y comercial interno de **Error 404**, diseñado para gestionar de extremo a extremo la captación outbound, el embudo de ventas, la cartera de clientes, la entrega de proyectos, el chat de equipo y la formación comercial, todo organizado por **Divisiones (líneas de negocio)** dentro de un único espacio de trabajo.

A diferencia de CRMs genéricos recargados, prioriza la **velocidad operativa diaria** (llamadas en frío con guion y precios de la competencia a la vista, paso directo a oportunidad, conversión a cliente/proyecto sin duplicados y comunicación contextual por proyecto).

## 2. Usuarios y Roles
- **Dirección (`admin`)**: visión global de todas las divisiones, gestión de equipo e invitaciones, renombrado del espacio de trabajo y acceso a todos los proyectos/chats.
- **Captación / Comercial (`comercial`)**: gestión de cola de llamadas diaria (**Hoy**), prospección masiva, seguimiento de **Oportunidades** (Tablero y Lista) y registro de actividad comercial.
- **Gestión de Proyectos (`pm`)**: coordinación de **Proyectos**, hitos, tareas y comunicación con clientes y equipo.
- **Desarrollo (`dev`)**: ejecución de tareas técnicas y seguimiento en los chats internos de proyecto.

## 3. Capacidades Principales (Estado Actual)
1. **Divisiones (Líneas de negocio)**
   - Entornos diferenciados con su propio color y ámbito (`useScope()`): **Inmobiliaria**, **Reformas**, **Frío Industrial** y **Estudio / A medida**, además de la vista consolidada **Todas las divisiones**.
   - Selector persistente en la parte superior de la navegación que filtra Hoy, Oportunidades, Empresas, Proyectos, Chat, Prospección y Formación.
2. **Prospección Outbound y Cola de Llamadas**
   - Base de decenas de miles de empresas públicas captadas en España (`public.prospects`, paginada en servidor, +21.600 inmobiliarias cargadas).
   - Puntuación 0–100 como **prioridad de llamada** (`contactabilidad /40`, `presencia /25`, `oportunidad /35`).
   - Registro de llamadas (`prospect_events`) con reprogramación automática (*No contesta*), deshacer última llamada (`undoCallPatch`), asignación de propietario y conversión directa a oportunidad (*Interesada*).
   - Inteligencia comercial integrada: detección del software inmobiliario actual (Inmovilla, Inmoweb, Ego Real Estate, Witei, Ghestia, HabitatSoft, Sooprema, Idealista Tools) con **planes públicos y cuota inicial** resaltados en la ficha y en el guion de apertura.
3. **Empresas Unificadas (`ClientesView`)**
   - Vista unificada en tres pestañas: **Clientes**, **En oportunidad** y **Prospectos** (reutilizando la misma base, lista paginada y ficha lateral `ProspectCard` de Prospección).
   - Enlace por identificador (`leads.client_id`) para evitar duplicar empresas al convertir oportunidades.
4. **Oportunidades / Captación (`CaptacionView`)**
   - Vista en **Tablero (Kanban)** y **Lista agrupada**, con historial persistente de actividades (`lead_activities`: llamadas, correos, reuniones y notas) visible para todo el equipo.
   - Conversión a cliente y proyecto en un paso (heredando división y creando tarea inicial).
5. **Hoy (`InicioView`)**
   - Centro diario personal: seguimientos vencidos, tareas pendientes y cola de llamadas priorizada.
6. **Proyectos, Tareas y Catálogo (`ProyectosView`, `CatalogoView`)**
   - Gestión de proyectos por estado, tareas con prioridad/fecha, plantillas de CRMs/servicios desplegables con tareas predefinidas.
7. **Chat Contextual de Equipo (`MensajesView`, `src/components/chat/`)**
   - Chat estilo WhatsApp por proyecto (canal interno) y conversación con cliente (`Thread`), con menciones `@[Nombre](m:id)`, enlaces `#[Título](c|p|t|l:id)`, órdenes `/tarea`, `/recordar`, `/estado`, `/fijar`, reacciones, fijados y vista rápida `Peek` sin salir del chat.
8. **Formación Comercial (`FormacionView`)**
   - Guiones, manejo de objeciones, producto y procesos por división (`training_docs`), enlazados directamente desde las oportunidades.
9. **Equipo, Acceso y Ajustes (`EquipoView`, `AuthGate`, `AccountSettingsDialog`)**
   - Autenticación multi-workspace con Supabase Auth + invitaciones por correo (`workspace_invites` + `accept_invites()`).
   - Popup de ajustes de perfil, correo, contraseña, apariencia (claro/oscuro) y renombrado de la empresa/espacio desde el icono superior.

## 4. Fuentes de Verdad Externas
- **Backlog e issues**: Linear proyecto `Error 404 · Studio CRM` (`P-HUG-1`).
- **Decisiones de arquitectura y diseño (ADR)**: documento «Decisiones de arquitectura y diseño (ADR)» en Linear.
- **Reglas de colaboración entre agentes**: `AGENTS.md` en la raíz del repositorio.
