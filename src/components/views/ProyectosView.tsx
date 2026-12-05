"use client";

// Proyectos: lista agrupada por estado y ficha con tareas y conversación.

import React, { useEffect, useRef, useState } from "react";
import { Columns2, MessageSquare, Plus, Trash2 } from "lucide-react";
import { useCrm } from "@/context/CrmContext";
import { PROJECT_STATUS_META, SERVICE_TYPE_META, formatCurrency, formatDateES } from "@/lib/format";
import { isoDay } from "@/lib/id";
import { teamOf, threadKey, unreadOf } from "@/lib/chat";
import { Project, ProjectStatus, Task } from "@/types/crm";
import {
  Area,
  Btn,
  DetailPage,
  Empty,
  Field,
  FilterInput,
  Group,
  GroupedList,
  Menu,
  Prop,
  PropDivider,
  Section,
  SlideOver,
  Tabs,
  ViewHeader,
  cx,
  iconBtn,
  propBtn,
} from "@/components/ui/kit";
import {
  PROJECT_STATUSES,
  PriorityIcon,
  ProjectStatusIcon,
  TASK_STATUSES,
  TaskStatusIcon,
  memberOptions,
  priorityOptions,
  projectStatusOptions,
  serviceOptions,
  taskStatusOptions,
} from "@/components/ui/status";
import { MemberAvatar } from "@/components/ui/CalmPrimitives";
import { Thread } from "@/components/ui/Thread";
import { Conversation } from "@/components/chat/Conversation";
import { PeekDialog, PeekProvider } from "@/components/chat/Peek";
import { TeamEditor } from "@/components/chat/ContextPanel";
import { teamMessages } from "@/components/chat/useChats";
import { useScope } from "@/components/views/scope";
import { DateField, quietDate } from "@/components/ui/dates";

type Tab = "activos" | "entregados" | "pausados" | "todos";
const TAB_STATUSES: Record<Tab, ProjectStatus[]> = {
  activos: ["en_curso", "revision", "planificacion"],
  entregados: ["entregado"],
  pausados: ["pausado"],
  todos: PROJECT_STATUSES,
};

export function ProyectosView() {
  const { projects, detailId, closeDetail } = useCrm();
  const project = projects.find((p) => p.id === detailId);
  return (
    <>
      <ProjectList />
      <SlideOver
        open={Boolean(project)}
        onClose={closeDetail}
        label={project ? `Proyecto · ${project.name}` : "Proyecto"}
      >
        {project && <ProjectPage project={project} />}
      </SlideOver>
    </>
  );
}

function Progress({ done, total }: { done: number; total: number }) {
  const pct = total ? Math.round((done / total) * 100) : 0;
  return (
    <span className="flex items-center gap-2 text-[12px] tabular-nums text-ink-3" title={`${done} de ${total} tareas hechas`}>
      <span className="h-1 w-14 overflow-hidden rounded-full bg-hover">
        <span className="block h-full rounded-full bg-ink-3" style={{ width: `${pct}%` }} />
      </span>
      <span className="w-9">
        {done}/{total}
      </span>
    </span>
  );
}

