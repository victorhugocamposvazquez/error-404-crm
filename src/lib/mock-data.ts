import {
  ChatMessage,
  Client,
  CrmTemplate,
  Lead,
  Project,
  Task,
  Division,
  TeamMember,
  TrainingDoc,
} from "@/types/crm";

export const TEAM_MEMBERS: TeamMember[] = [
  {
    id: "m-hugo",
    name: "Hugo Campos",
    role: "admin",
    roleLabel: "Dirección & Producto",
    email: "hugo@error404.studio",
    initials: "HC",
    avatarBg: "#E3EFEA",
  },
  {
    id: "m-clara",
    name: "Clara Méndez",
    role: "comercial",
    roleLabel: "Captación & Cuentas",
    email: "clara@error404.studio",
    initials: "CM",
    avatarBg: "#F3E8DF",
  },
  {
    id: "m-diego",
    name: "Diego Roldán",
    role: "pm",
    roleLabel: "Gestión de Proyectos",
    email: "diego@error404.studio",
    initials: "DR",
    avatarBg: "#E8EBF5",
  },
  {
    id: "m-elena",
    name: "Elena Vidal",
    role: "dev",
    roleLabel: "Ingeniería & CRMs",
    email: "elena@error404.studio",
    initials: "EV",
    avatarBg: "#EFEAE2",
  },
];

const RAW_INITIAL_CLIENTS: Omit<Client, "divisionId">[] = [
  {
    id: "cli-1",
    companyName: "Clínica Dental Aura",
    contactName: "Dra. Beatriz Navarro",
    email: "beatriz@clinicaaura.es",
    phone: "+34 612 440 891",
    sector: "Salud & Clínicas",
    status: "activo",
    health: "excelente",
    ownerId: "m-clara",
    notes:
      "Buscan simplificar el seguimiento de primeras visitas y presupuestos de ortodoncia. Valoran mucho la claridad visual para sus recepcionistas.",
    createdAt: "2026-09-14",
  },
  {
    id: "cli-2",
    companyName: "Norte Inmobiliaria",
    contactName: "Javier Solís",
    email: "jsolis@norteinmo.com",
    phone: "+34 644 210 338",
    sector: "Inmobiliaria",
    status: "activo",
    health: "excelente",
    ownerId: "m-hugo",
    notes:
      "Desplegamos nuestro CRM Inmobiliario ya creado con personalización de portales y WhatsApp automático.",
    createdAt: "2026-10-02",
  },
  {
    id: "cli-3",
    companyName: "Vela Arquitectura",
    contactName: "Sofía Serrano",
    email: "sofia@velaarq.es",
    phone: "+34 678 905 112",
    sector: "Arquitectura & Reformas",
    status: "onboarding",
    health: "atencion",
    ownerId: "m-diego",
    notes:
      "Proyecto digital completo: web editorial + portal de seguimiento de obra para sus clientes.",
    createdAt: "2026-11-18",
  },
  {
    id: "cli-4",
    companyName: "Logística Sur Express",
    contactName: "Marcos Delgado",
    email: "mdelgado@surexpress.es",
    phone: "+34 699 301 520",
    sector: "Logística B2B",
    status: "activo",
    health: "excelente",
    ownerId: "m-clara",
    notes:
      "CRM a medida para gestión de flotas comerciales, renovaciones anuales y alertas de incidencias.",
    createdAt: "2026-08-22",
  },
];

