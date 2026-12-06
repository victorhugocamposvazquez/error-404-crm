"use client";

// Hoy: lo que toca hacer en la división en la que se está: las llamadas de prospección
// que te han repartido, la cola de seguimientos con «Llamar» y su resultado, y tus tareas por fecha.

import React, { useEffect, useState } from "react";
import { CalendarDays, Clock, MessageCircle, Phone, PhoneCall, X } from "lucide-react";
import { useCrm } from "@/context/CrmContext";
import { LEAD_STAGE_META, formatCurrency, formatDateES } from "@/lib/format";
import { isoDay } from "@/lib/id";
import { CALL_OUTCOME_META, CallOutcome } from "@/lib/activity";
import { isMobile, whatsappUrl } from "@/lib/prospects";
import { Lead, Task } from "@/types/crm";
import { Btn, Empty, Group, GroupedList, Menu, Tabs, ViewHeader, cx, iconBtn } from "@/components/ui/kit";
import {
  DUE_BUCKETS,
  LeadStageIcon,
  OPEN_LEAD_STAGES,
  PriorityIcon,
  TaskStatusIcon,
  dueBucket,
  taskStatusOptions,
} from "@/components/ui/status";
import { MemberAvatar } from "@/components/ui/CalmPrimitives";
import { useScope } from "@/components/views/scope";
import { CallQueue } from "@/components/prospects/CallQueue";
import { useMyCalls } from "@/components/prospects/useProspects";
import { useLogActivity } from "@/components/activity/useActivities";

type Tab = "llamadas" | "seguimientos" | "tareas" | "semana" | "metricas";
const TAB_KEY = "e404.hoy.tab";

