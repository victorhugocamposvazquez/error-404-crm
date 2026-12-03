"use client";

// Vista rápida: abrir una tarea, un cliente, un proyecto o una oportunidad sin salir del chat.
// Al pulsar una ficha enlazada en un mensaje se abre aquí, con lo importante y lo que más se
// toca (estado, responsable, fecha, llamar). La ficha completa queda a un clic.

import React, { createContext, useCallback, useContext, useMemo, useState } from "react";
import { ArrowUpRight, ChevronLeft, Mail, MessagesSquare, Phone, X } from "lucide-react";
import { useCrm } from "@/context/CrmContext";
import { RefKind, teamOf } from "@/lib/chat";
import {
  CLIENT_HEALTH_META,
  CLIENT_STATUS_META,
  LEAD_STAGE_META,
  PROJECT_STATUS_META,
  TASK_PRIORITY_META,
  TASK_STATUS_META,
  formatCurrency,
  formatDateES,
} from "@/lib/format";
import { isoDay } from "@/lib/id";
import { Area, Btn, Dialog, Menu, cx, iconBtn } from "@/components/ui/kit";
import {
  ClientStatusDot,
  HealthDot,
  LeadStageIcon,
  PriorityIcon,
  ProjectStatusIcon,
  TaskStatusIcon,
  leadStageOptions,
  memberOptions,
  priorityOptions,
  projectStatusOptions,
  taskStatusOptions,
} from "@/components/ui/status";
import { MemberAvatar } from "@/components/ui/CalmPrimitives";

export interface PeekTarget {
  kind: RefKind;
  id: string;
}

interface PeekApi {
  target: PeekTarget | null;
  canGoBack: boolean;
  open: (target: PeekTarget) => void;
  back: () => void;
  close: () => void;
}

const PeekContext = createContext<PeekApi | null>(null);

/** Guarda qué se está mirando. De una vista rápida se puede saltar a otra y volver. */
export function PeekProvider({ children }: { children: React.ReactNode }) {
  const [stack, setStack] = useState<PeekTarget[]>([]);
  // Las tres acciones no cambian nunca de identidad: quien las usa en un efecto no se dispara de más.
  const open = useCallback(
    (target: PeekTarget) =>
      setStack((s) => {
        const top = s[s.length - 1];
        return top && top.kind === target.kind && top.id === target.id ? s : [...s, target];
      }),
    []
  );
  const back = useCallback(() => setStack((s) => s.slice(0, -1)), []);
  const close = useCallback(() => setStack((s) => (s.length ? [] : s)), []);
  const api = useMemo<PeekApi>(
    () => ({ target: stack[stack.length - 1] ?? null, canGoBack: stack.length > 1, open, back, close }),
    [stack, open, back, close]
  );
  return <PeekContext.Provider value={api}>{children}</PeekContext.Provider>;
}

/** null fuera del chat: ahí las fichas enlazadas abren la ficha completa. */
export const usePeek = () => useContext(PeekContext);

const KIND_LABEL: Record<RefKind, string> = { task: "Tarea", client: "Cliente", project: "Proyecto", lead: "Oportunidad" };
const KIND_VIEW = { task: "proyectos", client: "clientes", project: "proyectos", lead: "captacion" } as const;

const control = "flex h-10 min-w-0 flex-1 items-center gap-2 rounded-lg px-2 text-left text-[14.5px] text-ink transition hover:bg-hover";
const rowLink = "flex min-h-11 w-full items-center gap-2.5 rounded-lg px-2 text-left text-[14.5px] text-ink transition hover:bg-hover";

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-11 items-center gap-2">
      <span className="w-[92px] shrink-0 pl-2 text-[13.5px] text-ink-3">{label}</span>
      <div className="flex min-w-0 flex-1 items-center">{children}</div>
    </div>
  );
}

function Heading({ children, meta }: { children: React.ReactNode; meta?: React.ReactNode }) {
  return (
    <h3 className="mb-1 mt-5 flex items-baseline gap-2 px-2 text-[13.5px] font-semibold text-ink-2">
      {children}
      {meta !== undefined && <span className="font-normal tabular-nums text-ink-3">{meta}</span>}
    </h3>
  );
}

