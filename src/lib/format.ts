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
    bg: "bg-[#EEF1FB]",
    text: "text-[#3B4A9C]",
    border: "border-[#DCE2F6]",
  },
  crm_producto: {
    label: "CRM ya creado",
    shortLabel: "CRM pre-creado",
    bg: "bg-[#ECF5F2]",
    text: "text-[#255A4C]",
    border: "border-[#D0E6DE]",
  },
  proyecto_digital: {
    label: "Proyecto digital",
    shortLabel: "Proyecto digital",
    bg: "bg-[#FDF4E7]",
    text: "text-[#9A5B13]",
    border: "border-[#F5E0C2]",
  },
};

export const LEAD_STAGE_META: Record<
  LeadStage,
  { label: string; dot: string; bg: string; text: string }
> = {
  nuevo: {
    label: "Nuevo lead",
    dot: "bg-[#78716C]",
    bg: "bg-[#F3F1EC]",
    text: "text-[#44403C]",
  },
  contactado: {
    label: "Contactado",
    dot: "bg-[#3B82F6]",
    bg: "bg-[#EFF6FF]",
    text: "text-[#1D4ED8]",
  },
  discovery: {
    label: "Discovery",
    dot: "bg-[#8B5CF6]",
    bg: "bg-[#F5F3FF]",
    text: "text-[#6D28D9]",
  },
  propuesta: {
    label: "Propuesta enviada",
    dot: "bg-[#D97706]",
    bg: "bg-[#FEF6E7]",
    text: "text-[#B45309]",
  },
  ganado: {
    label: "Ganado",
    dot: "bg-[#2F6F5E]",
    bg: "bg-[#ECF5F2]",
    text: "text-[#255A4C]",
  },
  perdido: {
    label: "Descartado",
    dot: "bg-[#A8A29E]",
    bg: "bg-[#F5F5F4]",
    text: "text-[#78716C]",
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
    bg: "bg-[#F3F1EC]",
    text: "text-[#57534E]",
    dot: "bg-[#8A847C]",
  },
  en_curso: {
    label: "En curso",
    bg: "bg-[#ECF5F2]",
    text: "text-[#255A4C]",
    dot: "bg-[#2F6F5E]",
  },
  revision: {
    label: "En revisión",
    bg: "bg-[#FDF4E7]",
    text: "text-[#9A5B13]",
    dot: "bg-[#D97706]",
  },
  entregado: {
    label: "Entregado",
    bg: "bg-[#EEF1FB]",
    text: "text-[#3B4A9C]",
    dot: "bg-[#4F46E5]",
  },
  pausado: {
    label: "Pausado",
    bg: "bg-[#F5F5F4]",
    text: "text-[#78716C]",
    dot: "bg-[#A8A29E]",
  },
};

export const TASK_STATUS_META: Record<
  TaskStatus,
  { label: string; bg: string; text: string }
> = {
  pendiente: { label: "Pendiente", bg: "bg-[#F3F1EC]", text: "text-[#57534E]" },
  en_progreso: { label: "En progreso", bg: "bg-[#ECF5F2]", text: "text-[#255A4C]" },
  en_revision: { label: "En revisión", bg: "bg-[#FDF4E7]", text: "text-[#9A5B13]" },
  hecho: { label: "Completada", bg: "bg-[#EEF5F0]", text: "text-[#256D49]" },
};

export const TASK_PRIORITY_META: Record<
  TaskPriority,
  { label: string; bg: string; text: string }
> = {
  baja: { label: "Baja", bg: "bg-[#F5F4F0]", text: "text-[#78716C]" },
  media: { label: "Media", bg: "bg-[#FDF4E7]", text: "text-[#9A5B13]" },
  alta: { label: "Alta", bg: "bg-[#FDEEEE]", text: "text-[#B43C3C]" },
};

export const CLIENT_STATUS_META: Record<
  ClientStatus,
  { label: string; bg: string; text: string }
> = {
  activo: { label: "Activo", bg: "bg-[#ECF5F2]", text: "text-[#255A4C]" },
  onboarding: { label: "Onboarding", bg: "bg-[#EEF1FB]", text: "text-[#3B4A9C]" },
  pausado: { label: "Pausado", bg: "bg-[#F3F1EC]", text: "text-[#78716C]" },
};

export const CLIENT_HEALTH_META: Record<
  ClientHealth,
  { label: string; dot: string; text: string }
> = {
  excelente: { label: "Relación excelente", dot: "bg-[#2F6F5E]", text: "text-[#255A4C]" },
  atencion: { label: "Requiere atención", dot: "bg-[#D97706]", text: "text-[#9A5B13]" },
  riesgo: { label: "En riesgo", dot: "bg-[#C24141]", text: "text-[#B43C3C]" },
};