function normText(s: string | undefined | null): string {
  return (s ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

type ProjectSort = "entrega" | "progreso" | "nombre";

function ProjectList() {
  const { projects, clients, divisions, team, currentUser, tasks, messages, getMember, openDetail, openCreate, openChat, updateProject } = useCrm();
  const { division, inScope } = useScope();
  const [tab, setTab] = useState<Tab>("activos");
  const [query, setQuery] = useState("");
  const [ownerFilter, setOwnerFilter] = useState("todos");
  const [divFilter, setDivFilter] = useState("todas");
  const [onlyOverdue, setOnlyOverdue] = useState(false);
  const [sortBy, setSortBy] = useState<ProjectSort>("entrega");
  const today = isoDay();
  const scoped = inScope(projects);
  const clientName = (p: Project) => clients.find((c) => c.id === p.clientId)?.companyName ?? "";
  const isProjectOverdue = (p: Project) =>
    (!!p.targetDate && p.targetDate < today && p.status !== "entregado") ||
    tasks.some((t) => t.projectId === p.id && t.status !== "hecho" && !!t.dueDate && t.dueDate < today);
  const projectPct = (p: Project) => {
    const own = tasks.filter((t) => t.projectId === p.id);
    return own.length ? own.filter((t) => t.status === "hecho").length / own.length : 1;
  };
  const q = normText(query.trim());
  const shown = scoped
    .filter(
      (p) =>
        TAB_STATUSES[tab].includes(p.status) &&
        (ownerFilter === "todos" || p.ownerId === ownerFilter) &&
        (division || divFilter === "todas" || p.divisionId === divFilter) &&
        (!onlyOverdue || isProjectOverdue(p)) &&
        (!q || normText(`${p.name} ${p.summary} ${clientName(p)}`).includes(q))
    )
    .sort((a, b) => {
      if (sortBy === "nombre") return a.name.localeCompare(b.name, "es");
      if (sortBy === "progreso") return projectPct(a) - projectPct(b);
      const da = a.targetDate || "9999-12-31";
      const db = b.targetDate || "9999-12-31";
      return da.localeCompare(db);
    });
  const groups: Group<Project>[] = TAB_STATUSES[tab].map((status) => ({
    key: status,
    label: PROJECT_STATUS_META[status].label,
    icon: <ProjectStatusIcon status={status} />,
    items: shown.filter((p) => p.status === status),
  }));
  const onlyMine = ownerFilter === currentUser.id;
  const hasFilters = ownerFilter !== "todos" || (!division && divFilter !== "todas") || onlyOverdue || !!query.trim();

  return (
    <div className="flex h-full min-w-0 flex-col">
      <ViewHeader
        scope={division?.name ?? "Todas las divisiones"}
        title="Proyectos"
        left={
          <Tabs
            label="Qué proyectos ver"
            value={tab}
            onChange={setTab}
            options={[
              { value: "activos", label: "Activos", count: scoped.filter((p) => TAB_STATUSES.activos.includes(p.status)).length },
              { value: "entregados", label: "Entregados" },
              { value: "pausados", label: "Pausados" },
              { value: "todos", label: "Todos" },
            ]}
          />
        }
        search={<FilterInput value={query} onChange={setQuery} placeholder="Filtrar" />}
      >
        <Btn variant="primary" kbd="C" onClick={() => openCreate("project")}>
          <Plus className="h-3.5 w-3.5" />
          Nuevo
        </Btn>
      </ViewHeader>

      <div className="flex flex-wrap items-center gap-2 px-4 pb-3 md:px-8">
        <select
          aria-label="Filtrar por responsable"
          value={ownerFilter}
          onChange={(e) => setOwnerFilter(e.target.value)}
          className="h-9 rounded-[10px] bg-surface px-3 text-[13.5px] font-medium text-ink shadow-sm outline-none transition hover:bg-hover focus:ring-2 focus:ring-div"
        >
          <option value="todos">Todos los responsables</option>
          {team.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </select>

        {!division && divisions.length > 1 && (
          <select
            aria-label="Filtrar por división"
            value={divFilter}
            onChange={(e) => setDivFilter(e.target.value)}
            className="h-9 rounded-[10px] bg-surface px-3 text-[13.5px] font-medium text-ink shadow-sm outline-none transition hover:bg-hover focus:ring-2 focus:ring-div"
          >
            <option value="todas">Todas las divisiones</option>
            {divisions.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        )}

        <select
          aria-label="Ordenar proyectos"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as ProjectSort)}
          className="h-9 rounded-[10px] bg-surface px-3 text-[13.5px] font-medium text-ink shadow-sm outline-none transition hover:bg-hover focus:ring-2 focus:ring-div"
        >
          <option value="entrega">Ordenar: entrega próxima</option>
          <option value="progreso">Ordenar: menor progreso</option>
          <option value="nombre">Ordenar: nombre A–Z</option>
        </select>

        <button
          type="button"
          aria-pressed={onlyMine}
          onClick={() => setOwnerFilter((v) => (v === currentUser.id ? "todos" : currentUser.id))}
          className={cx(
            "inline-flex h-9 items-center rounded-[10px] px-3 text-[13.5px] font-semibold transition",
            onlyMine ? "bg-div-soft text-div-ink shadow-sm" : "bg-surface text-ink-2 shadow-sm hover:bg-hover hover:text-ink"
          )}
        >
          Solo míos
        </button>

        <button
          type="button"
          aria-pressed={onlyOverdue}
          onClick={() => setOnlyOverdue((v) => !v)}
          className={cx(
            "inline-flex h-9 items-center rounded-[10px] px-3 text-[13.5px] font-semibold transition",
            onlyOverdue ? "bg-div-soft text-div-ink shadow-sm" : "bg-surface text-ink-2 shadow-sm hover:bg-hover hover:text-ink"
          )}
        >
          Con retrasos
        </button>

        {hasFilters && (
          <button
            type="button"
            onClick={() => {
              setOwnerFilter("todos");
              setDivFilter("todas");
              setOnlyOverdue(false);
              setQuery("");
            }}
            className="inline-flex h-9 items-center rounded-[10px] px-3 text-[13.5px] font-medium text-ink-3 transition hover:bg-hover hover:text-ink"
          >
            Limpiar
          </button>
        )}

        <span className="ml-auto text-[13px] font-medium tabular-nums text-ink-3">
          {shown.length} {shown.length === 1 ? "proyecto" : "proyectos"}
        </span>
      </div>
      <GroupedList
        groups={groups}
        onOpen={(p) => openDetail("proyectos", p.id)}
        row={(p) => {
          const own = tasks.filter((t) => t.projectId === p.id);
          const msgCount = messages.filter((m) => m.entityType === "project" && m.entityId === p.id).length;
          const late = !!p.targetDate && p.targetDate < today && p.status !== "entregado";
          return (
            <>
              <Menu
                value={p.status}
                options={projectStatusOptions}
                onChange={(s) => updateProject(p.id, { status: s })}
                label="Estado"
                className={cx(iconBtn, "-ml-2")}
              >
                <ProjectStatusIcon status={p.status} />
              </Menu>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate font-semibold text-ink">{p.name}</span>
                <span className="truncate text-[13.5px] text-ink-3">{clientName(p)}</span>
              </span>
              {msgCount > 0 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    openChat("project", p.id);
                  }}
                  title={`Abrir chat del proyecto (${msgCount} mensajes)`}
                  className="hidden shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-[13px] tabular-nums text-ink-3 transition hover:bg-hover hover:text-ink md:inline-flex"
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                  {msgCount}
                </button>
              )}
              <span className="hidden sm:block">
                <Progress done={own.filter((t) => t.status === "hecho").length} total={own.length} />
              </span>
              <span className={cx("w-14 shrink-0 text-right text-[13px] tabular-nums", late ? "font-semibold text-warn" : "text-ink-3")}>
                {p.targetDate && formatDateES(p.targetDate)}
              </span>
              <span className="hidden w-20 shrink-0 text-right tabular-nums text-ink-2 lg:block">{formatCurrency(p.budget)}</span>
              <span className="hidden items-center -space-x-1.5 sm:flex">
                {(p.memberIds?.length ? p.memberIds : [p.ownerId]).slice(0, 3).map((id) => (
                  <MemberAvatar key={id} member={getMember(id)} size="sm" />
                ))}
              </span>
            </>
          );
        }}
        empty={
          <Empty>
            {scoped.length === 0
              ? `Aún no hay proyectos${division ? ` en ${division.name}` : ""}. Se crean al ganar una oportunidad, o pulsando C.`
              : "Ningún proyecto coincide con el filtro."}
          </Empty>
        }
      />
    </div>
  );
}