/** Teléfono y correo de una persona de contacto: llamar es la acción principal. */
function Contact({ name, phone, email }: { name: string; phone: string; email: string }) {
  return (
    <>
      <p className="px-2 text-[14.5px] text-ink-2">{name || "Sin persona de contacto"}</p>
      {phone && (
        <a
          href={`tel:${phone.replace(/\s+/g, "")}`}
          className="mt-2 flex h-11 items-center justify-center gap-2 rounded-[10px] bg-action text-[15px] font-semibold tabular-nums text-action-ink transition hover:bg-action-hover"
        >
          <Phone className="h-4 w-4" />
          Llamar al {phone}
        </a>
      )}
      {email && (
        <a href={`mailto:${email}`} className={cx(rowLink, "mt-1 text-ink-2")}>
          <Mail className="h-4 w-4 shrink-0 text-ink-3" />
          <span className="truncate">{email}</span>
        </a>
      )}
    </>
  );
}

function TaskPeek({ id }: { id: string }) {
  const { tasks, projects, team, getMember, updateTask, updateTaskStatus } = useCrm();
  const peek = usePeek();
  const task = tasks.find((t) => t.id === id);
  if (!task) return <Gone />;
  const project = projects.find((p) => p.id === task.projectId);
  const assignee = getMember(task.assigneeId);
  const done = task.status === "hecho";
  const late = !done && !!task.dueDate && task.dueDate <= isoDay();
  return (
    <>
      <Area
        oneLine
        value={task.title}
        onCommit={(title) => title.trim() && updateTask(task.id, { title: title.trim() })}
        label="Título de la tarea"
        placeholder="Qué hay que hacer"
        className={cx("!text-[19px] !font-semibold !leading-snug", done && "text-ink-3 line-through")}
      />
      <Btn
        variant={done ? "outline" : "action"}
        onClick={() => updateTaskStatus(task.id, done ? "pendiente" : "hecho")}
        className="mt-3 w-full justify-center"
      >
        {done ? "Hecha. Volver a abrirla" : "Marcar como hecha"}
      </Btn>
      <div className="mt-3">
        <Row label="Estado">
          <Menu value={task.status} options={taskStatusOptions} onChange={(status) => updateTaskStatus(task.id, status)} label="Estado de la tarea" className={control}>
            <TaskStatusIcon status={task.status} />
            <span className="truncate">{TASK_STATUS_META[task.status].label}</span>
          </Menu>
        </Row>
        <Row label="Para">
          <Menu value={task.assigneeId} options={memberOptions(team)} onChange={(assigneeId) => updateTask(task.id, { assigneeId })} label="Responsable" className={control}>
            <MemberAvatar member={assignee} size="sm" />
            <span className="truncate">{assignee?.name ?? "Sin asignar"}</span>
          </Menu>
        </Row>
        <Row label="Fecha">
          <input
            type="date"
            value={task.dueDate}
            onChange={(e) => updateTask(task.id, { dueDate: e.target.value })}
            aria-label="Fecha de la tarea"
            className={cx(control, "bg-transparent focus:outline-none", late && "font-semibold text-warn")}
          />
        </Row>
        <Row label="Prioridad">
          <Menu value={task.priority} options={priorityOptions} onChange={(priority) => updateTask(task.id, { priority })} label="Prioridad" className={control}>
            <PriorityIcon priority={task.priority} />
            <span className="truncate">{TASK_PRIORITY_META[task.priority].label}</span>
          </Menu>
        </Row>
      </div>
      <Heading>Notas</Heading>
      <Area
        value={task.description}
        onCommit={(description) => updateTask(task.id, { description })}
        label="Notas de la tarea"
        placeholder="Añade detalles para quien la haga"
        className="!px-2 !text-[14.5px]"
      />
      {project && (
        <>
          <Heading>Proyecto</Heading>
          <button type="button" onClick={() => peek?.open({ kind: "project", id: project.id })} className={rowLink}>
            <ProjectStatusIcon status={project.status} />
            <span className="truncate">{project.name}</span>
          </button>
        </>
      )}
    </>
  );
}

