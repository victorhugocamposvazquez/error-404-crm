import {
  ClientHealth,
  ClientStatus,
  LeadStage,
  ProjectStatus,
  ServiceType,
  TaskPriority,
  TaskStatus,
} from "@/types/crm";

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("es-ES", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0,
    useGrouping: "always",
  }).format(amount);
}

export function formatDateES(dateStr: string): string {
  if (!dateStr) return "Sin fecha";
  let date: Date;
  if (dateStr.includes("T")) {
    date = new Date(dateStr);
    if (Number.isNaN(date.getTime())) return dateStr;
  } else {
    const [year, month, day] = dateStr.split("-").map(Number);
    if (!year || !month || !day) return dateStr;
    date = new Date(year, month - 1, day);
  }
  return new Intl.DateTimeFormat("es-ES", {
    day: "numeric",
    month: "short",
  }).format(date);
}

/**
 * Hora de un mensaje a partir de su instante ISO: "Hoy · 12:30", "Ayer · 09:10"
 * o "3 dic · 18:02". Los textos que ya vienen formateados se devuelven tal cual.
 */
/** Hora de un instante: «09:45». */
export function formatClock(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("es-ES", { hour: "2-digit", minute: "2-digit" }).format(date);
}

/** Día de una conversación (AAAA-MM-DD): «Hoy», «Ayer» o «lunes, 30 de noviembre». */
export function formatDayLabel(day: string): string {
  const [y, m, d] = day.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  const now = new Date();
  const days = Math.round((new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime() - date.getTime()) / 86_400_000);
  if (days === 0) return "Hoy";
  if (days === 1) return "Ayer";
  return new Intl.DateTimeFormat("es-ES", { weekday: "long", day: "numeric", month: "long" }).format(date);
}

export function formatMessageTime(value: string): string {
  if (!/^\d{4}-\d{2}-\d{2}T/.test(value)) return value;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const time = new Intl.DateTimeFormat("es-ES", { hour: "2-digit", minute: "2-digit" }).format(date);
  const startOf = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((startOf(new Date()) - startOf(date)) / 86_400_000);
  if (days === 0) return `Hoy · ${time}`;
  if (days === 1) return `Ayer · ${time}`;
  const dayLabel = new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "short" }).format(date);
  return `${dayLabel} · ${time}`;
}

export const SERVICE_TYPE_META: Record<
  ServiceType,
  { label: string; shortLabel: string; bg: string; text: string; border: string }
> = {
  crm_medida: {
    label: "CRM a medida",
    shortLabel: "CRM a medida",
    bg: "bg-info-soft",
    text: "text-info",
    border: "border-info-line",
  },
  crm_producto: {
    label: "CRM ya creado",
    shortLabel: "CRM pre-creado",
    bg: "bg-ok-soft",
    text: "text-ok",
    border: "border-ok-line",
  },
  proyecto_digital: {
    label: "Proyecto digital",
    shortLabel: "Proyecto digital",
    bg: "bg-warn-soft",
    text: "text-warn",
    border: "border-warn-line",
  },
};

export const LEAD_STAGE_META: Record<
  LeadStage,
  { label: string; dot: string; bg: string; text: string }
> = {
  nuevo: {
    label: "Nuevo lead",
    dot: "bg-[#78716C]",
    bg: "bg-hover",
    text: "text-ink-2",
  },
  contactado: {
    label: "Contactado",
    dot: "bg-[#3B82F6]",
    bg: "bg-info-soft",
    text: "text-info",
  },
  discovery: {
    label: "Discovery",
    dot: "bg-[#8B5CF6]",
    bg: "bg-violet-soft",
    text: "text-violet",
  },
  propuesta: {
    label: "Propuesta enviada",
    dot: "bg-[#D97706]",
    bg: "bg-warn-soft",
    text: "text-warn",
  },
  ganado: {
    label: "Ganado",
    dot: "bg-[#2F6F5E]",
    bg: "bg-ok-soft",
    text: "text-ok",
  },
  perdido: {
    label: "Descartado",
    dot: "bg-[#A8A29E]",
    bg: "bg-hover",
    text: "text-ink-3",
  },
};

export const ACTIVE_PIPELINE_STAGES: LeadStage[] = [
  "nuevo",
  "contactado",
  "discovery",
  "propuesta",
  "ganado",
];

export const PROJECT_STATUS_META: Record<
  ProjectStatus,
  { label: string; bg: string; text: string; dot: string }
> = {
  planificacion: {
    label: "Planificación",
    bg: "bg-hover",
    text: "text-ink-2",
    dot: "bg-[#8A847C]",
  },
  en_curso: {
    label: "En curso",
    bg: "bg-ok-soft",
    text: "text-ok",
    dot: "bg-[#2F6F5E]",
  },
  revision: {
    label: "En revisión",
    bg: "bg-warn-soft",
    text: "text-warn",
    dot: "bg-[#D97706]",
  },
  entregado: {
    label: "Entregado",
    bg: "bg-info-soft",
    text: "text-info",
    dot: "bg-[#4F46E5]",
  },
  pausado: {
    label: "Pausado",
    bg: "bg-hover",
    text: "text-ink-3",
    dot: "bg-[#A8A29E]",
  },
};

export const TASK_STATUS_META: Record<
  TaskStatus,
  { label: string; bg: string; text: string }
> = {
  pendiente: { label: "Pendiente", bg: "bg-hover", text: "text-ink-2" },
  en_progreso: { label: "En progreso", bg: "bg-ok-soft", text: "text-ok" },
  en_revision: { label: "En revisión", bg: "bg-warn-soft", text: "text-warn" },
  hecho: { label: "Completada", bg: "bg-ok-soft", text: "text-ok" },
};

export const TASK_PRIORITY_META: Record<
  TaskPriority,
  { label: string; bg: string; text: string }
> = {
  baja: { label: "Baja", bg: "bg-hover", text: "text-ink-3" },
  media: { label: "Media", bg: "bg-warn-soft", text: "text-warn" },
  alta: { label: "Alta", bg: "bg-danger-soft", text: "text-danger" },
};

export const CLIENT_STATUS_META: Record<
  ClientStatus,
  { label: string; bg: string; text: string }
> = {
  activo: { label: "Activo", bg: "bg-ok-soft", text: "text-ok" },
  onboarding: { label: "Onboarding", bg: "bg-info-soft", text: "text-info" },
  pausado: { label: "Pausado", bg: "bg-hover", text: "text-ink-3" },
};

export const CLIENT_HEALTH_META: Record<
  ClientHealth,
  { label: string; dot: string; text: string }
> = {
  excelente: { label: "Relación excelente", dot: "bg-[#2F6F5E]", text: "text-ok" },
  atencion: { label: "Requiere atención", dot: "bg-[#D97706]", text: "text-warn" },
  riesgo: { label: "En riesgo", dot: "bg-[#C24141]", text: "text-danger" },
};