function TaskRow({ task }: { task: Task }) {
  const { updateTask, updateTaskStatus, deleteTask, team, getMember } = useCrm();
  return (
    <div className="group -mx-2 flex flex-wrap items-center gap-x-2 rounded-lg px-2 py-1 hover:bg-hover sm:min-h-12 sm:flex-nowrap sm:py-0">
      <Menu value={task.status} options={taskStatusOptions} onChange={(s) => updateTaskStatus(task.id, s)} label="Estado de la tarea" className={iconBtn}>
        <TaskStatusIcon status={task.status} />
      </Menu>
      {/* el título se lee entero: salta de línea si no cabe, en vez de cortarse */}
      <Area
        oneLine
        label="Tarea"
        value={task.title}
        onCommit={(v) => v.trim() && updateTask(task.id, { title: v.trim() })}
        className={cx(
          "min-w-0 flex-1 basis-[60%] !py-1.5 !text-[14px] !leading-snug hover:bg-transparent sm:basis-0",
          task.status === "hecho" ? "!text-ink-3 line-through" : "!text-ink"
        )}
      />
      <span className="hidden sm:block">
        <Menu value={task.priority} options={priorityOptions} onChange={(p) => updateTask(task.id, { priority: p })} label="Prioridad" className={iconBtn} align="right">
          <PriorityIcon priority={task.priority} />
        </Menu>
      </span>
      <DateField
        label="Fecha límite"
        value={task.dueDate}
        onChange={(v) => updateTask(task.id, { dueDate: v })}
        className={cx(quietDate, "ml-12 !w-[140px] shrink-0 !text-[13px] !text-ink-3 sm:ml-0")}
      />
      <Menu
        value={task.assigneeId}
        options={memberOptions(team)}
        onChange={(v) => updateTask(task.id, { assigneeId: v })}
        label="Responsable de la tarea"
        className={iconBtn}
        align="right"
      >
        <MemberAvatar member={getMember(task.assigneeId)} size="sm" />
      </Menu>
      <button
        type="button"
        onClick={() => deleteTask(task.id)}
        title="Eliminar tarea"
        aria-label="Eliminar tarea"
        className={cx(iconBtn, "hidden opacity-0 focus:opacity-100 group-hover:opacity-100 sm:flex")}
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

function ProjectPage({ project }: { project: Project }) {
  const { updateProject, deleteProject, closeDetail, clients, tasks, messages, team, getMember, currentUser, addTask, openDetail, openChat, divisions, chatReads, chatReadsReady } = useCrm();
  const [draft, setDraft] = useState("");
  const [panel, setPanel] = useState<"tareas" | "chat" | "cliente">("tareas");
  const [splitChat, setSplitChat] = useState(true);
  // Al abrir el chat se baja lo justo para que la caja de escribir quede a la vista.
  const chatBox = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (panel === "chat") chatBox.current?.scrollIntoView({ block: "nearest" });
  }, [panel]);
  const set = (patch: Partial<Project>) => updateProject(project.id, patch);
  const client = clients.find((c) => c.id === project.clientId);
  const division = divisions.find((d) => d.id === project.divisionId);
  const owner = getMember(project.ownerId);
  const own = tasks
    .filter((t) => t.projectId === project.id)
    .sort((a, b) => TASK_STATUSES.indexOf(a.status) - TASK_STATUSES.indexOf(b.status));
  const done = own.filter((t) => t.status === "hecho").length;
  const ofProject = messages.filter((m) => m.entityType === "project" && m.entityId === project.id);
  const teamUnread = chatReadsReady
    ? unreadOf(teamMessages(messages, project.id), currentUser.id, chatReads[threadKey("project", project.id)]).count
    : 0;
  const clientCount = ofProject.filter((m) => m.channel === "cliente").length;

  const add = () => {
    if (!draft.trim()) return;
    addTask({
      projectId: project.id,
      title: draft.trim(),
      description: "",
      status: "pendiente",
      priority: "media",
      assigneeId: currentUser.id,
      dueDate: "",
    });
    setDraft("");
  };

  return (
    <DetailPage
      crumbs={[division ? `${division.name}: proyectos` : "Proyectos", project.name]}
      onBack={closeDetail}
      actions={
        <div className="flex items-center gap-2">
          <Btn variant="outline" onClick={() => openChat("project", project.id)}>
            <MessageSquare className="h-3.5 w-3.5" />
            {/* en una ficha estrecha el botón se queda en «Chat» y el nombre del proyecto gana sitio */}
            <span className="@max-2xl:hidden">Ir al chat</span>
            <span className="@2xl:hidden">Chat</span>
          </Btn>
          <Btn
            variant="danger"
            onClick={() => {
              if (window.confirm(`¿Eliminar el proyecto ${project.name} y sus tareas?`)) {
                deleteProject(project.id);
                closeDetail();
              }
            }}
          >
            <Trash2 className="h-3.5 w-3.5" />
            Eliminar
          </Btn>
        </div>
      }
      aside={
        <>
          <Prop label="Estado">
            <Menu value={project.status} options={projectStatusOptions} onChange={(v) => set({ status: v })} label="Estado">
              <ProjectStatusIcon status={project.status} />
              <span className="truncate">{PROJECT_STATUS_META[project.status].label}</span>
            </Menu>
          </Prop>
          <Prop label="Cliente">
            <button type="button" className={propBtn} onClick={() => client && openDetail("clientes", client.id)}>
              <span className="truncate">{client?.companyName ?? "Sin cliente"}</span>
            </button>
          </Prop>
          <Prop label="Responsable">
            <Menu value={project.ownerId} options={memberOptions(team)} onChange={(v) => set({ ownerId: v })} label="Responsable">
              <MemberAvatar member={owner} size="sm" />
              <span className="truncate">{owner?.name ?? "Sin asignar"}</span>
            </Menu>
          </Prop>
          <Prop label="Servicio">
            <Menu value={project.serviceType} options={serviceOptions} onChange={(v) => set({ serviceType: v })} label="Servicio">
              <span className="truncate">{SERVICE_TYPE_META[project.serviceType].label}</span>
            </Menu>
          </Prop>
          <PropDivider />
          <Prop label="Presupuesto">
            <Field label="Presupuesto" type="number" value={String(project.budget)} display={(v) => formatCurrency(Number(v) || 0)} onCommit={(v) => set({ budget: Number(v) || 0 })} />
          </Prop>
          <Prop label="Inicio">
            <DateField label="Fecha de inicio" value={project.startDate} onChange={(v) => set({ startDate: v })} />
          </Prop>
          <Prop label="Entrega">
            <DateField label="Fecha de entrega" value={project.targetDate} onChange={(v) => set({ targetDate: v })} />
          </Prop>
          <PropDivider />
          <Prop label="Avance">
            <span className="px-2">
              <Progress done={done} total={own.length} />
            </span>
          </Prop>
          <PropDivider />
          <p className="pb-1 pl-2 text-[13.5px] text-ink-3">Equipo del proyecto</p>
          <TeamEditor project={project} />
        </>
      }
    >
      <Area
        oneLine
        label="Nombre del proyecto"
        value={project.name}
        onCommit={(v) => v.trim() && set({ name: v.trim() })}
        className="-ml-2 !py-1 !text-[22px] font-semibold !leading-tight !text-ink md:!text-[26px]"
      />
      <Area
        label="Resumen"
        value={project.summary}
        placeholder="Qué se va a entregar"
        onCommit={(v) => set({ summary: v })}
        className="-ml-2 mt-3"
      />

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-b border-line-subtle pb-3 md:mt-7">
        <Tabs
          collapse={false}
          bleed="max-md:-mx-5 max-md:px-5"
          value={panel}
          onChange={setPanel}
          options={[
            { value: "tareas", label: "Tareas", count: own.length },
            { value: "chat", label: "Chat del equipo", count: teamUnread || undefined },
            { value: "cliente", label: "Con el cliente", count: clientCount || undefined },
          ]}
        />
        {panel === "tareas" && (
          <div className="hidden xl:block">
            <Btn variant={splitChat ? "outline" : "ghost"} onClick={() => setSplitChat((v) => !v)}>
              <Columns2 className="h-3.5 w-3.5" />
              {splitChat ? "Plegar chat" : "Ver chat al lado"}
            </Btn>
          </div>
        )}
      </div>

      {panel === "tareas" ? (
        <div className={cx("grid grid-cols-1 gap-6", splitChat && "xl:grid-cols-12")}>
          <div className={cx(splitChat && "xl:col-span-7")}>
            <Section title="Tareas" meta={own.length ? `${done}/${own.length}` : undefined}>
              <div className="mb-4 flex items-center gap-3">
                <input
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && add()}
                  aria-label="Nueva tarea"
                  placeholder="Añadir tarea y pulsar Intro"
                  className="h-10 w-full rounded-[10px] bg-hover px-3.5 text-[14px] text-ink placeholder:text-ink-4 focus:bg-surface focus:outline-none focus:ring-2 focus:ring-line-strong"
                />
                <Btn variant="outline" onClick={add} disabled={!draft.trim()}>
                  <Plus className="h-3.5 w-3.5" />
                  Añadir
                </Btn>
              </div>
              {own.length === 0 && <p className="py-2 text-[13px] text-ink-3">Sin tareas todavía.</p>}
              {own.map((t) => (
                <TaskRow key={t.id} task={t} />
              ))}
            </Section>
          </div>

          {splitChat && (
            <div className="hidden h-[min(560px,62dvh)] overflow-hidden rounded-2xl bg-canvas shadow-sm xl:col-span-5 xl:mt-6 xl:block">
              <PeekProvider>
                <Conversation
                  projectId={project.id}
                  title="Chat del equipo"
                  actions={
                    <Btn variant="outline" onClick={() => openChat("project", project.id)}>
                      Pantalla completa
                    </Btn>
                  }
                />
                <PeekDialog chatProjectId={project.id} />
              </PeekProvider>
            </div>
          )}
        </div>
      ) : panel === "chat" ? (
        <div
          ref={chatBox}
          className="-mx-5 -mb-6 mt-5 h-[min(580px,62dvh)] overflow-hidden md:-mx-9 md:-mb-9 md:rounded-b-2xl"
        >
          <PeekProvider>
            <Conversation
              projectId={project.id}
              title="Chat del equipo"
              actions={
                <Btn variant="outline" onClick={() => openChat("project", project.id)}>
                  Abrir en Chat
                </Btn>
              }
            />
            <PeekDialog chatProjectId={project.id} />
          </PeekProvider>
        </div>
      ) : (
        <Section title="Con el cliente">
          <Thread entityType="project" entityId={project.id} only="cliente" />
        </Section>
      )}
    </DetailPage>
  );
}