function ClientPeek({ id }: { id: string }) {
  const { clients, projects, leads } = useCrm();
  const peek = usePeek();
  const client = clients.find((c) => c.id === id);
  if (!client) return <Gone />;
  const own = projects.filter((p) => p.clientId === client.id);
  const open = leads.filter((l) => l.companyName === client.companyName && l.stage !== "ganado" && l.stage !== "perdido");
  return (
    <>
      <h2 className="px-2 text-[19px] font-semibold leading-snug text-ink">{client.companyName}</h2>
      <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 px-2 text-[13.5px] text-ink-3">
        {client.sector && <span>{client.sector}</span>}
        <span className="inline-flex items-center gap-1.5">
          <ClientStatusDot status={client.status} />
          {CLIENT_STATUS_META[client.status].label}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <HealthDot health={client.health} />
          {CLIENT_HEALTH_META[client.health].label}
        </span>
      </p>
      <Heading>Contacto</Heading>
      <Contact name={client.contactName} phone={client.phone} email={client.email} />
      <Heading meta={own.length || undefined}>Proyectos</Heading>
      {own.length === 0 && <p className="px-2 text-[14px] text-ink-3">Todavía no tiene proyectos.</p>}
      {own.map((p) => (
        <button key={p.id} type="button" onClick={() => peek?.open({ kind: "project", id: p.id })} className={rowLink}>
          <ProjectStatusIcon status={p.status} />
          <span className="min-w-0 flex-1 truncate">{p.name}</span>
          <span className="shrink-0 text-[13px] text-ink-3">{PROJECT_STATUS_META[p.status].label}</span>
        </button>
      ))}
      {open.length > 0 && (
        <>
          <Heading meta={open.length}>Oportunidades abiertas</Heading>
          {open.map((l) => (
            <button key={l.id} type="button" onClick={() => peek?.open({ kind: "lead", id: l.id })} className={rowLink}>
              <LeadStageIcon stage={l.stage} />
              <span className="min-w-0 flex-1 truncate">{l.title}</span>
              <span className="shrink-0 text-[13px] tabular-nums text-ink-3">{formatCurrency(l.estimatedValue)}</span>
            </button>
          ))}
        </>
      )}
      {client.notes && (
        <>
          <Heading>Notas</Heading>
          <p className="whitespace-pre-wrap px-2 text-[14.5px] leading-relaxed text-ink-2">{client.notes}</p>
        </>
      )}
    </>
  );
}