const RAW_INITIAL_LEADS: Omit<Lead, "divisionId">[] = [
  {
    id: "lead-1",
    title: "CRM a medida para equipo de 14 comerciales",
    companyName: "Energía Verde Levante",
    contactName: "Raúl Espinosa",
    email: "raul@energiaverdelevante.es",
    phone: "+34 622 184 900",
    serviceType: "crm_medida",
    stage: "propuesta",
    estimatedValue: 18500,
    source: "LinkedIn",
    ownerId: "m-clara",
    nextFollowUp: "2026-12-01",
    nextAction: "Llamada de revisión de propuesta económica a las 16:30",
    notes:
      "Vienen de usar hojas de Excel y Pipedrive. Quieren algo propio sin pagar 14 licencias mensuales caras.",
    createdAt: "2026-11-15",
  },
  {
    id: "lead-2",
    title: "Implantación CRM Clínicas (versión pre-creada)",
    companyName: "Centro Fisio Bienestar",
    contactName: "Laura Pardo",
    email: "laura@fisiobienestar.es",
    phone: "+34 655 782 104",
    serviceType: "crm_producto",
    stage: "discovery",
    estimatedValue: 4200,
    source: "Recomendación",
    ownerId: "m-clara",
    nextFollowUp: "2026-12-01",
    nextAction: "Enviar demo grabada de 4 minutos con su flujo de bonos",
    notes:
      "Vienen recomendados por Clínica Dental Aura. Quieren arrancar en enero.",
    createdAt: "2026-11-24",
  },
  {
    id: "lead-3",
    title: "Web corporativa + configurador de presupuestos",
    companyName: "Carpintería Atelier",
    contactName: "Andrés Mora",
    email: "andres@ateliermadera.es",
    phone: "+34 611 903 442",
    serviceType: "proyecto_digital",
    stage: "contactado",
    estimatedValue: 9600,
    source: "Web",
    ownerId: "m-hugo",
    nextFollowUp: "2026-12-02",
    nextAction: "Agendar sesión de 30 min para ver catálogo de acabados",
    notes: "Les encantó el estilo limpio y minimalista de nuestro portfolio.",
    createdAt: "2026-11-28",
  },
  {
    id: "lead-4",
    title: "CRM Inmobiliario pre-creado para 2 oficinas",
    companyName: "Hábitat Costa",
    contactName: "Patricia Ruiz",
    email: "patricia@habitatcosta.com",
    phone: "+34 680 412 775",
    serviceType: "crm_producto",
    stage: "nuevo",
    estimatedValue: 5400,
    source: "Instagram Ads",
    ownerId: "m-clara",
    nextFollowUp: "2026-12-01",
    nextAction: "Primer contacto telefónico y cualificación",
    notes: "Solicitó información por formulario preguntando tiempos de despliegue.",
    createdAt: "2026-12-01",
  },
  {
    id: "lead-5",
    title: "Portal B2B y CRM de distribuidores",
    companyName: "Bodegas Altamira",
    contactName: "Fernando Gil",
    email: "fgil@bodegasaltamira.es",
    phone: "+34 633 502 199",
    serviceType: "crm_medida",
    stage: "propuesta",
    estimatedValue: 24000,
    source: "Evento Sectorial",
    ownerId: "m-hugo",
    nextFollowUp: "2026-12-03",
    nextAction: "Confirmar integración con su ERP actual antes de firma",
    notes: "Muy interesados en tener chat integrado con sus distribuidores regionales.",
    createdAt: "2026-11-10",
  },
  {
    id: "lead-6",
    title: "CRM de captación de alumnos",
    companyName: "Escuela Diseño Norte",
    contactName: "Nuria Calvo",
    email: "nuria@escuelanorte.edu",
    phone: "+34 677 120 884",
    serviceType: "crm_producto",
    stage: "ganado",
    estimatedValue: 4800,
    source: "Web",
    ownerId: "m-clara",
    nextFollowUp: "2026-12-04",
    nextAction: "Preparar kick-off de onboarding con Diego",
    notes: "Aceptaron la propuesta hoy. Listos para pasar a proyecto.",
    createdAt: "2026-11-05",
  },
];

