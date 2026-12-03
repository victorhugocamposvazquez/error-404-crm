"use client";

// Lo que hace falta tener a mano mientras se habla de un proyecto: el cliente,
// el estado del proyecto, sus tareas, el equipo y los mensajes fijados.

import React, { useState } from "react";
import { ArrowUpRight, ChevronRight, Mail, Phone, Pin, Plus, UserPlus, X } from "lucide-react";
import { useCrm } from "@/context/CrmContext";
import { plainText, teamOf } from "@/lib/chat";
import { PROJECT_STATUS_META, formatCurrency, formatDateES, formatMessageTime } from "@/lib/format";
import { isoDay } from "@/lib/id";
import { Project } from "@/types/crm";
import { Menu, cx, iconBtn } from "@/components/ui/kit";
import { ProjectStatusIcon, TaskStatusIcon, memberOptions, projectStatusOptions } from "@/components/ui/status";
import { MemberAvatar } from "@/components/ui/CalmPrimitives";
import { teamMessages } from "@/components/chat/useChats";
import { usePeek } from "@/components/chat/Peek";

function Block({ title, meta, action, children }: { title: string; meta?: React.ReactNode; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="border-b border-line-subtle px-4 py-5 last:border-b-0 md:px-5">
      <div className="mb-3 flex min-h-7 items-center gap-2">
        <h3 className="text-[13px] font-bold uppercase tracking-[0.04em] text-ink-3">{title}</h3>
        {meta !== undefined && <span className="text-[13px] tabular-nums text-ink-3">{meta}</span>}
        <div className="ml-auto">{action}</div>
      </div>
      {children}
    </section>
  );
}

const link = "flex min-h-10 items-center gap-2.5 rounded-lg px-2 text-[14.5px] text-ink transition hover:bg-hover";