function ProjectPeek({ id, chatProjectId }: { id: string; chatProjectId?: string }) {
  const { projects, clients, tasks, getMember, updateProject, updateTaskStatus, openChat } = useCrm();
  const peek = usePeek();
  const project = projects.find((p) => p.id === id);
  if (!project) return <Gone />;
  const client = clients.find((c) => c.id === project.clientId);
  const own = tasks.filter((t) => t.projectId === project.id);
  const open = own.filter((t) => t.status !== "hecho").sort((a, b) => (a.dueDate || "9").localeCompare(b.dueDate || "9"));
  const done = own.length - open.length;
  const today = isoDay();
  const late = !!project.targetDate && project.targetDate < today && project.status !== "entregado";
  return (
    <>
      <h2 className="px-2 text-[19px] font-semibold leading-snug text-ink">{project.name}</h2>
      {project.summary && <p className="mt-1 px-2 text-[14px] leading-relaxed text-ink-3">{project.summary}</p>}
      <div className="mt-3">
        <Row label="Estado">
          <Menu value={project.status} options={projectStatusOptions} onChange={(status) => updateProject(project.id, { status })} label="Estado del proyecto" className={control}>
            <ProjectStatusIcon status={project.status} />
            <span className="truncate">{PROJECT_STATUS_META[project.status].label}</span>
          </Menu>
        </Row>
        {client && (
          <Row label="Cliente">
            <button type="button" onClick={() => peek?.open({ kind: "client", id: client.id })} className={control}>
              <span className="truncate">{client.companyName}</span>
            </button>
          </Row>
        )}
        <Row label="Entrega">
          <span className={cx("px-2 text-[14.5px] font-semibold", late ? "text-warn" : "text-ink")}>
            {project.targetDate ? formatDateES(project.targetDate) : "Sin fecha"}
            {late && ", ya pasada"}
          </span>
        </Row>
        <Row label="Presupuesto">
          <span className="px-2 text-[14.5px] font-semibold tabular-nums text-ink">{formatCurrency(project.budget)}</span>
        </Row>
        <Row label="Avance">
          <span className="flex min-w-0 flex-1 items-center gap-2.5 px-2">
            <span className="h-2 flex-1 overflow-hidden rounded-full bg-hover">
              <span className="block h-full rounded-full bg-div" style={{ width: `${own.length ? Math.round((done / own.length) * 100) : 0}%` }} />
            </span>
            <span className="shrink-0 text-[13.5px] tabular-nums text-ink-2">
              {done} de {own.length}
            </span>
          </span>
        </Row>
      </div>
      <Heading meta={open.length || undefined}>Tareas pendientes</Heading>
      {open.length === 0 && <p className="px-2 text-[14px] text-ink-3">{own.length ? "Todo hecho." : "Sin tareas todavía."}</p>}
      {open.map((t) => (
        <div key={t.id} className="flex min-h-11 items-center gap-1">
          <button
            type="button"
            onClick={() => updateTaskStatus(t.id, "hecho")}
            title="Marcar como hecha"
            aria-label={`Marcar como hecha: ${t.title}`}
            className={cx(iconBtn, "!h-9 !w-9")}
          >
            <TaskStatusIcon status={t.status} />
          </button>
          <button type="button" onClick={() => peek?.open({ kind: "task", id: t.id })} className="min-w-0 flex-1 rounded-lg px-1.5 py-1 text-left hover:bg-hover">
            <span className="block text-[14.5px] leading-snug text-ink">{t.title}</span>
            <span className={cx("block text-[13px]", t.dueDate && t.dueDate <= today ? "font-semibold text-warn" : "text-ink-3")}>
              {getMember(t.assigneeId)?.name.split(" ")[0] ?? "Sin asignar"}
              {t.dueDate && `, ${formatDateES(t.dueDate)}`}
            </span>
          </button>
        </div>
      ))}
      <Heading>Equipo</Heading>
      <div className="flex flex-wrap gap-x-4 gap-y-2 px-2">
        {teamOf(project, tasks).map((memberId) => {
          const member = getMember(memberId);
          return member ? (
            <span key={memberId} className="inline-flex items-center gap-2 text-[14px] text-ink-2">
              <MemberAvatar member={member} size="sm" />
              {member.name.split(" ")[0]}
            </span>
          ) : null;
        })}
      </div>
      {project.id !== chatProjectId && (
        <Btn variant="outline" onClick={() => openChat("project", project.id)} className="mt-5 w-full justify-center">
          <MessagesSquare className="h-4 w-4" />
          Ir al chat de este proyecto
        </Btn>
      )}
    </>
  );
}