const RAW_INITIAL_PROJECTS: Omit<Project, "divisionId">[] = [
  {
    id: "proj-1",
    clientId: "cli-1",
    name: "CRM Pacientes y Presupuestos · Aura",
    serviceType: "crm_medida",
    status: "en_curso",
    budget: 16800,
    startDate: "2026-10-10",
    targetDate: "2026-12-18",
    ownerId: "m-diego",
    summary:
      "CRM a medida con embudo de primeras visitas, recordatorios automáticos y panel sereno para recepción y doctores.",
  },
  {
    id: "proj-2",
    clientId: "cli-2",
    name: "Despliegue CRM Inmobiliario Pro",
    serviceType: "crm_producto",
    status: "revision",
    budget: 4900,
    startDate: "2026-11-12",
    targetDate: "2026-12-06",
    ownerId: "m-elena",
    summary:
      "Instalación de nuestra solución CRM Inmobiliario ya creada, carga de 420 propiedades y formación al equipo.",
  },
  {
    id: "proj-3",
    clientId: "cli-3",
    name: "Web Editorial + Portal de Obra",
    serviceType: "proyecto_digital",
    status: "planificacion",
    budget: 11200,
    startDate: "2026-11-25",
    targetDate: "2027-01-20",
    ownerId: "m-diego",
    summary:
      "Sitio web minimalista para el estudio y área privada donde cada propietario consulta avances y planos.",
  },
  {
    id: "proj-4",
    clientId: "cli-4",
    name: "CRM Comercial y Renovaciones B2B",
    serviceType: "crm_medida",
    status: "en_curso",
    budget: 21500,
    startDate: "2026-09-20",
    targetDate: "2026-12-22",
    ownerId: "m-elena",
    summary:
      "Plataforma comercial a medida con alertas de vencimiento de contratos, rutas y chat interno por cuenta.",
  },
];

export const INITIAL_TASKS: Task[] = [
  {
    id: "task-1",
    projectId: "proj-1",
    title: "Diseñar ficha de paciente con historial de presupuestos",
    description:
      "Asegurar tipografía cómoda y botones claros para el equipo de recepción.",
    status: "en_progreso",
    priority: "alta",
    assigneeId: "m-hugo",
    dueDate: "2026-12-02",
  },
  {
    id: "task-2",
    projectId: "proj-1",
    title: "Conectar recordatorios automáticos por email a las 48h",
    description: "Disparar seguimiento suave si un presupuesto sigue abierto.",
    status: "pendiente",
    priority: "media",
    assigneeId: "m-elena",
    dueDate: "2026-12-05",
  },
  {
    id: "task-3",
    projectId: "proj-1",
    title: "Importar base inicial de 1.200 contactos limpios",
    description: "Validar duplicados por teléfono y email antes de subir a Supabase.",
    status: "hecho",
    priority: "media",
    assigneeId: "m-diego",
    dueDate: "2026-11-29",
  },
  {
    id: "task-4",
    projectId: "proj-2",
    title: "Revisión final con Javier antes de abrir a sus 6 agentes",
    description: "Repasar permisos de cartera y notificaciones de nuevos leads.",
    status: "en_revision",
    priority: "alta",
    assigneeId: "m-elena",
    dueDate: "2026-12-01",
  },
  {
    id: "task-5",
    projectId: "proj-2",
    title: "Grabar 3 vídeos cortos de formación para comerciales",
    description: "Máximo 3 minutos cada uno: captación, seguimiento y cierre.",
    status: "pendiente",
    priority: "baja",
    assigneeId: "m-clara",
    dueDate: "2026-12-04",
  },
  {
    id: "task-6",
    projectId: "proj-3",
    title: "Definir arquitectura del portal privado de obra",
    description: "Separar galería de avances, documentos firmados y chat con cliente.",
    status: "en_progreso",
    priority: "alta",
    assigneeId: "m-diego",
    dueDate: "2026-12-03",
  },
  {
    id: "task-7",
    projectId: "proj-4",
    title: "Activar alertas de renovación a 60 días del vencimiento",
    description: "Notificar al comercial asignado en su pantalla de Inicio.",
    status: "en_progreso",
    priority: "media",
    assigneeId: "m-elena",
    dueDate: "2026-12-06",
  },
];

