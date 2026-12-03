// Historial local de actividad comercial (llamadas, correos, reuniones y notas).
// Se guarda por navegador en localStorage; cuando se añada la tabla en Supabase se podrá sincronizar igual que el chat.

export type ActivityKind = "llamada" | "email" | "reunion" | "nota";

export type CallOutcome = "contesto" | "no_contesto" | "reunion" | "descartado";

export interface LeadActivity {
  id: string;
  leadId: string;
  kind: ActivityKind;
  outcome?: CallOutcome;
  authorName: string;
  summary: string;
  createdAt: string; // ISO
}

const STORAGE_KEY = "error404_lead_activities_v1";

export const CALL_OUTCOME_META: Record<
  CallOutcome,
  { label: string; nextDays: number; defaultNextAction: string }
> = {
  contesto: {
    label: "Contestó",
    nextDays: 3,
    defaultNextAction: "Seguimiento tras llamada",
  },
  no_contesto: {
    label: "No contestó",
    nextDays: 1,
    defaultNextAction: "Volver a llamar (no contestó)",
  },
  reunion: {
    label: "Reunión agendada",
    nextDays: 2,
    defaultNextAction: "Preparar reunión de discovery",
  },
  descartado: {
    label: "Descartado",
    nextDays: 0,
    defaultNextAction: "",
  },
};

export const ACTIVITY_KIND_LABEL: Record<ActivityKind, string> = {
  llamada: "Llamada",
  email: "Correo",
  reunion: "Reunión",
  nota: "Nota",
};

const SEED_ACTIVITIES: LeadActivity[] = [
  {
    id: "act-seed-1",
    leadId: "lead-1",
    kind: "reunion",
    authorName: "Clara Méndez",
    summary: "Presentación de alcance con Raúl. Pide desglose por fases antes de aprobar.",
    createdAt: "2026-12-01T16:20:00.000Z",
  },
  {
    id: "act-seed-2",
    leadId: "lead-2",
    kind: "llamada",
    outcome: "contesto",
    authorName: "Clara Méndez",
    summary: "Llamada de cualificación de 15 min. Quieren el CRM de Clínicas pre-creado en enero.",
    createdAt: "2026-12-02T11:15:00.000Z",
  },
];

export function loadActivities(): LeadActivity[] {
  if (typeof window === "undefined") return SEED_ACTIVITIES;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return SEED_ACTIVITIES;
    const parsed = JSON.parse(raw) as LeadActivity[];
    return Array.isArray(parsed) ? parsed : SEED_ACTIVITIES;
  } catch {
    return SEED_ACTIVITIES;
  }
}

export function appendActivity(entry: Omit<LeadActivity, "id" | "createdAt">): LeadActivity[] {
  const current = loadActivities();
  const next: LeadActivity = {
    ...entry,
    id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    createdAt: new Date().toISOString(),
  };
  const updated = [next, ...current];
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // ignore quota errors
    }
  }
  return updated;
}
