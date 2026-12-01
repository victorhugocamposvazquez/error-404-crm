"use client";

import React, { useMemo, useState } from "react";
import {
  CheckCircle2,
  Circle,
  Lock,
  MessageSquare,
  PanelRightClose,
  PanelRightOpen,
  Plus,
  Send,
  Trash2,
  Users,
} from "lucide-react";
import { useCrm } from "@/context/CrmContext";
import {
  formatCurrency,
  formatDateES,
  PROJECT_STATUS_META,
  formatMessageTime,
} from "@/lib/format";
import {
  ChatChannel,
  ProjectStatus,
  ServiceType,
  TaskPriority,
  TaskStatus,
} from "@/types/crm";
import {
  MemberAvatar,
  Modal,
  PriorityDot,
  ProjectStatusDot,
  ServiceTag,
} from "@/components/ui/CalmPrimitives";

export function ProyectosView() {
  const {
    projects,
    clients,
    tasks,
    messages,
    team,
    getMember,
    selectedProjectId,
    setSelectedProjectId,
    addProject,
    updateProject,
    deleteProject,
    addTask,
    toggleTaskDone,
    updateTaskStatus,
    deleteTask,
    sendMessage,
    currentUser,
  } = useCrm();

  const [serviceFilter, setServiceFilter] = useState<ServiceType | "todos">(
    "todos"
  );
  const [chatOpen, setChatOpen] = useState(true);
  const [chatChannel, setChatChannel] = useState<ChatChannel>("cliente");
  const [chatDraft, setChatDraft] = useState("");

  // Inline add task
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [newTaskPriority, setNewTaskPriority] = useState<TaskPriority>("media");
  const [newTaskAssignee, setNewTaskAssignee] = useState(currentUser.id);

  // Create project modal
  const [createOpen, setCreateOpen] = useState(false);
  const [projName, setProjName] = useState("");
  const [projClientId, setProjClientId] = useState(clients[0]?.id || "");
  const [projService, setProjService] = useState<ServiceType>("crm_medida");
  const [projBudget, setProjBudget] = useState("14000");
  const [projTargetDate, setProjTargetDate] = useState("2027-01-30");
  const [projSummary, setProjSummary] = useState("");

  const filteredProjects = useMemo(() => {
    if (serviceFilter === "todos") return projects;
    return projects.filter((p) => p.serviceType === serviceFilter);
  }, [projects, serviceFilter]);

  const activeProject =
    filteredProjects.find((p) => p.id === selectedProjectId) ||
    filteredProjects[0];

  const client = activeProject
    ? clients.find((c) => c.id === activeProject.clientId)
    : undefined;

  const projectTasks = activeProject
    ? tasks.filter((t) => t.projectId === activeProject.id)
    : [];
  const completedCount = projectTasks.filter(
    (t) => t.status === "hecho"
  ).length;
  const progressPct =
    projectTasks.length > 0
      ? Math.round((completedCount / projectTasks.length) * 100)
      : 0;

  const projectMessages = activeProject
    ? messages.filter(
        (m) =>
          m.entityType === "project" &&
          m.entityId === activeProject.id &&
          m.channel === chatChannel
      )
    : [];

  const handleCreateProject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!projName.trim() || !projClientId) return;
    const created = addProject({
      clientId: projClientId,
      name: projName.trim(),
      serviceType: projService,
      status: "planificacion",
      budget: Number(projBudget) || 0,
      startDate: new Date().toISOString().slice(0, 10),
      targetDate: projTargetDate,
      ownerId: currentUser.id,
      summary: projSummary.trim() || "Proyecto gestionado en Error 404.",
    });
    setProjName("");
    setProjSummary("");
    setCreateOpen(false);
    setSelectedProjectId(created.id);
  };

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProject || !newTaskTitle.trim()) return;
    addTask({
      projectId: activeProject.id,
      title: newTaskTitle.trim(),
      description: "",
      status: "pendiente",
      priority: newTaskPriority,
      assigneeId: newTaskAssignee,
      dueDate: new Date().toISOString().slice(0, 10),
    });
    setNewTaskTitle("");
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProject || !chatDraft.trim()) return;
    sendMessage({
      entityType: "project",
      entityId: activeProject.id,
      channel: chatChannel,
      content: chatDraft,
    });
    setChatDraft("");
  };

  return (
    <div className="flex h-full flex-col overflow-hidden bg-canvas lg:flex-row">
      {/* Left Master List of Projects (Editorial Base) */}
      <section className="flex w-full shrink-0 flex-col border-b border-line bg-master lg:w-[310px] lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between px-4 py-3">
          <div>
            <h1 className="text-[16px] font-semibold tracking-tight text-ink">
              Proyectos
            </h1>
            <p className="text-[12.5px] text-ink-3">
              {filteredProjects.length} en cartera
            </p>
          </div>
          <button
            onClick={() => setCreateOpen(true)}
            title="Nuevo proyecto"
            className="flex h-8 w-8 items-center justify-center rounded-md border border-line bg-surface text-ink transition hover:border-ink"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>

        {/* Quiet Filter Row */}
        <div className="flex gap-1.5 overflow-x-auto px-3 pb-3">
          {(
            [
              ["todos", "Todos"],
              ["crm_medida", "Medida"],
              ["crm_producto", "Creado"],
              ["proyecto_digital", "Digital"],
            ] as const
          ).map(([val, label]) => (
            <button
              key={val}
              onClick={() => setServiceFilter(val)}
              className={`shrink-0 rounded-md px-2.5 py-1 text-[12px] font-medium transition ${
                serviceFilter === val
                  ? "bg-btn text-btn-ink"
                  : "text-ink-3 hover:bg-hover hover:text-ink"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex-1 space-y-1 overflow-y-auto px-3 pb-6">
          {filteredProjects.length === 0 && (
            <p className="px-3 py-10 text-center text-[13.5px] text-ink-3">
              {projects.length === 0
                ? "Aún no hay proyectos. Se crean al ganar una oportunidad o desde el Catálogo."
                : "Ningún proyecto coincide con el filtro."}
            </p>
          )}
          {filteredProjects.map((proj) => {
            const pClient = clients.find((c) => c.id === proj.clientId);
            const pTasks = tasks.filter((t) => t.projectId === proj.id);
            const pDone = pTasks.filter((t) => t.status === "hecho").length;
            const pPct =
              pTasks.length > 0 ? Math.round((pDone / pTasks.length) * 100) : 0;
            const isSelected = activeProject?.id === proj.id;

            return (
              <button
                key={proj.id}
                onClick={() => setSelectedProjectId(proj.id)}
                className={`block w-full rounded-lg px-3 py-2.5 text-left transition ${
                  isSelected
                    ? "bg-surface ring-1 ring-line"
                    : "hover:bg-hover"
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[12px] text-ink-3">
                  <span className="truncate">{pClient?.companyName}</span>
                  <span className="shrink-0 font-medium tabular-nums">
                    {pPct}%
                  </span>
                </div>
                <p className="mt-1 text-[13.5px] font-semibold leading-snug text-ink">
                  {proj.name}
                </p>
                <div className="mt-2.5 flex items-center justify-between text-[12px] text-ink-3">
                  <ProjectStatusDot status={proj.status} />
                  <span>{formatDateES(proj.targetDate)}</span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Center Editorial Project Document & Inline Tasks */}
      <main className="flex min-w-0 flex-1 flex-col overflow-hidden bg-canvas">
        {activeProject ? (
          <>
            {/* Top Project Bar */}
            <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-surface px-7 py-2.5">
              <div className="flex flex-wrap items-center gap-2.5 text-[13px]">
                <span className="font-medium text-ink-3">
                  {client?.companyName}
                </span>
                <span className="text-ink-4">/</span>
                <ServiceTag type={activeProject.serviceType} />
              </div>

              <div className="flex items-center gap-2.5">
                <select
                  value={activeProject.status}
                  onChange={(e) =>
                    updateProject(activeProject.id, {
                      status: e.target.value as ProjectStatus,
                    })
                  }
                  className="rounded-md border border-line bg-surface px-3 py-1.5 text-[13px] font-medium text-ink focus:border-ink focus:outline-none"
                >
                  {(Object.keys(PROJECT_STATUS_META) as ProjectStatus[]).map(
                    (st) => (
                      <option key={st} value={st}>
                        {PROJECT_STATUS_META[st].label}
                      </option>
                    )
                  )}
                </select>

                <button
                  onClick={() => {
                    if (
                      window.confirm(
                        `¿Eliminar el proyecto "${activeProject.name}" y sus tareas?`
                      )
                    ) {
                      deleteProject(activeProject.id);
                    }
                  }}
                  title="Eliminar proyecto"
                  className="rounded-md border border-line bg-surface p-2 text-ink-3 transition hover:border-danger hover:text-danger"
                >
                  <Trash2 className="h-4 w-4" />
                </button>

                <button
                  onClick={() => setChatOpen((prev) => !prev)}
                  className={`inline-flex items-center gap-2 rounded-md border px-3 py-1.5 text-[13px] font-medium transition ${
                    chatOpen
                      ? "border-ink bg-btn text-btn-ink"
                      : "border-line bg-surface text-ink hover:border-ink"
                  }`}
                >
                  {chatOpen ? (
                    <PanelRightClose className="h-4 w-4" />
                  ) : (
                    <PanelRightOpen className="h-4 w-4" />
                  )}
                  <span>Chat</span>
                </button>
              </div>
            </header>

            <div className="flex-1 overflow-y-auto px-6 py-6 lg:px-8">
              <div className="mx-auto max-w-3xl space-y-8">
                {/* Editorial Title & Summary */}
                <div className="space-y-3 border-b border-line pb-7">
                  <h2 className="text-[22px] font-semibold tracking-tight text-ink">
                    {activeProject.name}
                  </h2>
                  <p className="text-[14px] leading-relaxed text-ink-2">
                    {activeProject.summary}
                  </p>

                  {/* Crisp Hairline Progress & Inline Editable Metadata Strip */}
                  <div className="flex flex-wrap items-center gap-4 pt-3 text-[13px] text-ink-2">
                    <div className="flex items-center gap-2.5">
                      <div className="h-2 w-28 overflow-hidden rounded-full bg-hover">
                        <div
                          className="h-full rounded-full bg-btn transition-all"
                          style={{ width: `${progressPct}%` }}
                        />
                      </div>
                      <span className="font-semibold tabular-nums text-ink">
                        {progressPct}%
                      </span>
                    </div>
                    <span className="text-ink-4">·</span>
                    <label className="inline-flex items-center gap-1.5">
                      <span className="text-ink-3">Presupuesto:</span>
                      <input
                        type="number"
                        value={activeProject.budget}
                        onChange={(e) =>
                          updateProject(activeProject.id, {
                            budget: Number(e.target.value) || 0,
                          })
                        }
                        className="w-24 rounded-md border border-transparent bg-transparent px-1.5 py-0.5 font-semibold tabular-nums text-ink hover:border-line focus:border-ink focus:bg-surface focus:outline-none"
                      />
                      <span className="text-ink-3">€</span>
                    </label>
                    <span className="text-ink-4">·</span>
                    <label className="inline-flex items-center gap-1.5">
                      <span className="text-ink-3">Entrega:</span>
                      <input
                        type="date"
                        value={activeProject.targetDate}
                        onChange={(e) =>
                          updateProject(activeProject.id, {
                            targetDate: e.target.value,
                          })
                        }
                        className="rounded-md border border-transparent bg-transparent px-1.5 py-0.5 font-medium text-ink hover:border-line focus:border-ink focus:bg-surface focus:outline-none"
                      />
                    </label>
                    <span className="text-ink-4">·</span>
                    <select
                      value={activeProject.ownerId}
                      onChange={(e) =>
                        updateProject(activeProject.id, {
                          ownerId: e.target.value,
                        })
                      }
                      aria-label="Responsable del proyecto"
                      className="rounded-md border border-transparent bg-transparent px-1.5 py-0.5 font-medium text-ink hover:border-line focus:border-ink focus:bg-surface focus:outline-none"
                    >
                      {team.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Inline Quick Add Task */}
                <form
                  onSubmit={handleAddTask}
                  className="flex flex-wrap items-center gap-2.5 rounded-lg border border-line bg-surface p-3"
                >
                  <input
                    value={newTaskTitle}
                    onChange={(e) => setNewTaskTitle(e.target.value)}
                    placeholder="Añadir nueva tarea al plan de trabajo..."
                    className="min-w-[220px] flex-1 bg-transparent px-2.5 py-1.5 text-[13.5px] text-ink placeholder-ink-4 focus:outline-none"
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={newTaskPriority}
                      onChange={(e) =>
                        setNewTaskPriority(e.target.value as TaskPriority)
                      }
                      className="rounded-md border border-line bg-master px-2.5 py-1.5 text-[12.5px] text-ink-2 focus:outline-none"
                    >
                      <option value="baja">Baja</option>
                      <option value="media">Media</option>
                      <option value="alta">Alta</option>
                    </select>
                    <select
                      value={newTaskAssignee}
                      onChange={(e) => setNewTaskAssignee(e.target.value)}
                      className="rounded-md border border-line bg-master px-2.5 py-1.5 text-[12.5px] text-ink-2 focus:outline-none"
                    >
                      {team.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name.split(" ")[0]}
                        </option>
                      ))}
                    </select>
                    <button
                      type="submit"
                      className="rounded-md bg-btn px-3 py-1.5 text-[13px] font-medium text-btn-ink hover:bg-btn-hover"
                    >
                      Añadir
                    </button>
                  </div>
                </form>

                {/* Spacious Inline-Editable Task List */}
                <div className="divide-y divide-line-subtle border-y border-line">
                  {projectTasks.map((task) => {
                    const isDone = task.status === "hecho";
                    const assignee = getMember(task.assigneeId);
                    return (
                      <div
                        key={task.id}
                        className="flex flex-col gap-3 py-4.5 transition hover:bg-master/70 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="flex items-start gap-3.5 pr-4">
                          <button
                            onClick={() => toggleTaskDone(task.id)}
                            className="mt-0.5 text-ink-4 transition hover:text-ink"
                          >
                            {isDone ? (
                              <CheckCircle2 className="h-5 w-5 text-ink" />
                            ) : (
                              <Circle className="h-5 w-5" />
                            )}
                          </button>
                          <div>
                            <p
                              className={`text-[13.5px] font-medium leading-snug ${
                                isDone
                                  ? "text-ink-4 line-through"
                                  : "text-ink"
                              }`}
                            >
                              {task.title}
                            </p>
                            {task.description && (
                              <p className="mt-0.5 text-[13px] text-ink-3">
                                {task.description}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-3.5">
                          <PriorityDot priority={task.priority} />
                          <select
                            value={task.status}
                            onChange={(e) =>
                              updateTaskStatus(
                                task.id,
                                e.target.value as TaskStatus
                              )
                            }
                            className="rounded-md border border-line bg-surface px-2.5 py-1 text-[12.5px] font-medium text-ink-2 focus:border-ink focus:outline-none"
                          >
                            <option value="pendiente">Pendiente</option>
                            <option value="en_progreso">En progreso</option>
                            <option value="en_revision">En revisión</option>
                            <option value="hecho">Completada</option>
                          </select>
                          <MemberAvatar member={assignee} size="sm" />
                          <button
                            onClick={() => deleteTask(task.id)}
                            title="Eliminar tarea"
                            className="rounded-md p-1.5 text-ink-4 transition hover:bg-hover hover:text-danger"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}

                  {projectTasks.length === 0 && (
                    <p className="py-10 text-center text-[13.5px] text-ink-3">
                      No hay tareas aún. Añade la primera arriba.
                    </p>
                  )}
                </div>
              </div>
            </div>
          </>
        ) : (
          <div className="flex flex-1 items-center justify-center text-[13.5px] text-ink-3">
            {projects.length === 0
              ? "Aquí verás las tareas, el estado y el chat de cada proyecto."
              : "Selecciona un proyecto a la izquierda."}
          </div>
        )}
      </main>

      {/* Docked Right Contextual Chat Panel (Toggleable, from Proposal 3) */}
      {chatOpen && activeProject && (
        <aside className="flex w-full shrink-0 flex-col border-t border-line bg-master xl:w-[370px] xl:border-l xl:border-t-0">
          <div className="flex items-center justify-between border-b border-line bg-surface px-4 py-2.5">
            <span className="flex items-center gap-2 text-[13.5px] font-semibold text-ink">
              <MessageSquare className="h-4 w-4 text-ink-3" />
              <span>Chat del proyecto</span>
            </span>

            <div className="inline-flex rounded-md border border-line bg-rail p-0.5 text-[12px]">
              <button
                onClick={() => setChatChannel("interno")}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium transition ${
                  chatChannel === "interno"
                    ? "bg-btn text-btn-ink"
                    : "text-ink-3 hover:text-ink"
                }`}
              >
                <Lock className="h-3 w-3" />
                Interno
              </button>
              <button
                onClick={() => setChatChannel("cliente")}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium transition ${
                  chatChannel === "cliente"
                    ? "bg-btn text-btn-ink"
                    : "text-ink-3 hover:text-ink"
                }`}
              >
                <Users className="h-3 w-3" />
                Cliente
              </button>
            </div>
          </div>

          <div className="border-b border-line bg-hover px-4 py-1.5 text-[12px] text-ink-2">
            {chatChannel === "interno"
              ? "Privado — solo visible para tu equipo"
              : `Compartido con ${client?.contactName || "el cliente"}`}
          </div>

          <div className="flex-1 space-y-5 overflow-y-auto p-4">
            {projectMessages.map((msg) => (
              <div key={msg.id} className="space-y-1">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-[13px] font-semibold text-ink">
                    {msg.senderName}
                  </span>
                  <span className="text-[12px] text-ink-3">
                    {formatMessageTime(msg.createdAt)}
                  </span>
                </div>
                <p className="text-[13.5px] leading-relaxed text-ink-2">
                  {msg.content}
                </p>
              </div>
            ))}
            {projectMessages.length === 0 && (
              <p className="py-10 text-center text-[13px] text-ink-4">
                Sin mensajes en este canal.
              </p>
            )}
          </div>

          <form
            onSubmit={handleSendChat}
            className="flex items-center gap-2 border-t border-line bg-surface p-4"
          >
            <input
              value={chatDraft}
              onChange={(e) => setChatDraft(e.target.value)}
              placeholder={
                chatChannel === "cliente"
                  ? "Responder al cliente..."
                  : "Nota interna del equipo..."
              }
              className="flex-1 rounded-md border border-line bg-master px-3 py-1.5 text-[13px] text-ink placeholder-ink-4 focus:border-ink focus:bg-surface focus:outline-none"
            />
            <button
              type="submit"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-btn text-btn-ink transition hover:bg-btn-hover"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </aside>
      )}

      {/* Create Project Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Nuevo proyecto"
        subtitle="Crea un espacio con tareas y chat contextual."
      >
        <form onSubmit={handleCreateProject} className="space-y-4">
          <div>
            <label className="block text-[12.5px] font-medium text-ink-2">
              Nombre del proyecto *
            </label>
            <input
              required
              value={projName}
              onChange={(e) => setProjName(e.target.value)}
              placeholder="Ej. CRM Comercial · Estudio Norte"
              className="mt-1 w-full rounded-md border border-line bg-surface px-3 py-1.5 text-[13.5px] focus:border-ink focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-[12.5px] font-medium text-ink-2">
                Cliente *
              </label>
              <select
                value={projClientId}
                onChange={(e) => setProjClientId(e.target.value)}
                className="mt-1 w-full rounded-md border border-line bg-surface px-3 py-1.5 text-[13.5px] focus:border-ink focus:outline-none"
              >
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.companyName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[12.5px] font-medium text-ink-2">
                Línea de servicio
              </label>
              <select
                value={projService}
                onChange={(e) => setProjService(e.target.value as ServiceType)}
                className="mt-1 w-full rounded-md border border-line bg-surface px-3 py-1.5 text-[13.5px] focus:border-ink focus:outline-none"
              >
                <option value="crm_medida">CRM a medida</option>
                <option value="crm_producto">CRM ya creado</option>
                <option value="proyecto_digital">Proyecto digital</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-[12.5px] font-medium text-ink-2">
                Presupuesto (€)
              </label>
              <input
                type="number"
                value={projBudget}
                onChange={(e) => setProjBudget(e.target.value)}
                className="mt-1 w-full rounded-md border border-line bg-surface px-3 py-1.5 text-[13.5px] focus:border-ink focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[12.5px] font-medium text-ink-2">
                Fecha objetivo
              </label>
              <input
                type="date"
                value={projTargetDate}
                onChange={(e) => setProjTargetDate(e.target.value)}
                className="mt-1 w-full rounded-md border border-line bg-surface px-3 py-1.5 text-[13.5px] focus:border-ink focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-[12.5px] font-medium text-ink-2">
              Resumen del alcance
            </label>
            <textarea
              rows={3}
              value={projSummary}
              onChange={(e) => setProjSummary(e.target.value)}
              className="mt-1 w-full rounded-md border border-line bg-surface px-3 py-1.5 text-[13.5px] focus:border-ink focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="rounded-md px-3 py-1.5 text-[13px] font-medium text-ink-2 hover:bg-hover"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-md bg-btn px-4 py-1.5 text-[13px] font-medium text-btn-ink hover:bg-btn-hover"
            >
              Crear proyecto
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