/** Instante de ejemplo: hace `daysAgo` días a la hora indicada. */
function at(daysAgo: number, time: string): string {
  const [h, m] = time.split(":").map(Number);
  const now = Date.now();
  const d = new Date(now);
  d.setDate(d.getDate() - daysAgo);
  d.setHours(h, m, 0, 0);
  // Un mensaje de ejemplo «de hoy» no puede ser del futuro: si a esta hora aún no toca,
  // se deja en los últimos minutos, conservando el orden entre ellos.
  if (d.getTime() > now) return new Date(now - (24 * 60 - (h * 60 + m)) * 1000).toISOString();
  return d.toISOString();
}

const say = (
  id: string,
  entityType: ChatMessage["entityType"],
  entityId: string,
  channel: ChatMessage["channel"],
  sender: { id: string; name: string; role: string; client?: boolean },
  createdAt: string,
  content: string,
  extra: Partial<ChatMessage> = {}
): ChatMessage => ({
  id,
  entityType,
  entityId,
  channel,
  senderId: sender.id,
  senderName: sender.name,
  senderRole: sender.role,
  ...(sender.client ? { isClientAuthor: true } : {}),
  content,
  createdAt,
  ...extra,
});

const HUGO = { id: "m-hugo", name: "Hugo Campos", role: "Dirección & Producto" };
const CLARA = { id: "m-clara", name: "Clara Méndez", role: "Captación & Cuentas" };
const DIEGO = { id: "m-diego", name: "Diego Roldán", role: "Gestión de Proyectos" };
const ELENA = { id: "m-elena", name: "Elena Vidal", role: "Ingeniería & CRMs" };

export const INITIAL_MESSAGES: ChatMessage[] = [
  // CRM Pacientes y Presupuestos · Aura
  say("msg-1", "project", "proj-1", "interno", DIEGO, at(1, "17:40"),
    "He subido el último feedback de Beatriz. Le encantó que las fichas respiren tanto y que no haya tablas apretadas.",
    { reactions: { "👍": ["m-elena", "m-hugo"] } }),
  say("msg-2", "project", "proj-1", "interno", ELENA, at(0, "10:12"),
    "Genial, hoy dejo lista la vista de presupuestos y pasamos a #[Conectar recordatorios automáticos por email a las 48h](t:task-2).",
    { replyToId: "msg-1" }),
  say("msg-8", "project", "proj-1", "interno", DIEGO, at(0, "10:30"),
    "@[Hugo Campos](m:m-hugo) ¿cómo llevas #[Diseñar ficha de paciente con historial de presupuestos](t:task-1)? La entrega es el 18 y #[Clínica Dental Aura](c:cli-1) quiere verla antes.",
    { pinned: true }),
  say("msg-3", "project", "proj-1", "cliente", { id: "cli-1", name: "Dra. Beatriz Navarro", role: "Clínica Dental Aura", client: true }, at(0, "11:20"),
    "¡Hola equipo! Hemos probado el enlace de avance con recepción y están encantadas con lo fácil que se lee todo. ¿Podemos añadir el campo de 'Doctor asignado' en el filtro?"),
  say("msg-4", "project", "proj-1", "cliente", HUGO, at(0, "11:34"),
    "¡Qué alegría leer eso, Beatriz! Por supuesto, hoy mismo dejamos el filtro por doctor activo para que lo veáis mañana."),

  // Despliegue CRM Inmobiliario Pro
  say("msg-9", "project", "proj-2", "interno", CLARA, at(1, "18:05"),
    "Javier comentó que en Q1 quieren ampliar también con la web de captación de propietarios."),
  say("msg-5", "project", "proj-2", "interno", ELENA, at(0, "08:50"),
    "La migración de las 420 propiedades de #[Norte Inmobiliaria](c:cli-2) terminó limpia sin errores. Listos para la revisión de esta tarde.",
    { reactions: { "✅": ["m-clara"] } }),
  say("msg-10", "project", "proj-2", "interno", ELENA, at(0, "09:20"),
    "@[Hugo Campos](m:m-hugo) la #[Revisión final con Javier antes de abrir a sus 6 agentes](t:task-4) es hoy a las 17:00. ¿Te unes?"),

  // CRM Comercial y Renovaciones B2B
  say("msg-11", "project", "proj-4", "interno", ELENA, at(2, "16:10"),
    "Las alertas de renovación ya salen a 60 días. Falta decidir a quién le llegan cuando la cuenta no tiene comercial."),

  // Conversaciones de la ficha del cliente
  say("msg-6", "client", "cli-2", "cliente", { id: "cli-2", name: "Javier Solís", role: "Norte Inmobiliaria", client: true }, at(1, "17:15"),
    "Hola Hugo, ¿a qué hora os viene bien hacer la sesión de formación de los 6 agentes el jueves?"),
  say("msg-7", "client", "cli-2", "interno", CLARA, at(1, "18:05"),
    "Nota comercial: Javier comentó que en Q1 quieren ampliar también con la web de captación de propietarios."),
];