/** Quién está en el proyecto. Quien lo lleva y quien tiene tareas están siempre; al resto se le añade o se le quita. */
export function TeamEditor({ project }: { project: Project }) {
  const { team, tasks, getMember, updateProject, postChatNotice } = useCrm();
  const ids = teamOf(project, tasks);
  const added = project.memberIds ?? [];
  const withTasks = new Set(tasks.filter((t) => t.projectId === project.id).map((t) => t.assigneeId));
  const rest = team.filter((m) => !ids.includes(m.id));
  return (
    <div>
      {ids.map((id) => {
        const member = getMember(id);
        if (!member) return null;
        const fixed = id === project.ownerId ? "Lleva el proyecto" : withTasks.has(id) && !added.includes(id) ? "Tiene tareas aquí" : "";
        return (
          <div key={id} className="flex min-h-11 items-center gap-2.5 px-2">
            <MemberAvatar member={member} size="lg" />
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-[14.5px] font-semibold text-ink">{member.name}</span>
              <span className="truncate text-[13px] text-ink-3">{fixed || member.roleLabel}</span>
            </span>
            {!fixed && (
              <button
                type="button"
                onClick={() => updateProject(project.id, { memberIds: added.filter((x) => x !== id) })}
                title={`Quitar a ${member.name} del proyecto`}
                aria-label={`Quitar a ${member.name} del proyecto`}
                className={cx(iconBtn, "!h-9 !w-9")}
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        );
      })}
      {rest.length > 0 && (
        <Menu
          value=""
          options={memberOptions(rest)}
          onChange={(id) => {
            updateProject(project.id, { memberIds: [...added, id] });
            const member = getMember(id);
            if (member) postChatNotice(project.id, `añadió a ${member.name} al equipo`);
          }}
          label="Añadir a alguien al proyecto"
          className={cx(link, "mt-1 w-full font-semibold text-ink-2")}
        >
          <UserPlus className="h-4 w-4" />
          Añadir a alguien
        </Menu>
      )}
    </div>
  );
}

export function ContextPanel({
  projectId,
  onJump,
  onClose,
}: {
  projectId: string;
  /** salta a un mensaje del chat */
  onJump: (messageId: string) => void;
  onClose?: () => void;
}) {
  const { projects, clients, tasks, messages, currentUser, getMember, openDetail, updateProject, updateTaskStatus, addTask } = useCrm();
  const [draft, setDraft] = useState("");
  const peek = usePeek();
  const project = projects.find((p) => p.id === projectId);
  if (!project) return null;
  const client = clients.find((c) => c.id === project.clientId);
  const own = tasks.filter((t) => t.projectId === project.id);
  const open = own.filter((t) => t.status !== "hecho").sort((a, b) => (a.dueDate || "9").localeCompare(b.dueDate || "9"));
  const done = own.length - open.length;
  const pinned = teamMessages(messages, project.id).filter((m) => m.pinned && !m.deleted);
  const today = isoDay();
  const late = !!project.targetDate && project.targetDate < today && project.status !== "entregado";

  const add = () => {
    if (!draft.trim()) return;
    addTask({ projectId: project.id, title: draft.trim(), description: "", status: "pendiente", priority: "media", assigneeId: currentUser.id, dueDate: "" });
    setDraft("");
  };

  return (
    <aside aria-label="Ficha del proyecto" className="flex h-full w-full flex-col overflow-y-auto bg-surface">
      {onClose && (
        <div className="flex h-[60px] shrink-0 items-center gap-2 border-b border-line px-3 xl:hidden">
          <span className="flex-1 truncate pl-1.5 text-[16px] font-semibold text-ink">{project.name}</span>
          <button type="button" onClick={onClose} aria-label="Cerrar la ficha" title="Cerrar la ficha" className={iconBtn}>
            <X className="h-[18px] w-[18px]" />
          </button>
        </div>
      )}

      <Block title="Cliente">
        {client ? (
          <>
            <button
              type="button"
              onClick={() => (peek ? peek.open({ kind: "client", id: client.id }) : openDetail("clientes", client.id))}
              className={cx(link, "w-full text-left")}
            >
              <span className="flex min-w-0 flex-1 flex-col py-1">
                <span className="truncate font-semibold">{client.companyName}</span>
                <span className="truncate text-[13.5px] text-ink-3">{client.contactName || "Sin persona de contacto"}</span>
              </span>
              <ChevronRight className="h-4 w-4 shrink-0 text-ink-3" />
            </button>
            {client.phone && (
              <a href={`tel:${client.phone.replace(/\s+/g, "")}`} className={cx(link, "font-semibold text-action")}>
                <Phone className="h-4 w-4 shrink-0" />
                <span className="truncate tabular-nums">{client.phone}</span>
              </a>
            )}
            {client.email && (
              <a href={`mailto:${client.email}`} className={cx(link, "text-ink-2")}>
                <Mail className="h-4 w-4 shrink-0 text-ink-3" />
                <span className="truncate">{client.email}</span>
              </a>
            )}
          </>
        ) : (
          <p className="px-2 text-[14px] text-ink-3">Este proyecto no tiene cliente.</p>
        )}
      </Block>

      <Block
        title="Proyecto"
        action={
          <button type="button" onClick={() => openDetail("proyectos", project.id)} className="flex h-8 items-center gap-1 rounded-lg px-2 text-[13.5px] font-semibold text-ink-2 hover:bg-hover hover:text-ink">
            Abrir <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        }
      >
        <Menu
          value={project.status}
          options={projectStatusOptions}
          onChange={(status) => updateProject(project.id, { status })}
          label="Estado del proyecto"
          className={cx(link, "w-full text-left font-semibold")}
        >
          <ProjectStatusIcon status={project.status} />
          <span className="flex-1 truncate">{PROJECT_STATUS_META[project.status].label}</span>
          <span className="text-[13px] font-normal text-ink-3">Cambiar</span>
        </Menu>
        <dl className="mt-1 space-y-1.5 px-2 text-[14.5px]">
          <div className="flex gap-2">
            <dt className="w-24 shrink-0 text-ink-3">Entrega</dt>
            <dd className={cx("font-semibold", late ? "text-warn" : "text-ink")}>
              {project.targetDate ? formatDateES(project.targetDate) : "Sin fecha"}
              {late && " · pasada"}
            </dd>
          </div>
          <div className="flex gap-2">
            <dt className="w-24 shrink-0 text-ink-3">Presupuesto</dt>
            <dd className="font-semibold tabular-nums text-ink">{formatCurrency(project.budget)}</dd>
          </div>
          <div className="flex items-center gap-2">
            <dt className="w-24 shrink-0 text-ink-3">Avance</dt>
            <dd className="flex min-w-0 flex-1 items-center gap-2.5">
              <span className="h-2 flex-1 overflow-hidden rounded-full bg-hover">
                <span className="block h-full rounded-full bg-div" style={{ width: `${own.length ? Math.round((done / own.length) * 100) : 0}%` }} />
              </span>
              <span className="shrink-0 text-[13.5px] tabular-nums text-ink-2">
                {done}/{own.length}
              </span>
            </dd>
          </div>
        </dl>
      </Block>

      <Block title="Tareas pendientes" meta={open.length || undefined}>
        {open.length === 0 && <p className="px-2 pb-1 text-[14px] text-ink-3">{own.length ? "Todo hecho." : "Sin tareas todavía."}</p>}
        {open.map((t) => (
          <div key={t.id} className="flex min-h-11 items-center gap-1.5">
            <button
              type="button"
              onClick={() => updateTaskStatus(t.id, "hecho")}
              title="Marcar como hecha"
              aria-label={`Marcar como hecha: ${t.title}`}
              className={cx(iconBtn, "!h-9 !w-9")}
            >
              <TaskStatusIcon status={t.status} />
            </button>
            <button
              type="button"
              onClick={() => (peek ? peek.open({ kind: "task", id: t.id }) : openDetail("proyectos", project.id))}
              className="flex min-w-0 flex-1 flex-col rounded-lg px-1.5 py-1 text-left hover:bg-hover"
            >
              <span className="text-[14.5px] leading-snug text-ink">{t.title}</span>
              <span className={cx("text-[13px]", t.dueDate && t.dueDate <= today ? "font-semibold text-warn" : "text-ink-3")}>
                {getMember(t.assigneeId)?.name.split(" ")[0] ?? "Sin asignar"}
                {t.dueDate && ` · ${formatDateES(t.dueDate)}`}
              </span>
            </button>
          </div>
        ))}
        <div className="mt-2 flex items-center gap-1.5">
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && add()}
            aria-label="Nueva tarea"
            placeholder="Nueva tarea"
            className="h-10 min-w-0 flex-1 rounded-[10px] border border-line bg-transparent px-3 text-[14.5px] text-ink placeholder:text-ink-4 focus:border-line-strong focus:outline-none"
          />
          <button type="button" onClick={add} disabled={!draft.trim()} aria-label="Añadir tarea" title="Añadir tarea" className={cx(iconBtn, "border border-line disabled:opacity-40")}>
            <Plus className="h-4 w-4" />
          </button>
        </div>
      </Block>

      <Block title="Equipo" meta={teamOf(project, tasks).length}>
        <TeamEditor project={project} />
      </Block>

      {pinned.length > 0 && (
        <Block title="Fijados" meta={pinned.length}>
          {pinned.map((m) => (
            <button key={m.id} type="button" onClick={() => onJump(m.id)} className={cx(link, "w-full items-start py-2 text-left")}>
              <Pin className="mt-1 h-3.5 w-3.5 shrink-0 text-div-ink" />
              <span className="min-w-0 flex-1">
                <span className="line-clamp-2 text-[14px] leading-snug text-ink">{plainText(m.content)}</span>
                <span className="text-[12.5px] text-ink-3">
                  {m.senderName.split(" ")[0]} · {formatMessageTime(m.createdAt)}
                </span>
              </span>
            </button>
          ))}
        </Block>
      )}
    </aside>
  );
}
