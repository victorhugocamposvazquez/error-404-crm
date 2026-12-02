"use client";

// Texto de un mensaje: las personas nombradas se resaltan y las fichas enlazadas
// (cliente, proyecto, tarea, oportunidad) se ven con su estado y se abren con un clic.

import React from "react";
import { Building2 } from "lucide-react";
import { useCrm } from "@/context/CrmContext";
import { RefKind, parseContent } from "@/lib/chat";
import { formatDateES } from "@/lib/format";
import { LeadStageIcon, ProjectStatusIcon, TaskStatusIcon } from "@/components/ui/status";
import { cx } from "@/components/ui/kit";

function RefChip({ kind, id, label }: { kind: RefKind; id: string; label: string }) {
  const { tasks, projects, clients, leads, openDetail, updateTaskStatus } = useCrm();
  const chip =
    "mx-0.5 inline-flex max-w-[min(calc(100%-1rem),400px)] items-center gap-1.5 rounded-lg border border-line bg-canvas px-1.5 py-0.5 align-middle text-[14px] font-medium text-ink";
  const title = "truncate text-left hover:underline";

  if (kind === "task") {
    const task = tasks.find((t) => t.id === id);
    if (!task) return <span className={cx(chip, "text-ink-3 line-through")}>{label}</span>;
    const done = task.status === "hecho";
    return (
      <span className={chip}>
        <button
          type="button"
          onClick={() => updateTaskStatus(task.id, done ? "pendiente" : "hecho")}
          title={done ? "Marcar como pendiente" : "Marcar como hecha"}
          aria-label={done ? "Marcar como pendiente" : "Marcar como hecha"}
          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md hover:bg-hover"
        >
          <TaskStatusIcon status={task.status} />
        </button>
        <button type="button" onClick={() => openDetail("proyectos", task.projectId)} className={cx(title, done && "text-ink-3 line-through")}>
          {task.title}
        </button>
        {task.dueDate && !done && <span className="shrink-0 text-[12.5px] text-ink-3">{formatDateES(task.dueDate)}</span>}
      </span>
    );
  }

  const found =
    kind === "project"
      ? projects.find((p) => p.id === id)
      : kind === "client"
      ? clients.find((c) => c.id === id)
      : leads.find((l) => l.id === id);
  if (!found) return <span className={cx(chip, "text-ink-3 line-through")}>{label}</span>;
  const view = kind === "project" ? "proyectos" : kind === "client" ? "clientes" : "captacion";
  const name = "name" in found ? found.name : found.companyName;
  return (
    <button type="button" onClick={() => openDetail(view, id)} className={cx(chip, "hover:border-line-strong")}>
      {"stage" in found ? (
        <LeadStageIcon stage={found.stage} />
      ) : "budget" in found ? (
        <ProjectStatusIcon status={found.status} />
      ) : (
        <Building2 className="h-3.5 w-3.5 shrink-0 text-ink-3" />
      )}
      <span className="truncate">{name}</span>
    </button>
  );
}

export function MessageBody({ content, inline = false }: { content: string; inline?: boolean }) {
  const { currentUser } = useCrm();
  const parts = parseContent(content).map((part, i) => {
    if (part.type === "text") return <React.Fragment key={i}>{part.text}</React.Fragment>;
    if (part.type === "mention")
      return (
        <span
          key={i}
          className={cx(
            "rounded-md px-1 py-0.5 font-semibold",
            part.id === currentUser.id ? "bg-div text-div-on" : "bg-div-soft text-div-ink"
          )}
        >
          @{part.label}
        </span>
      );
    return <RefChip key={i} kind={part.kind} id={part.id} label={part.label} />;
  });
  if (inline) return <span>{parts}</span>;
  return <p className="whitespace-pre-wrap break-words text-[15px] leading-[1.6] text-ink">{parts}</p>;
}