export const INITIAL_TEMPLATES: CrmTemplate[] = [
  {
    id: "tpl-1",
    name: "CRM Clínicas & Salud",
    serviceType: "crm_producto",
    tagline: "Listo para desplegar en 10 días",
    description:
      "Gestión calmada de pacientes, primeras visitas, seguimiento de presupuestos y recordatorios sin fricción para recepción.",
    setupDays: 10,
    basePrice: 4200,
    features: [
      "Embudo de primeras visitas y presupuestos",
      "Ficha de paciente limpia y legible",
      "Recordatorios automáticos de seguimiento",
      "Roles para dirección, doctores y recepción",
    ],
    defaultTasks: [
      "Configurar instancia y marca de la clínica",
      "Importar base de pacientes y tratamientos",
      "Activar recordatorios automáticos",
      "Sesión de formación con recepción",
    ],
  },
  {
    id: "tpl-2",
    name: "CRM Inmobiliario Pro",
    serviceType: "crm_producto",
    tagline: "Listo para desplegar en 12 días",
    description:
      "Captación de propietarios, cruce con compradores, agenda de visitas y seguimiento comercial por agente.",
    setupDays: 12,
    basePrice: 4900,
    features: [
      "Pipeline de captación y ventas separado",
      "Catálogo de inmuebles y demandas",
      "Seguimiento por agente con alertas suaves",
      "Chat interno por operación",
    ],
    defaultTasks: [
      "Desplegar base CRM Inmobiliario",
      "Cargar cartera de propiedades actuales",
      "Configurar permisos por oficina y agente",
      "Formación práctica al equipo comercial",
    ],
  },
  {
    id: "tpl-3",
    name: "CRM a Medida · Arquitectura Base",
    serviceType: "crm_medida",
    tagline: "Diseño e ingeniería 100% personalizada",
    description:
      "Para empresas con operativa propia que necesitan un CRM diseñado a su medida exacta, sin licencias por usuario.",
    setupDays: 45,
    basePrice: 16000,
    features: [
      "Discovery y diseño UX/UI a medida",
      "Base de datos Postgres/Supabase dedicada",
      "Automatizaciones e integraciones con ERP",
      "Chats contextuales y portal de clientes",
    ],
    defaultTasks: [
      "Workshop de discovery y mapa de procesos",
      "Prototipo navegable y validación visual",
      "Desarrollo del núcleo CRM y permisos",
      "Migración de datos y puesta en producción",
    ],
  },
  {
    id: "tpl-4",
    name: "Web Editorial + Portal de Clientes",
    serviceType: "proyecto_digital",
    tagline: "Presencia digital y operativa conectada",
    description:
      "Web moderna enfocada a captación de leads conectados directamente al CRM + área privada para seguimiento de proyectos.",
    setupDays: 30,
    basePrice: 9500,
    features: [
      "Diseño editorial limpio y ultra rápido",
      "Formularios conectados al pipeline",
      "Área privada para entregas y mensajes",
      "Analítica clara sin ruido",
    ],
    defaultTasks: [
      "Definición de estructura y copy",
      "Diseño visual de pantallas clave",
      "Desarrollo frontend y conexión al CRM",
      "Revisión final y lanzamiento",
    ],
  },
];

