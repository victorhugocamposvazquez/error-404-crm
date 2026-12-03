export type ServiceType = "crm_medida" | "crm_producto" | "proyecto_digital";

export type LeadStage =
  | "nuevo"
  | "contactado"
  | "discovery"
  | "propuesta"
  | "ganado"
  | "perdido";

export type ProjectStatus =
  | "planificacion"
  | "en_curso"
  | "revision"
  | "entregado"
  | "pausado";

export type TaskStatus = "pendiente" | "en_progreso" | "en_revision" | "hecho";
export type TaskPriority = "baja" | "media" | "alta";

export type ClientStatus = "activo" | "onboarding" | "pausado";
export type ClientHealth = "excelente" | "atencion" | "riesgo";

export type ChatEntityType = "project" | "client";
export type ChatChannel = "interno" | "cliente";

export type DivisionTone = "info" | "violet" | "warn" | "ok" | "danger" | "muted";

/** División: una línea de negocio con su propio entorno (oportunidades, clientes, proyectos y formación). */
export interface Division {
  id: string;
  name: string;
  description: string;
  tone: DivisionTone;
  position: number;
}

export type TrainingKind = "guion" | "objeciones" | "producto" | "proceso";

/** Documento de formación de una división, para comerciales y teleoperadores. */
export interface TrainingDoc {
  id: string;
  divisionId: string;
  title: string;
  kind: TrainingKind;
  body: string;
  updatedAt: string;
}

export type MemberRole = "admin" | "comercial" | "pm" | "dev";

/** Invitación pendiente a un espacio de trabajo (solo la ve Dirección). */
export interface Invite {
  id: string;
  email: string;
  role: MemberRole;
}

export interface TeamMember {
  id: string;
  name: string;
  role: MemberRole;
  roleLabel: string;
  email: string;
  initials: string;
  avatarBg: string;
}

export interface Lead {
  id: string;
  divisionId: string;
  /** La empresa (cliente) a la que pertenece, cuando ya existe su ficha. */
  clientId?: string;
  title: string;
  companyName: string;
  contactName: string;
  email: string;
  phone: string;
  serviceType: ServiceType;
  stage: LeadStage;
  estimatedValue: number;
  source: string;
  ownerId: string;
  nextFollowUp: string; // YYYY-MM-DD
  nextAction: string;
  notes: string;
  createdAt: string;
}

export interface Client {
  id: string;
  divisionId: string;
  companyName: string;
  contactName: string;
  email: string;
  phone: string;
  sector: string;
  status: ClientStatus;
  health: ClientHealth;
  ownerId: string;
  notes: string;
  createdAt: string;
}

export interface Project {
  id: string;
  divisionId: string;
  clientId: string;
  templateId?: string;
  name: string;
  serviceType: ServiceType;
  status: ProjectStatus;
  budget: number;
  startDate: string;
  targetDate: string;
  ownerId: string;
  summary: string;
  /** Equipo asignado, además de quien lo lleva. Su chat es de este equipo. */
  memberIds?: string[];
}

export interface Task {
  id: string;
  projectId: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  assigneeId: string;
  dueDate: string;
}

export interface ChatMessage {
  id: string;
  entityType: ChatEntityType;
  entityId: string;
  channel: ChatChannel;
  senderId: string;
  senderName: string;
  senderRole: string;
  isClientAuthor?: boolean;
  /**
   * Texto del mensaje. Las personas nombradas van como `@[Nombre](m:id)` y las
   * fichas enlazadas como `#[Título](c|p|t|l:id)` (cliente, proyecto, tarea, oportunidad).
   */
  content: string;
  createdAt: string; // ISO
  /** «system»: aviso automático (tarea completada, cambio de estado…). */
  kind?: "user" | "system";
  /** mensaje al que responde */
  replyToId?: string;
  /** emoji → personas que han reaccionado */
  reactions?: Record<string, string[]>;
  editedAt?: string;
  /** borrado por su autor: se conserva el hueco, no el texto */
  deleted?: boolean;
  pinned?: boolean;
  /** tarea creada a partir de este mensaje */
  taskId?: string;
}

export interface CrmTemplate {
  id: string;
  name: string;
  serviceType: ServiceType;
  tagline: string;
  description: string;
  setupDays: number;
  basePrice: number;
  features: string[];
  defaultTasks: string[];
}

export type ActiveView =
  | "inicio"
  | "prospeccion"
  | "captacion"
  | "clientes"
  | "proyectos"
  | "mensajes"
  | "catalogo"
  | "formacion"
  | "equipo";