function LeadPeek({ id }: { id: string }) {
  const { leads, team, getMember, updateLead } = useCrm();
  const lead = leads.find((l) => l.id === id);
  if (!lead) return <Gone />;
  const owner = getMember(lead.ownerId);
  const late = !!lead.nextFollowUp && lead.nextFollowUp <= isoDay() && lead.stage !== "ganado" && lead.stage !== "perdido";
  return (
    <>
      <h2 className="px-2 text-[19px] font-semibold leading-snug text-ink">{lead.companyName}</h2>
      <p className="mt-1 px-2 text-[14px] text-ink-3">{lead.title}</p>
      <div className="mt-3">
        <Row label="Fase">
          <Menu value={lead.stage} options={leadStageOptions} onChange={(stage) => updateLead(lead.id, { stage })} label="Fase de la oportunidad" className={control}>
            <LeadStageIcon stage={lead.stage} />
            <span className="truncate">{LEAD_STAGE_META[lead.stage].label}</span>
          </Menu>
        </Row>
        <Row label="Valor">
          <span className="px-2 text-[14.5px] font-semibold tabular-nums text-ink">{formatCurrency(lead.estimatedValue)}</span>
        </Row>
        <Row label="La lleva">
          <Menu value={lead.ownerId} options={memberOptions(team)} onChange={(ownerId) => updateLead(lead.id, { ownerId })} label="Quién la lleva" className={control}>
            <MemberAvatar member={owner} size="sm" />
            <span className="truncate">{owner?.name ?? "Sin asignar"}</span>
          </Menu>
        </Row>
      </div>
      <Heading>Próximo paso</Heading>
      <Area
        oneLine
        value={lead.nextAction}
        onCommit={(nextAction) => updateLead(lead.id, { nextAction })}
        label="Próximo paso"
        placeholder="Qué toca hacer ahora"
        className="!px-2 !text-[14.5px]"
      />
      <Row label="Para el">
        <input
          type="date"
          value={lead.nextFollowUp}
          onChange={(e) => updateLead(lead.id, { nextFollowUp: e.target.value })}
          aria-label="Fecha del próximo paso"
          className={cx(control, "bg-transparent focus:outline-none", late && "font-semibold text-warn")}
        />
      </Row>
      <Heading>Contacto</Heading>
      <Contact name={lead.contactName} phone={lead.phone} email={lead.email} />
      {lead.notes && (
        <>
          <Heading>Notas</Heading>
          <p className="whitespace-pre-wrap px-2 text-[14.5px] leading-relaxed text-ink-2">{lead.notes}</p>
        </>
      )}
    </>
  );
}

function Gone() {
  return <p className="px-2 py-8 text-center text-[14.5px] text-ink-3">Esta ficha ya no existe.</p>;
}

/** La vista rápida en sí. Quien la aloja decide dónde va: columna, cajón o diálogo. */
export function PeekCard({ chatProjectId }: { chatProjectId?: string }) {
  const peek = usePeek();
  const { openDetail, tasks } = useCrm();
  if (!peek?.target) return null;
  const { kind, id } = peek.target;
  const fullId = kind === "task" ? tasks.find((t) => t.id === id)?.projectId : id;
  return (
    <section aria-label={`Vista rápida: ${KIND_LABEL[kind].toLowerCase()}`} className="flex h-full max-h-[inherit] w-full flex-col bg-surface">
      <header className="flex h-[60px] shrink-0 items-center gap-1 border-b border-line-subtle px-2.5">
        {peek.canGoBack && (
          <button type="button" onClick={peek.back} aria-label="Volver a lo anterior" title="Volver a lo anterior" className={iconBtn}>
            <ChevronLeft className="h-5 w-5" />
          </button>
        )}
        <span className="min-w-0 flex-1 truncate px-1.5 text-[15px] font-semibold text-ink">{KIND_LABEL[kind]}</span>
        {fullId && (
          <button
            type="button"
            onClick={() => openDetail(KIND_VIEW[kind], fullId)}
            className="flex h-9 shrink-0 items-center gap-1 rounded-lg px-2.5 text-[13.5px] font-semibold text-ink-2 transition hover:bg-hover hover:text-ink"
          >
            Abrir ficha <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        )}
        <button type="button" onClick={peek.close} aria-label="Cerrar la vista rápida" title="Cerrar (Esc)" className={iconBtn}>
          <X className="h-[18px] w-[18px]" />
        </button>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto px-2.5 pb-6 pt-4">
        {kind === "task" && <TaskPeek id={id} />}
        {kind === "client" && <ClientPeek id={id} />}
        {kind === "project" && <ProjectPeek id={id} chatProjectId={chatProjectId} />}
        {kind === "lead" && <LeadPeek id={id} />}
      </div>
    </section>
  );
}

/** Para un chat incrustado en otra página: la vista rápida se abre en un diálogo. */
export function PeekDialog({ chatProjectId }: { chatProjectId?: string }) {
  const peek = usePeek();
  if (!peek) return null;
  return (
    <Dialog open={!!peek.target} onClose={peek.close} label="Vista rápida" width={460}>
      <div className="h-[min(640px,76dvh)] overflow-hidden rounded-2xl">
        <PeekCard chatProjectId={chatProjectId} />
      </div>
    </Dialog>
  );
}
