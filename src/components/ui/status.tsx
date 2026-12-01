"use client";

// Iconos y opciones de menú de cada estado del CRM, en un solo sitio.

import React from "react";
import {
  CLIENT_HEALTH_META,
  CLIENT_STATUS_META,
  LEAD_STAGE_META,
  PROJECT_STATUS_META,
  SERVICE_TYPE_META,
  TASK_PRIORITY_META,
  TASK_STATUS_META,
} from "@/lib/format";
import {
  ClientHealth,
  ClientStatus,
  Division,
  LeadStage,
  ProjectStatus,
  ServiceType,
  TaskPriority,
  TaskStatus,
  TeamMember,
  TrainingKind,
} from "@/types/crm";
import { Dot, Option, PriorityBars, RingSpec, StatusRing, Tone } from "@/components/ui/kit";
import { MemberAvatar } from "@/components/ui/CalmPrimitives";

export const LEAD_STAGES: LeadStage[] = ["nuevo", "contactado", "discovery", "propuesta", "ganado", "perdido"];
export const OPEN_LEAD_STAGES: LeadStage[] = ["nuevo", "contactado", "discovery", "propuesta"];
const LEAD_RING: Record<LeadStage, RingSpec> = {
  nuevo: { fraction: 0, tone: "muted" },
  contactado: { fraction: 0.25, tone: "info" },
  discovery: { fraction: 0.5, tone: "violet" },
  propuesta: { fraction: 0.75, tone: "warn" },
  ganado: { tone: "ok", state: "done" },
  perdido: { tone: "muted", state: "off" },
};

export const PROJECT_STATUSES: ProjectStatus[] = ["planificacion", "en_curso", "revision", "entregado", "pausado"];
const PROJECT_RING: Record<ProjectStatus, RingSpec> = {
  planificacion: { fraction: 0, tone: "muted" },
  en_curso: { fraction: 0.5, tone: "warn" },
  revision: { fraction: 0.8, tone: "violet" },
  entregado: { tone: "ok", state: "done" },
  pausado: { tone: "muted", state: "off" },
};

export const TASK_STATUSES: TaskStatus[] = ["en_progreso", "en_revision", "pendiente", "hecho"];
const TASK_RING: Record<TaskStatus, RingSpec> = {
  pendiente: { fraction: 0, tone: "muted" },
  en_progreso: { fraction: 0.5, tone: "warn" },
  en_revision: { fraction: 0.8, tone: "violet" },
  hecho: { tone: "ok", state: "done" },
};

export const CLIENT_STATUSES: ClientStatus[] = ["activo", "onboarding", "pausado"];
const CLIENT_TONE: Record<ClientStatus, Tone> = { activo: "ok", onboarding: "info", pausado: "muted" };
const HEALTH_TONE: Record<ClientHealth, Tone> = { excelente: "ok", atencion: "warn", riesgo: "danger" };
const PRIORITY_LEVEL: Record<TaskPriority, 1 | 2 | 3> = { baja: 1, media: 2, alta: 3 };

export const LeadStageIcon = ({ stage }: { stage: LeadStage }) => <StatusRing {...LEAD_RING[stage]} />;
export const ProjectStatusIcon = ({ status }: { status: ProjectStatus }) => <StatusRing {...PROJECT_RING[status]} />;
export const TaskStatusIcon = ({ status }: { status: TaskStatus }) => <StatusRing {...TASK_RING[status]} />;
export const ClientStatusDot = ({ status }: { status: ClientStatus }) => <Dot tone={CLIENT_TONE[status]} />;
export const HealthDot = ({ health }: { health: ClientHealth }) => <Dot tone={HEALTH_TONE[health]} />;
export const PriorityIcon = ({ priority }: { priority: TaskPriority }) => <PriorityBars level={PRIORITY_LEVEL[priority]} />;

export const leadStageOptions: Option<LeadStage>[] = LEAD_STAGES.map((s) => ({
  value: s,
  label: LEAD_STAGE_META[s].label,
  icon: <LeadStageIcon stage={s} />,
}));
export const projectStatusOptions: Option<ProjectStatus>[] = PROJECT_STATUSES.map((s) => ({
  value: s,
  label: PROJECT_STATUS_META[s].label,
  icon: <ProjectStatusIcon status={s} />,
}));
export const taskStatusOptions: Option<TaskStatus>[] = (["pendiente", "en_progreso", "en_revision", "hecho"] as TaskStatus[]).map((s) => ({
  value: s,
  label: TASK_STATUS_META[s].label,
  icon: <TaskStatusIcon status={s} />,
}));
export const clientStatusOptions: Option<ClientStatus>[] = CLIENT_STATUSES.map((s) => ({
  value: s,
  label: CLIENT_STATUS_META[s].label,
  icon: <ClientStatusDot status={s} />,
}));
export const healthOptions: Option<ClientHealth>[] = (["excelente", "atencion", "riesgo"] as ClientHealth[]).map((h) => ({
  value: h,
  label: CLIENT_HEALTH_META[h].label,
  icon: <HealthDot health={h} />,
}));
export const priorityOptions: Option<TaskPriority>[] = (["alta", "media", "baja"] as TaskPriority[]).map((p) => ({
  value: p,
  label: TASK_PRIORITY_META[p].label,
  icon: <PriorityIcon priority={p} />,
}));
export const serviceOptions: Option<ServiceType>[] = (Object.keys(SERVICE_TYPE_META) as ServiceType[]).map((s) => ({
  value: s,
  label: SERVICE_TYPE_META[s].label,
}));
export const memberOptions = (team: TeamMember[]): Option<string>[] =>
  team.map((m) => ({ value: m.id, label: m.name, icon: <MemberAvatar member={m} size="sm" /> }));

/** «Atrasado», «Hoy»… según una fecha YYYY-MM-DD. */
export type DueBucket = "atrasado" | "hoy" | "semana" | "despues" | "sin_fecha";
export const DUE_BUCKETS: { key: DueBucket; label: string }[] = [
  { key: "atrasado", label: "Atrasado" },
  { key: "hoy", label: "Hoy" },
  { key: "semana", label: "Próximos 7 días" },
  { key: "despues", label: "Más adelante" },
  { key: "sin_fecha", label: "Sin fecha" },
];
export function dueBucket(date: string, today: string, inAWeek: string): DueBucket {
  if (!date) return "sin_fecha";
  if (date < today) return "atrasado";
  if (date === today) return "hoy";
  return date <= inAWeek ? "semana" : "despues";
}

export const divisionOptions = (divisions: Division[]): Option<string>[] =>
  divisions.map((d) => ({ value: d.id, label: d.name, icon: <Dot tone={d.tone} /> }));

export const TRAINING_KINDS: { value: TrainingKind; label: string; plural: string }[] = [
  { value: "guion", label: "Guion de llamada", plural: "Guiones de llamada" },
  { value: "objeciones", label: "Objeciones", plural: "Objeciones y respuestas" },
  { value: "producto", label: "Producto", plural: "Producto" },
  { value: "proceso", label: "Proceso", plural: "Procesos" },
];
export const trainingKindOptions: Option<TrainingKind>[] = TRAINING_KINDS.map((k) => ({ value: k.value, label: k.label }));