// ── Divisiones ────────────────────────────────────────────────────────────────
export const INITIAL_DIVISIONS: Division[] = [
  { id: "div-inmo", name: "Inmobiliaria", description: "CRM para agencias inmobiliarias: captación, cartera y visitas.", tone: "info", position: 0 },
  { id: "div-reformas", name: "Reformas", description: "CRM para empresas de reformas: presupuestos, obra y seguimiento.", tone: "warn", position: 1 },
  { id: "div-medida", name: "A medida", description: "CRMs a medida y otros proyectos digitales.", tone: "violet", position: 2 },
];

/** Reparte los datos de ejemplo entre divisiones según de qué hablan. */
function divisionFor(text: string): string {
  const t = text.toLowerCase();
  if (/inmobili|hábitat|habitat|propiedad|agentes/.test(t)) return "div-inmo";
  if (/reforma|carpinter|arquitect|obra|acabados/.test(t)) return "div-reformas";
  return "div-medida";
}

export const INITIAL_CLIENTS: Client[] = RAW_INITIAL_CLIENTS.map((c) => ({
  ...c,
  divisionId: divisionFor(`${c.companyName} ${c.sector}`),
}));
export const INITIAL_LEADS: Lead[] = RAW_INITIAL_LEADS.map((l) => ({
  ...l,
  divisionId: divisionFor(`${l.companyName} ${l.title}`),
}));
export const INITIAL_PROJECTS: Project[] = RAW_INITIAL_PROJECTS.map((p) => ({
  ...p,
  divisionId:
    INITIAL_CLIENTS.find((c) => c.id === p.clientId)?.divisionId ?? divisionFor(p.name),
}));

export const INITIAL_TRAINING: TrainingDoc[] = [
  {
    id: "doc-inmo-guion",
    divisionId: "div-inmo",
    kind: "guion",
    title: "Primera llamada a una agencia",
    updatedAt: "2026-11-24T10:00:00.000Z",
    body: "Objetivo: conseguir una demo de 20 minutos con quien decide.\n\n1. Preséntate y pregunta cuántos agentes tienen y con qué trabajan hoy.\n2. Pregunta qué se les escapa: captaciones que no se siguen, visitas sin registrar, propietarios sin noticias.\n3. Cuenta en una frase lo que hacemos: captación, cartera y visitas en un mismo sitio.\n4. Propón dos huecos concretos para la demo.\n\nNo hables de precio en esta llamada.",
  },
  {
    id: "doc-inmo-objeciones",
    divisionId: "div-inmo",
    kind: "objeciones",
    title: "Objeciones habituales",
    updatedAt: "2026-11-26T09:30:00.000Z",
    body: "«Ya tenemos un CRM.»\nPregunta qué es lo que menos les gusta y cuántos agentes lo usan de verdad cada día.\n\n«Es caro.»\nCompáralo con una sola captación perdida al mes.\n\n«Ahora no es buen momento.»\nOfrece dejar la demo cerrada para dentro de dos semanas.",
  },
  {
    id: "doc-reformas-guion",
    divisionId: "div-reformas",
    kind: "guion",
    title: "Primera llamada a una empresa de reformas",
    updatedAt: "2026-11-25T16:00:00.000Z",
    body: "Objetivo: entender cómo presupuestan y cómo siguen las obras.\n\n1. Pregunta cuántos presupuestos envían al mes y cuántos se cierran.\n2. Pregunta quién avisa al cliente del avance de la obra y cómo.\n3. Cuenta lo que hacemos: presupuestos, fases de obra y avisos al cliente desde un mismo sitio.\n4. Cierra una visita o una demo.",
  },
  {
    id: "doc-reformas-producto",
    divisionId: "div-reformas",
    kind: "producto",
    title: "Qué incluye el CRM de reformas",
    updatedAt: "2026-11-20T12:00:00.000Z",
    body: "Presupuestos por partidas, fases de obra con fotos, calendario de gremios y un enlace para que el cliente vea el avance.",
  },
];
