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
  content: string;
  createdAt: string; // ISO or readable time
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
  | "captacion"
  | "clientes"
  | "proyectos"
  | "mensajes"
  | "catalogo"
  | "equipo";
