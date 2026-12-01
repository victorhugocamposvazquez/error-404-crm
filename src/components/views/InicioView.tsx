"use client";

// Mi trabajo: lo que toca hacer, ordenado por fecha. Seguimientos comerciales y tareas.

import React, { useState } from "react";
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

export function InicioView() {
  const { leads, tasks, projects, divisions, currentUser, getMember, openDetail, updateTaskStatus } = useCrm();
  const [tab, setTab] = useState<"seguimientos" | "tareas">("seguimientos");
  const [who, setWho] = useState<"mios" | "equipo">("mios");
  const today = isoDay();
  const week = isoDay(7);
  const mine = who === "mios";

  const myLeads = leads.filter((l) => OPEN_LEAD_STAGES.includes(l.stage) && (!mine || l.ownerId === currentUser.id));
  const myTasks = tasks.filter((t) => t.status !== "hecho" && (!mine || t.assigneeId === currentUser.id));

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
    cx("w-14 shrink-0 text-right text-[12px] tabular-nums", d && d <= today ? "text-warn" : "text-ink-3");
  const divisionName = (id: string) => divisions.find((d) => d.id === id)?.name;

  return (
    <div className="flex h-full min-w-0 flex-col">
      <ViewHeader
        title="Mi trabajo"
        left={
          <Tabs
            value={tab}
            onChange={setTab}
            options={[
              { value: "seguimientos", label: "Seguimientos", count: myLeads.length },
              { value: "tareas", label: "Tareas", count: myTasks.length },
            ]}
          />
        }
      >
        <Tabs
          value={who}
          onChange={setWho}
          options={[
            { value: "mios", label: "Míos" },
            { value: "equipo", label: "Todo el equipo" },
          ]}
        />
      </ViewHeader>

      {tab === "seguimientos" ? (
        <GroupedList<Lead>
          key="seguimientos"
          groups={byDue(myLeads, (l) => l.nextFollowUp)}
          onOpen={(l) => openDetail("captacion", l.id)}
          row={(l) => (
            <>
              <LeadStageIcon stage={l.stage} />
              <span className="max-w-[32%] shrink-0 truncate font-medium text-ink">{l.companyName}</span>
              <span className="min-w-0 flex-1 truncate text-ink-3">{l.nextAction || l.title}</span>
              <span className="hidden w-24 shrink-0 truncate text-[12px] text-ink-3 lg:block">{divisionName(l.divisionId)}</span>
              <span className={dateCls(l.nextFollowUp)}>{l.nextFollowUp && formatDateES(l.nextFollowUp)}</span>
              <span className="w-20 shrink-0 text-right tabular-nums text-ink-2">{formatCurrency(l.estimatedValue)}</span>
              <MemberAvatar member={getMember(l.ownerId)} size="sm" />
            </>
          )}
          empty={
            <Empty>
              {mine
                ? "No tienes seguimientos pendientes. Las oportunidades abiertas que lleves aparecerán aquí por fecha."
                : "El equipo no tiene oportunidades abiertas."}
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
                className={cx(iconBtn, "-ml-1.5")}
              >
                <TaskStatusIcon status={t.status} />
              </Menu>
              <span className="max-w-[50%] shrink-0 truncate font-medium text-ink">{t.title}</span>
              <span className="min-w-0 flex-1 truncate text-ink-3">{projects.find((p) => p.id === t.projectId)?.name}</span>
              <PriorityIcon priority={t.priority} />
              <span className={dateCls(t.dueDate)}>{t.dueDate && formatDateES(t.dueDate)}</span>
              <MemberAvatar member={getMember(t.assigneeId)} size="sm" />
            </>
          )}
          empty={
            <Empty>
              {mine ? "No tienes tareas pendientes. Las que te asignen en un proyecto aparecerán aquí." : "El equipo no tiene tareas abiertas."}
            </Empty>
          }
        />
      )}
    </div>
  );
}
