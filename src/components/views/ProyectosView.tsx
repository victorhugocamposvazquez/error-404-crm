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
    <div className="flex h-full flex-col overflow-hidden bg-[#FDFDFC] lg:flex-row">
      {/* Left Master List of Projects (Editorial Base) */}
      <section className="flex w-full shrink-0 flex-col border-b border-[#EAEAE6] bg-[#FAF9F7] lg:w-[310px] lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between px-5 py-5">
          <div>
            <h1 className="text-[20px] font-semibold tracking-tight text-[#18181B]">
              Proyectos
            </h1>
            <p className="text-[13.5px] text-[#71717A]">
              {filteredProjects.length} en cartera
            </p>
          </div>
          <button
            onClick={() => setCreateOpen(true)}
            title="Nuevo proyecto"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E4E4E0] bg-white text-[#18181B] transition hover:border-[#18181B]"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>

        {/* Quiet Filter Row */}
        <div className="flex gap-1.5 overflow-x-auto px-4 pb-3">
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
              className={`shrink-0 rounded-md px-2.5 py-1 text-[13px] font-medium transition ${
                serviceFilter === val
                  ? "bg-[#18181B] text-white"
                  : "text-[#71717A] hover:bg-black/[0.05] hover:text-[#18181B]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex-1 space-y-1 overflow-y-auto px-3 pb-6">
          {filteredProjects.length === 0 && (
            <p className="px-4 py-12 text-center text-[15px] text-[#71717A]">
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
                className={`block w-full rounded-xl px-4 py-4 text-left transition ${
                  isSelected
                    ? "bg-white shadow-[0_1px_2px_rgba(0,0,0,0.05)] ring-1 ring-black/[0.06]"
                    : "hover:bg-black/[0.03]"
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[13px] text-[#71717A]">
                  <span className="truncate">{pClient?.companyName}</span>
                  <span className="shrink-0 font-medium tabular-nums">
                    {pPct}%
                  </span>
                </div>
                <p className="mt-1 text-[15.5px] font-semibold leading-snug text-[#18181B]">
                  {proj.name}
                </p>
                <div className="mt-2.5 flex items-center justify-between text-[13px] text-[#71717A]">
                  <ProjectStatusDot status={proj.status} />
                  <span>{formatDateES(proj.targetDate)}</span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Center Editorial Project Document & Inline Tasks */}
      <main className="flex min-w-0 flex-1 flex-col overflow-hidden bg-[#FDFDFC]">
        {activeProject ? (
          <>
            {/* Top Project Bar */}
            <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EAEAE6] bg-white px-7 py-4">
              <div className="flex flex-wrap items-center gap-2.5 text-[14.5px]">
                <span className="font-medium text-[#71717A]">
                  {client?.companyName}
                </span>
                <span className="text-[#D4D4CE]">/</span>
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
                  className="rounded-lg border border-[#E4E4E0] bg-white px-3 py-1.5 text-[14px] font-medium text-[#18181B] focus:border-[#18181B] focus:outline-none"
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
                  className="rounded-lg border border-[#E4E4E0] bg-white p-2 text-[#71717A] transition hover:border-[#DC2626] hover:text-[#DC2626]"
                >
                  <Trash2 className="h-4 w-4" />
                </button>

                <button
                  onClick={() => setChatOpen((prev) => !prev)}
                  className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-1.5 text-[14px] font-medium transition ${
                    chatOpen
                      ? "border-[#18181B] bg-[#18181B] text-white"
                      : "border-[#E4E4E0] bg-white text-[#18181B] hover:border-[#18181B]"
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

            <div className="flex-1 overflow-y-auto px-8 py-8 lg:px-12">
              <div className="mx-auto max-w-3xl space-y-8">
                {/* Editorial Title & Summary */}
                <div className="space-y-3 border-b border-[#EAEAE6] pb-7">
                  <h2 className="text-[28px] font-semibold tracking-tight text-[#18181B]">
                    {activeProject.name}
                  </h2>
                  <p className="text-[16px] leading-relaxed text-[#52525B]">
                    {activeProject.summary}
                  </p>

                  {/* Crisp Hairline Progress & Inline Editable Metadata Strip */}
                  <div className="flex flex-wrap items-center gap-4 pt-3 text-[14px] text-[#52525B]">
                    <div className="flex items-center gap-2.5">
                      <div className="h-2 w-28 overflow-hidden rounded-full bg-[#ECECE8]">
                        <div
                          className="h-full rounded-full bg-[#18181B] transition-all"
                          style={{ width: `${progressPct}%` }}
                        />
                      </div>
                      <span className="font-semibold tabular-nums text-[#18181B]">
                        {progressPct}%
                      </span>
                    </div>
                    <span className="text-[#D4D4CE]">·</span>
                    <label className="inline-flex items-center gap-1.5">
                      <span className="text-[#71717A]">Presupuesto:</span>
                      <input
                        type="number"
                        value={activeProject.budget}
                        onChange={(e) =>
                          updateProject(activeProject.id, {
                            budget: Number(e.target.value) || 0,
                          })
                        }
                        className="w-24 rounded-md border border-transparent bg-transparent px-1.5 py-0.5 font-semibold tabular-nums text-[#18181B] hover:border-[#E4E4E0] focus:border-[#18181B] focus:bg-white focus:outline-none"
                      />
                      <span className="text-[#71717A]">€</span>
                    </label>
                    <span className="text-[#D4D4CE]">·</span>
                    <label className="inline-flex items-center gap-1.5">
                      <span className="text-[#71717A]">Entrega:</span>
                      <input
                        type="date"
                        value={activeProject.targetDate}
                        onChange={(e) =>
                          updateProject(activeProject.id, {
                            targetDate: e.target.value,
                          })
                        }
                        className="rounded-md border border-transparent bg-transparent px-1.5 py-0.5 font-medium text-[#18181B] hover:border-[#E4E4E0] focus:border-[#18181B] focus:bg-white focus:outline-none"
                      />
                    </label>
                    <span className="text-[#D4D4CE]">·</span>
                    <select
                      value={activeProject.ownerId}
                      onChange={(e) =>
                        updateProject(activeProject.id, {
                          ownerId: e.target.value,
                        })
                      }
                      aria-label="Responsable del proyecto"
                      className="rounded-md border border-transparent bg-transparent px-1.5 py-0.5 font-medium text-[#18181B] hover:border-[#E4E4E0] focus:border-[#18181B] focus:bg-white focus:outline-none"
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
                  className="flex flex-wrap items-center gap-2.5 rounded-xl border border-[#EAEAE6] bg-white p-3"
                >
                  <input
                    value={newTaskTitle}
                    onChange={(e) => setNewTaskTitle(e.target.value)}
                    placeholder="Añadir nueva tarea al plan de trabajo..."
                    className="min-w-[220px] flex-1 bg-transparent px-2.5 py-1.5 text-[15.5px] text-[#18181B] placeholder-[#A1A1AA] focus:outline-none"
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={newTaskPriority}
                      onChange={(e) =>
                        setNewTaskPriority(e.target.value as TaskPriority)
                      }
                      className="rounded-md border border-[#E4E4E0] bg-[#FAF9F7] px-2.5 py-1.5 text-[13.5px] text-[#52525B] focus:outline-none"
                    >
                      <option value="baja">Baja</option>
                      <option value="media">Media</option>
                      <option value="alta">Alta</option>
                    </select>
                    <select
                      value={newTaskAssignee}
                      onChange={(e) => setNewTaskAssignee(e.target.value)}
                      className="rounded-md border border-[#E4E4E0] bg-[#FAF9F7] px-2.5 py-1.5 text-[13.5px] text-[#52525B] focus:outline-none"
                    >
                      {team.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name.split(" ")[0]}
                        </option>
                      ))}
                    </select>
                    <button
                      type="submit"
                      className="rounded-lg bg-[#18181B] px-3.5 py-1.5 text-[14px] font-medium text-white hover:bg-[#27272A]"
                    >
                      Añadir
                    </button>
                  </div>
                </form>

                {/* Spacious Inline-Editable Task List */}
                <div className="divide-y divide-[#F0F0EC] border-y border-[#EAEAE6]">
                  {projectTasks.map((task) => {
                    const isDone = task.status === "hecho";
                    const assignee = getMember(task.assigneeId);
                    return (
                      <div
                        key={task.id}
                        className="flex flex-col gap-3 py-4.5 transition hover:bg-[#FAF9F7]/70 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="flex items-start gap-3.5 pr-4">
                          <button
                            onClick={() => toggleTaskDone(task.id)}
                            className="mt-0.5 text-[#A1A1AA] transition hover:text-[#18181B]"
                          >
                            {isDone ? (
                              <CheckCircle2 className="h-5 w-5 text-[#18181B]" />
                            ) : (
                              <Circle className="h-5 w-5" />
                            )}
                          </button>
                          <div>
                            <p
                              className={`text-[15.5px] font-medium leading-snug ${
                                isDone
                                  ? "text-[#A1A1AA] line-through"
                                  : "text-[#18181B]"
                              }`}
                            >
                              {task.title}
                            </p>
                            {task.description && (
                              <p className="mt-0.5 text-[14px] text-[#71717A]">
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
                            className="rounded-md border border-[#E4E4E0] bg-white px-2.5 py-1 text-[13.5px] font-medium text-[#3F3F46] focus:border-[#18181B] focus:outline-none"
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
                            className="rounded-md p-1.5 text-[#A1A1AA] transition hover:bg-[#F4F4F0] hover:text-[#DC2626]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}

                  {projectTasks.length === 0 && (
                    <p className="py-10 text-center text-[15px] text-[#71717A]">
                      No hay tareas aún. Añade la primera arriba.
                    </p>
                  )}
                </div>
              </div>
            </div>
          </>
        ) : (
          <div className="flex flex-1 items-center justify-center text-[15.5px] text-[#71717A]">
            {projects.length === 0
              ? "Aquí verás las tareas, el estado y el chat de cada proyecto."
              : "Selecciona un proyecto a la izquierda."}
          </div>
        )}
      </main>

      {/* Docked Right Contextual Chat Panel (Toggleable, from Proposal 3) */}
      {chatOpen && activeProject && (
        <aside className="flex w-full shrink-0 flex-col border-t border-[#EAEAE6] bg-[#FAF9F7] xl:w-[370px] xl:border-l xl:border-t-0">
          <div className="flex items-center justify-between border-b border-[#EAEAE6] bg-white px-5 py-4">
            <span className="flex items-center gap-2 text-[15px] font-semibold text-[#18181B]">
              <MessageSquare className="h-4 w-4 text-[#71717A]" />
              <span>Chat del proyecto</span>
            </span>

            <div className="inline-flex rounded-lg border border-[#E4E4E0] bg-[#F7F7F4] p-0.5 text-[13px]">
              <button
                onClick={() => setChatChannel("interno")}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium transition ${
                  chatChannel === "interno"
                    ? "bg-[#18181B] text-white"
                    : "text-[#71717A] hover:text-[#18181B]"
                }`}
              >
                <Lock className="h-3 w-3" />
                Interno
              </button>
              <button
                onClick={() => setChatChannel("cliente")}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium transition ${
                  chatChannel === "cliente"
                    ? "bg-[#18181B] text-white"
                    : "text-[#71717A] hover:text-[#18181B]"
                }`}
              >
                <Users className="h-3 w-3" />
                Cliente
              </button>
            </div>
          </div>

          <div className="border-b border-[#EAEAE6] bg-[#F4F4F0] px-5 py-2 text-[13px] text-[#52525B]">
            {chatChannel === "interno"
              ? "Privado — solo visible para tu equipo"
              : `Compartido con ${client?.contactName || "el cliente"}`}
          </div>

          <div className="flex-1 space-y-5 overflow-y-auto p-5">
            {projectMessages.map((msg) => (
              <div key={msg.id} className="space-y-1">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-[14.5px] font-semibold text-[#18181B]">
                    {msg.senderName}
                  </span>
                  <span className="text-[12.5px] text-[#71717A]">
                    {formatMessageTime(msg.createdAt)}
                  </span>
                </div>
                <p className="text-[15px] leading-relaxed text-[#3F3F46]">
                  {msg.content}
                </p>
              </div>
            ))}
            {projectMessages.length === 0 && (
              <p className="py-12 text-center text-[14.5px] text-[#A1A1AA]">
                Sin mensajes en este canal.
              </p>
            )}
          </div>

          <form
            onSubmit={handleSendChat}
            className="flex items-center gap-2 border-t border-[#EAEAE6] bg-white p-4"
          >
            <input
              value={chatDraft}
              onChange={(e) => setChatDraft(e.target.value)}
              placeholder={
                chatChannel === "cliente"
                  ? "Responder al cliente..."
                  : "Nota interna del equipo..."
              }
              className="flex-1 rounded-lg border border-[#E4E4E0] bg-[#FAF9F7] px-3.5 py-2.5 text-[14.5px] text-[#18181B] placeholder-[#A1A1AA] focus:border-[#18181B] focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#18181B] text-white transition hover:bg-[#27272A]"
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
            <label className="block text-[13.5px] font-medium text-[#52525B]">
              Nombre del proyecto *
            </label>
            <input
              required
              value={projName}
              onChange={(e) => setProjName(e.target.value)}
              placeholder="Ej. CRM Comercial · Estudio Norte"
              className="mt-1 w-full rounded-lg border border-[#E4E4E0] bg-white px-3.5 py-2.5 text-[15px] focus:border-[#18181B] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-[13.5px] font-medium text-[#52525B]">
                Cliente *
              </label>
              <select
                value={projClientId}
                onChange={(e) => setProjClientId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#E4E4E0] bg-white px-3.5 py-2.5 text-[15px] focus:border-[#18181B] focus:outline-none"
              >
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.companyName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[13.5px] font-medium text-[#52525B]">
                Línea de servicio
              </label>
              <select
                value={projService}
                onChange={(e) => setProjService(e.target.value as ServiceType)}
                className="mt-1 w-full rounded-lg border border-[#E4E4E0] bg-white px-3.5 py-2.5 text-[15px] focus:border-[#18181B] focus:outline-none"
              >
                <option value="crm_medida">CRM a medida</option>
                <option value="crm_producto">CRM ya creado</option>
                <option value="proyecto_digital">Proyecto digital</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-[13.5px] font-medium text-[#52525B]">
                Presupuesto (€)
              </label>
              <input
                type="number"
                value={projBudget}
                onChange={(e) => setProjBudget(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#E4E4E0] bg-white px-3.5 py-2.5 text-[15px] focus:border-[#18181B] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[13.5px] font-medium text-[#52525B]">
                Fecha objetivo
              </label>
              <input
                type="date"
                value={projTargetDate}
                onChange={(e) => setProjTargetDate(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#E4E4E0] bg-white px-3.5 py-2.5 text-[15px] focus:border-[#18181B] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-[13.5px] font-medium text-[#52525B]">
              Resumen del alcance
            </label>
            <textarea
              rows={3}
              value={projSummary}
              onChange={(e) => setProjSummary(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#E4E4E0] bg-white px-3.5 py-2.5 text-[15px] focus:border-[#18181B] focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="rounded-lg px-4 py-2 text-[14.5px] font-medium text-[#52525B] hover:bg-[#F4F4F0]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#18181B] px-5 py-2 text-[14.5px] font-medium text-white hover:bg-[#27272A]"
            >
              Crear proyecto
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