export function InicioView() {
  const {
    leads,
    tasks,
    projects,
    divisions,
    currentUser,
    getMember,
    openDetail,
    updateLead,
    moveLeadStage,
    updateTaskStatus,
    showToast,
  } = useCrm();
  const { division, inScope } = useScope();
  const calls = useMyCalls();
  const logActivity = useLogActivity();
  const [tab, setTabState] = useState<Tab>("seguimientos");
  // Se vuelve a la pestaña en la que se estaba: quien llama todo el día no tiene que elegirla cada vez.
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(TAB_KEY);
      if (saved === "llamadas" || saved === "tareas" || saved === "semana" || saved === "metricas") setTabState(saved);
    } catch {
      /* sin almacenamiento, se empieza en Seguimientos */
    }
  }, []);
  const setTab = (next: Tab) => {
    setTabState(next);
    try {
      window.localStorage.setItem(TAB_KEY, next);
    } catch {
      /* da igual */
    }
  };
  const [who, setWho] = useState<"mios" | "equipo">("mios");
  const [callingLeadId, setCallingLeadId] = useState<string | null>(null);
  const [callNote, setCallNote] = useState("");
  const [doneToday, setDoneToday] = useState(0);
  const today = isoDay();
  const week = isoDay(7);
  const mine = who === "mios";

  const projectIds = new Set(inScope(projects).map((p) => p.id));
  const myLeads = inScope(leads).filter(
    (l) => OPEN_LEAD_STAGES.includes(l.stage) && (!mine || l.ownerId === currentUser.id)
  );
  const myTasks = tasks.filter(
    (t) =>
      t.status !== "hecho" &&
      (!mine || t.assigneeId === currentUser.id) &&
      (!division || projectIds.has(t.projectId))
  );

  const callingLead = leads.find((l) => l.id === callingLeadId) || null;

  const logCallOutcome = (lead: Lead, outcome: CallOutcome) => {
    const meta = CALL_OUTCOME_META[outcome];
    const summary = callNote.trim()
      ? `${meta.label} — ${callNote.trim()}`
      : `${meta.label}${lead.nextAction ? ` (${lead.nextAction})` : ""}`;

    logActivity({ leadId: lead.id, kind: outcome === "reunion" ? "reunion" : "llamada", outcome, summary }).catch(() =>
      showToast("La llamada no se pudo guardar en la actividad de la oportunidad")
    );

    if (outcome === "descartado") {
      moveLeadStage(lead.id, "perdido");
    } else {
      const nextStage =
        outcome === "reunion"
          ? "discovery"
          : lead.stage === "nuevo" && outcome === "contesto"
            ? "contactado"
            : lead.stage;
      updateLead(lead.id, {
        stage: nextStage,
        nextFollowUp: isoDay(meta.nextDays),
        nextAction: callNote.trim() || meta.defaultNextAction,
      });
      showToast(`${lead.companyName}: ${meta.label} · próximo paso en ${meta.nextDays}d`);
    }

    setDoneToday((n) => n + 1);
    setCallNote("");
    setCallingLeadId(null);
  };

  const snoozeLead = (lead: Lead) => {
    updateLead(lead.id, { nextFollowUp: isoDay(1) });
    setDoneToday((n) => n + 1);
    showToast(`${lead.companyName} pospuesto a mañana`);
  };

  const overdueCount = myLeads.filter((l) => l.nextFollowUp && l.nextFollowUp < today).length;
  const dueTodayCount = myLeads.filter((l) => l.nextFollowUp === today).length;
  const totalTodayTarget = dueTodayCount + overdueCount + doneToday;
  const todayPct = totalTodayTarget > 0 ? Math.round((doneToday / totalTodayTarget) * 100) : 0;

  function byDue<T extends { id: string }>(items: T[], date: (x: T) => string): Group<T>[] {
    return DUE_BUCKETS.map((b) => ({
      key: b.key,
      label: b.label,
      items: items
        .filter((x) => dueBucket(date(x), today, week) === b.key)
        .sort((a, c) => date(a).localeCompare(date(c))),
    }));
  }
  const late = (d: string) => !!d && d <= today;
  const dateCls = (d: string) =>
    cx("w-14 shrink-0 text-right text-[13px] tabular-nums", late(d) ? "font-semibold text-warn" : "text-ink-3");
  const divisionName = (id: string) => divisions.find((d) => d.id === id)?.name;
  const where = division ? ` en ${division.name}` : "";

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col max-md:overflow-y-auto max-md:overscroll-y-contain md:overflow-hidden">
      <ViewHeader
        scope={division?.name ?? "Todas las divisiones"}
        title="Hoy"
        left={
          <Tabs
            label="Qué ver hoy"
            value={tab}
            onChange={setTab}
            options={[
              { value: "llamadas", label: "Llamadas", count: calls.queue.length },
              { value: "seguimientos", label: "Seguimientos", count: myLeads.length },
              { value: "tareas", label: "Tareas", count: myTasks.length },
              { value: "semana", label: "Semana" },
              { value: "metricas", label: "Métricas" },
            ]}
          />
        }
      >
        {/* la cola de llamadas es siempre la de cada uno */}
        {tab !== "llamadas" && (
          <Tabs
            label="De quién"
            value={who}
            onChange={setWho}
            options={[
              { value: "mios", label: "Míos" },
              { value: "equipo", label: "Todo el equipo" },
            ]}
          />
        )}
      </ViewHeader>

      {/* Franja de triaje calmado (3 cifras útiles + barra de avance diario) */}
      <div className="px-4 pb-4 md:px-8">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-2xl bg-surface px-5 py-3.5 shadow-sm">
          <div className="flex items-baseline gap-2">
            <span className="text-[13px] text-ink-3">Para hoy</span>
            <span className="text-[16px] font-semibold tabular-nums text-ink">{dueTodayCount}</span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-[13px] text-ink-3">Vencidos</span>
            <span className={cx("text-[16px] font-semibold tabular-nums", overdueCount > 0 ? "text-warn" : "text-ink")}>
              {overdueCount}
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-[13px] text-ink-3">Gestionados hoy</span>
            <span className="text-[16px] font-semibold tabular-nums text-ok">{doneToday}</span>
          </div>
          {totalTodayTarget > 0 && (
            <div className="ml-auto flex items-center gap-2.5">
              <div className="h-1.5 w-24 overflow-hidden rounded-full bg-hover">
                <div className="h-full rounded-full bg-div transition-all" style={{ width: `${todayPct}%` }} />
              </div>
              <span className="text-[12.5px] font-medium tabular-nums text-ink-3">{todayPct}%</span>
            </div>
          )}
        </div>
      </div>

      {tab === "seguimientos" && callingLead && (
        <div className="px-4 pb-4 md:px-8">
          <div className="rounded-2xl bg-surface p-5 shadow-card">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[13px] font-medium text-ink-3">Llamada en curso</p>
                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                  <h2 className="text-[18px] font-semibold text-ink">{callingLead.companyName}</h2>
                  {callingLead.contactName && (
                    <span className="text-[14.5px] text-ink-2">{callingLead.contactName}</span>
                  )}
                  {callingLead.phone && (
                    <a
                      href={`tel:${callingLead.phone}`}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-div-soft px-2.5 py-1 text-[13.5px] font-medium text-div-ink transition hover:opacity-90"
                    >
                      <Phone className="h-3.5 w-3.5" />
                      {callingLead.phone}
                    </a>
                  )}
                  {isMobile(callingLead.phone) && (
                    <a
                      href={whatsappUrl(callingLead.phone)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-hover px-2.5 py-1 text-[13.5px] font-medium text-ink transition hover:bg-div-soft hover:text-div-ink"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      WhatsApp
                    </a>
                  )}
                </div>
                {callingLead.nextAction && (
                  <p className="mt-1 text-[13.5px] text-ink-3">Motivo: {callingLead.nextAction}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  setCallingLeadId(null);
                  setCallNote("");
                }}
                aria-label="Cerrar panel de llamada"
                className={iconBtn}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 flex flex-col gap-3">
              <input
                value={callNote}
                onChange={(e) => setCallNote(e.target.value)}
                placeholder="Resumen breve de la llamada o próximo paso (opcional)…"
                aria-label="Resumen de la llamada"
                className="h-10 w-full rounded-[10px] bg-hover px-3.5 text-[14.5px] text-ink placeholder:text-ink-4 focus:outline-none focus:ring-2 focus:ring-line-strong"
              />
              <div className="flex flex-wrap items-center gap-2">
                <Btn variant="action" onClick={() => logCallOutcome(callingLead, "contesto")}>
                  Contestó (+3 días)
                </Btn>
                <Btn variant="outline" onClick={() => logCallOutcome(callingLead, "no_contesto")}>
                  No contestó (+1 día)
                </Btn>
                <Btn variant="primary" onClick={() => logCallOutcome(callingLead, "reunion")}>
                  Reunión agendada
                </Btn>
                <Btn variant="danger" onClick={() => logCallOutcome(callingLead, "descartado")}>
                  Descartar
                </Btn>
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === "llamadas" ? (
        <CallQueue calls={calls} />
      ) : tab === "seguimientos" ? (
        <GroupedList<Lead>
          key="seguimientos"
          groups={byDue(myLeads, (l) => l.nextFollowUp)}
          onOpen={(l) => openDetail("captacion", l.id)}
          row={(l) => (
            <>
              <LeadStageIcon stage={l.stage} />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate font-semibold text-ink">{l.companyName}</span>
                <span className="truncate text-[13.5px] text-ink-3">
                  {/* en el móvil la fecha va aquí, delante de lo que toca, y el nombre gana sitio */}
                  {l.nextFollowUp && (
                    <span className={cx("tabular-nums sm:hidden", late(l.nextFollowUp) && "font-semibold text-warn")}>
                      {formatDateES(l.nextFollowUp)} ·{" "}
                    </span>
                  )}
                  {l.nextAction || l.title}
                </span>
              </span>
              {!division && (
                <span className="hidden w-28 shrink-0 truncate text-[13px] text-ink-3 lg:block">{divisionName(l.divisionId)}</span>
              )}
              <span className={cx(dateCls(l.nextFollowUp), "max-sm:hidden")}>{l.nextFollowUp && formatDateES(l.nextFollowUp)}</span>
              <span className="hidden w-20 shrink-0 text-right tabular-nums text-ink-2 sm:block">{formatCurrency(l.estimatedValue)}</span>
              <span
                onClick={(e) => {
                  e.stopPropagation();
                  snoozeLead(l);
                }}
                className="hidden shrink-0 sm:inline-flex"
              >
                <Btn variant="outline" title="Posponer a mañana">
                  <Clock className="h-3.5 w-3.5" />
                  Mañana
                </Btn>
              </span>
              <span
                onClick={(e) => {
                  e.stopPropagation();
                  setCallingLeadId(l.id);
                  setCallNote("");
                }}
                className="shrink-0"
              >
                <Btn variant="action">
                  <PhoneCall className="h-3.5 w-3.5" />
                  Llamar
                </Btn>
              </span>
              <span className="hidden sm:block">
                <MemberAvatar member={getMember(l.ownerId)} size="sm" />
              </span>
            </>
          )}
          empty={
            <Empty>
              {mine
                ? `No tienes seguimientos pendientes${where}. Las oportunidades abiertas que lleves aparecerán aquí por fecha.`
                : `El equipo no tiene oportunidades abiertas${where}.`}
            </Empty>
          }
        />
      ) : tab === "semana" ? (
        <div className="px-4 pb-8 md:min-h-0 md:flex-1 md:overflow-y-auto md:px-8">
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 7 }, (_, offset) => {
              const dayIso = isoDay(offset);
              const dayLeads = myLeads.filter((l) =>
                offset === 0 ? !!l.nextFollowUp && l.nextFollowUp <= dayIso : l.nextFollowUp === dayIso
              );
              const dayTasks = myTasks.filter((t) =>
                offset === 0 ? !!t.dueDate && t.dueDate <= dayIso : t.dueDate === dayIso
              );
              const label =
                offset === 0
                  ? "Hoy (y vencidos)"
                  : offset === 1
                    ? "Mañana"
                    : new Intl.DateTimeFormat("es-ES", { weekday: "long", day: "numeric", month: "short" }).format(
                        new Date(`${dayIso}T12:00:00`)
                      );
              const totalItems = dayLeads.length + dayTasks.length;
              return (
                <section key={dayIso} className="flex flex-col rounded-2xl bg-surface p-4 shadow-sm">
                  <div className="flex items-center justify-between gap-2 border-b border-line-subtle pb-2.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <CalendarDays className={cx("h-4 w-4 shrink-0", offset === 0 ? "text-div-ink" : "text-ink-3")} />
                      <h3 className="truncate text-[14px] font-semibold capitalize text-ink">{label}</h3>
                    </div>
                    <span className="rounded-full bg-hover px-2 py-0.5 text-[12px] font-semibold tabular-nums text-ink-2">
                      {totalItems}
                    </span>
                  </div>
                  {totalItems === 0 ? (
                    <p className="py-6 text-center text-[13px] text-ink-4">Libre</p>
                  ) : (
                    <div className="mt-2.5 space-y-1.5">
                      {dayLeads.map((l) => (
                        <button
                          key={l.id}
                          type="button"
                          onClick={() => openDetail("captacion", l.id)}
                          className="flex w-full items-start gap-2 rounded-xl bg-canvas px-3 py-2 text-left transition hover:bg-hover"
                        >
                          <span className="mt-0.5 shrink-0">
                            <LeadStageIcon stage={l.stage} />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[13.5px] font-semibold text-ink">{l.companyName}</span>
                            <span className="block truncate text-[12px] text-ink-3">{l.nextAction || l.title}</span>
                          </span>
                          <span className="shrink-0 text-[12px] font-semibold tabular-nums text-ink-2">
                            {formatCurrency(l.estimatedValue)}
                          </span>
                        </button>
                      ))}
                      {dayTasks.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => t.projectId && openDetail("proyectos", t.projectId)}
                          className="flex w-full items-start gap-2 rounded-xl bg-canvas px-3 py-2 text-left transition hover:bg-hover"
                        >
                          <span className="mt-0.5 shrink-0">
                            <TaskStatusIcon status={t.status} />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[13.5px] font-medium text-ink">{t.title}</span>
                            <span className="block truncate text-[12px] text-ink-3">
                              {projects.find((p) => p.id === t.projectId)?.name ?? "Tarea"}
                            </span>
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        </div>
      ) : tab === "metricas" ? (
        <div className="px-4 pb-8 md:min-h-0 md:flex-1 md:overflow-y-auto md:px-8">
          {(() => {
            const scopedAll = inScope(leads).filter((l) => !mine || l.ownerId === currentUser.id);
            const openAll = scopedAll.filter((l) => OPEN_LEAD_STAGES.includes(l.stage));
            const wonAll = scopedAll.filter((l) => l.stage === "ganado");
            const lostAll = scopedAll.filter((l) => l.stage === "perdido");
            const closedTotal = wonAll.length + lostAll.length;
            const winRate = closedTotal > 0 ? Math.round((wonAll.length / closedTotal) * 100) : 0;
            const openValue = openAll.reduce((s, l) => s + l.estimatedValue, 0);
            const wonValue = wonAll.reduce((s, l) => s + l.estimatedValue, 0);
            const avgTicket = openAll.length > 0 ? Math.round(openValue / openAll.length) : 0;

            return (
              <div className="space-y-6">
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="rounded-2xl bg-surface p-5 shadow-sm">
                    <p className="text-[13px] font-medium text-ink-3">Pipeline abierto</p>
                    <p className="mt-1.5 text-[26px] font-semibold tabular-nums text-ink">{formatCurrency(openValue)}</p>
                    <p className="mt-1 text-[12.5px] text-ink-3">{openAll.length} oportunidades activas</p>
                  </div>
                  <div className="rounded-2xl bg-surface p-5 shadow-sm">
                    <p className="text-[13px] font-medium text-ink-3">Ganado acumulado</p>
                    <p className="mt-1.5 text-[26px] font-semibold tabular-nums text-ok">{formatCurrency(wonValue)}</p>
                    <p className="mt-1 text-[12.5px] text-ink-3">{wonAll.length} cerradas ganadas</p>
                  </div>
                  <div className="rounded-2xl bg-surface p-5 shadow-sm">
                    <p className="text-[13px] font-medium text-ink-3">Tasa de cierre</p>
                    <p className="mt-1.5 text-[26px] font-semibold tabular-nums text-ink">{winRate}%</p>
                    <p className="mt-1 text-[12.5px] text-ink-3">
                      {wonAll.length} ganadas · {lostAll.length} descartadas
                    </p>
                  </div>
                  <div className="rounded-2xl bg-surface p-5 shadow-sm">
                    <p className="text-[13px] font-medium text-ink-3">Ticket medio abierto</p>
                    <p className="mt-1.5 text-[26px] font-semibold tabular-nums text-ink">{formatCurrency(avgTicket)}</p>
                    <p className="mt-1 text-[12.5px] text-ink-3">{myTasks.length} tareas abiertas</p>
                  </div>
                </div>

                <div className="grid gap-6 lg:grid-cols-2">
                  <section className="rounded-2xl bg-surface p-5 shadow-sm">
                    <h3 className="text-[15px] font-semibold text-ink">Embudo por etapa</h3>
                    <div className="mt-4 space-y-3">
                      {OPEN_LEAD_STAGES.map((st) => {
                        const items = openAll.filter((l) => l.stage === st);
                        const sum = items.reduce((s, l) => s + l.estimatedValue, 0);
                        const pct = openValue > 0 ? Math.round((sum / openValue) * 100) : 0;
                        return (
                          <div key={st} className="space-y-1.5">
                            <div className="flex items-center justify-between text-[13.5px]">
                              <span className="flex items-center gap-2 font-medium text-ink">
                                <LeadStageIcon stage={st} />
                                {LEAD_STAGE_META[st].label}
                                <span className="text-[12.5px] tabular-nums text-ink-3">({items.length})</span>
                              </span>
                              <span className="font-semibold tabular-nums text-ink-2">
                                {formatCurrency(sum)} · {pct}%
                              </span>
                            </div>
                            <div className="h-2 w-full overflow-hidden rounded-full bg-hover">
                              <div className="h-full rounded-full bg-div transition-all" style={{ width: `${pct}%` }} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </section>

                  <section className="rounded-2xl bg-surface p-5 shadow-sm">
                    <h3 className="text-[15px] font-semibold text-ink">Pipeline por división</h3>
                    <div className="mt-4 space-y-3">
                      {divisions.map((d) => {
                        const items = openAll.filter((l) => l.divisionId === d.id);
                        const sum = items.reduce((s, l) => s + l.estimatedValue, 0);
                        const pct = openValue > 0 ? Math.round((sum / openValue) * 100) : 0;
                        return (
                          <div key={d.id} className="space-y-1.5">
                            <div className="flex items-center justify-between text-[13.5px]">
                              <span className="font-medium text-ink">
                                {d.name}{" "}
                                <span className="text-[12.5px] tabular-nums text-ink-3">({items.length})</span>
                              </span>
                              <span className="font-semibold tabular-nums text-ink-2">
                                {formatCurrency(sum)} · {pct}%
                              </span>
                            </div>
                            <div className="h-2 w-full overflow-hidden rounded-full bg-hover">
                              <div className="h-full rounded-full bg-div transition-all" style={{ width: `${pct}%` }} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                </div>
              </div>
            );
          })()}
        </div>
      ) : (
        <GroupedList<Task>
          key="tareas"
          groups={byDue(myTasks, (t) => t.dueDate)}
          onOpen={(t) => t.projectId && openDetail("proyectos", t.projectId)}
          row={(t) => (
            <>
              <Menu
                value={t.status}
                options={taskStatusOptions}
                onChange={(s) => updateTaskStatus(t.id, s)}
                label="Estado de la tarea"
                className={cx(iconBtn, "-ml-2")}
              >
                <TaskStatusIcon status={t.status} />
              </Menu>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate font-semibold text-ink">{t.title}</span>
                <span className="truncate text-[13.5px] text-ink-3">{projects.find((p) => p.id === t.projectId)?.name}</span>
              </span>
              <span className="hidden sm:block">
                <PriorityIcon priority={t.priority} />
              </span>
              <span className={dateCls(t.dueDate)}>{t.dueDate && formatDateES(t.dueDate)}</span>
              <span className="hidden sm:block">
                <MemberAvatar member={getMember(t.assigneeId)} size="sm" />
              </span>
            </>
          )}
          empty={
            <Empty>
              {mine
                ? `No tienes tareas pendientes${where}. Las que te asignen en un proyecto aparecerán aquí.`
                : `El equipo no tiene tareas abiertas${where}.`}
            </Empty>
          }
        />
      )}
    </div>
  );
}
