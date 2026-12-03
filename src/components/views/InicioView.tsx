"use client";

// Hoy: lo que toca hacer en la división en la que se está: las llamadas de prospección
// que te han repartido, los seguimientos de tus oportunidades y tus tareas, por fecha.

import React, { useEffect, useState } from "react";
import { useCrm } from "@/context/CrmContext";
import { formatCurrency, formatDateES } from "@/lib/format";
import { isoDay } from "@/lib/id";
import { Lead, Task } from "@/types/crm";
import { Empty, Group, GroupedList, Menu, Tabs, ViewHeader, cx, iconBtn } from "@/components/ui/kit";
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

type Tab = "llamadas" | "seguimientos" | "tareas";
const TAB_KEY = "e404.hoy.tab";

export function InicioView() {
  const { leads, tasks, projects, divisions, currentUser, getMember, openDetail, updateTaskStatus } = useCrm();
  const { division, inScope } = useScope();
  const calls = useMyCalls();
  const [tab, setTabState] = useState<Tab>("seguimientos");
  // Se vuelve a la pestaña en la que se estaba: quien llama todo el día no tiene que elegirla cada vez.
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(TAB_KEY);
      if (saved === "llamadas" || saved === "tareas") setTabState(saved);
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

  function byDue<T extends { id: string }>(items: T[], date: (x: T) => string): Group<T>[] {
    return DUE_BUCKETS.map((b) => ({
      key: b.key,
      label: b.label,
      items: items
        .filter((x) => dueBucket(date(x), today, week) === b.key)
        .sort((a, c) => date(a).localeCompare(date(c))),
    }));
  }
  const dateCls = (d: string) =>
    cx("w-14 shrink-0 text-right text-[13px] tabular-nums", d && d <= today ? "font-semibold text-warn" : "text-ink-3");
  const divisionName = (id: string) => divisions.find((d) => d.id === id)?.name;
  const where = division ? ` en ${division.name}` : "";

  return (
    <div className="flex h-full min-w-0 flex-col">
      <ViewHeader
        scope={division?.name ?? "Todas las divisiones"}
        title="Hoy"
        left={
          <Tabs
            value={tab}
            onChange={setTab}
            options={[
              { value: "llamadas", label: "Llamadas", count: calls.queue.length },
              { value: "seguimientos", label: "Seguimientos", count: myLeads.length },
              { value: "tareas", label: "Tareas", count: myTasks.length },
            ]}
          />
        }
      >
        {/* la cola de llamadas es siempre la de cada uno */}
        {tab !== "llamadas" && (
          <Tabs
            value={who}
            onChange={setWho}
            options={[
              { value: "mios", label: "Míos" },
              { value: "equipo", label: "Todo el equipo" },
            ]}
          />
        )}
      </ViewHeader>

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
                <span className="truncate text-[13.5px] text-ink-3">{l.nextAction || l.title}</span>
              </span>
              {!division && (
                <span className="hidden w-28 shrink-0 truncate text-[13px] text-ink-3 lg:block">{divisionName(l.divisionId)}</span>
              )}
              <span className={dateCls(l.nextFollowUp)}>{l.nextFollowUp && formatDateES(l.nextFollowUp)}</span>
              <span className="hidden w-20 shrink-0 text-right tabular-nums text-ink-2 sm:block">{formatCurrency(l.estimatedValue)}</span>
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
