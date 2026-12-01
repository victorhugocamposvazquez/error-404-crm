"use client";

import React from "react";
import {
  ArrowRight,
  CheckCircle2,
  Circle,
  MessageSquare,
} from "lucide-react";
import { useCrm } from "@/context/CrmContext";
import { formatCurrency, formatDateES } from "@/lib/format";
import {
  MemberAvatar,
  PriorityDot,
  StageDot,
} from "@/components/ui/CalmPrimitives";

export function InicioView() {
  const {
    currentUser,
    leads,
    projects,
    tasks,
    messages,
    clients,
    getMember,
    toggleTaskDone,
    setActiveView,
    openProjectDetail,
    openChat,
  } = useCrm();

  const activeLeads = leads.filter(
    (l) => l.stage !== "ganado" && l.stage !== "perdido"
  );
  const pipelineTotal = activeLeads.reduce((acc, l) => acc + l.estimatedValue, 0);
  const activeProjects = projects.filter(
    (p) => p.status !== "entregado" && p.status !== "pausado"
  );
  const openTasks = tasks.filter((t) => t.status !== "hecho");

  const upcomingFollowUps = [...activeLeads]
    .sort((a, b) => a.nextFollowUp.localeCompare(b.nextFollowUp))
    .slice(0, 5);

  const recentMessages = [...messages].slice(-4).reverse();

  return (
    <div className="flex h-full flex-col overflow-y-auto bg-canvas">
      {/* Architectural Header Bar */}
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-line px-6 py-3">
        <div>
          <h1 className="text-[16px] font-semibold tracking-tight text-ink">
            Hola, {currentUser.name.split(" ")[0]}
          </h1>
          <p className="mt-0.5 text-[13.5px] text-ink-3">
            Resumen operativo de hoy · Captación, entregas y conversaciones
          </p>
        </div>
        <button
          onClick={() => setActiveView("captacion")}
          className="inline-flex items-center gap-2 rounded-md bg-btn px-3 py-1.5 text-[13px] font-medium text-btn-ink transition hover:bg-btn-hover"
        >
          <span>Abrir captación</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </header>

      {/* Hairline KPI Strip (Swiss precision, zero floating cards) */}
      <section className="grid grid-cols-2 border-b border-line bg-surface lg:grid-cols-4">
        <button
          onClick={() => setActiveView("captacion")}
          className="px-6 py-5 text-left transition hover:bg-master"
        >
          <p className="text-[12.5px] font-medium text-ink-3">
            Pipeline activo
          </p>
          <p className="mt-1.5 font-display text-[20px] font-semibold tabular-nums text-ink">
            {formatCurrency(pipelineTotal)}
          </p>
          <p className="mt-1 text-[13px] text-ink-3">
            {activeLeads.length} oportunidades abiertas
          </p>
        </button>

        <button
          onClick={() => setActiveView("proyectos")}
          className="border-l border-line px-6 py-5 text-left transition hover:bg-master"
        >
          <p className="text-[12.5px] font-medium text-ink-3">
            Proyectos en marcha
          </p>
          <p className="mt-1.5 font-display text-[20px] font-semibold tabular-nums text-ink">
            {activeProjects.length}
          </p>
          <p className="mt-1 text-[13px] text-ink-3">
            CRMs a medida, pre-creados y web
          </p>
        </button>

        <button
          onClick={() => setActiveView("proyectos")}
          className="border-t border-line px-6 py-5 text-left transition hover:bg-master lg:border-l lg:border-t-0"
        >
          <p className="text-[12.5px] font-medium text-ink-3">
            Tareas abiertas
          </p>
          <p className="mt-1.5 font-display text-[20px] font-semibold tabular-nums text-ink">
            {openTasks.length}
          </p>
          <p className="mt-1 text-[13px] text-ink-3">
            {openTasks.filter((t) => t.priority === "alta").length} prioridad alta
          </p>
        </button>

        <button
          onClick={() => setActiveView("mensajes")}
          className="border-l border-t border-line px-6 py-5 text-left transition hover:bg-master lg:border-t-0"
        >
          <p className="text-[12.5px] font-medium text-ink-3">
            Mensajes activos
          </p>
          <p className="mt-1.5 font-display text-[20px] font-semibold tabular-nums text-ink">
            {messages.length}
          </p>
          <p className="mt-1 text-[13px] text-ink-3">
            Equipo interno y clientes
          </p>
        </button>
      </section>

      {/* Editorial Split Canvas */}
      <div className="grid flex-1 grid-cols-1 lg:grid-cols-12">
        {/* Left: Seguimientos comerciales */}
        <section className="border-b border-line lg:col-span-7 lg:border-b-0 lg:border-r">
          <div className="flex items-center justify-between border-b border-line-subtle px-6 py-3">
            <h2 className="text-[14.5px] font-semibold text-ink">
              Próximos seguimientos comerciales
            </h2>
            <button
              onClick={() => setActiveView("captacion")}
              className="text-[13px] font-medium text-ink-2 hover:text-ink"
            >
              Ver pipeline →
            </button>
          </div>

          <div className="divide-y divide-line-subtle">
            {upcomingFollowUps.length === 0 && (
              <p className="px-6 py-6 text-[13.5px] text-ink-3">
                Sin seguimientos pendientes. Cada oportunidad de Captación con fecha de próximo paso aparecerá aquí.
              </p>
            )}
            {upcomingFollowUps.map((lead) => {
              const owner = getMember(lead.ownerId);
              return (
                <div
                  key={lead.id}
                  onClick={() => setActiveView("captacion")}
                  className="flex cursor-pointer flex-col gap-3 px-6 py-3 transition hover:bg-master sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="text-[14px] font-semibold text-ink">
                        {lead.companyName}
                      </span>
                      <span className="text-[13px] text-ink-3">
                        · {lead.contactName}
                      </span>
                    </div>
                    <p className="text-[13.5px] text-ink-2">
                      {lead.nextAction || lead.title}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-6">
                    <div className="text-left sm:text-right">
                      <p className="text-[13.5px] font-semibold tabular-nums text-ink">
                        {formatCurrency(lead.estimatedValue)}
                      </p>
                      <p className="text-[12.5px] text-ink-3">
                        {formatDateES(lead.nextFollowUp)}
                      </p>
                    </div>
                    <div className="hidden sm:block">
                      <StageDot stage={lead.stage} />
                    </div>
                    <MemberAvatar member={owner} size="sm" />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Right: Tareas + Conversaciones recientes */}
        <div className="flex flex-col lg:col-span-5">
          {/* Tareas */}
          <section className="border-b border-line">
            <div className="flex items-center justify-between border-b border-line-subtle px-6 py-3">
              <h2 className="text-[14.5px] font-semibold text-ink">
                Tareas en foco
              </h2>
              <button
                onClick={() => setActiveView("proyectos")}
                className="text-[13px] font-medium text-ink-2 hover:text-ink"
              >
                Proyectos →
              </button>
            </div>

            <div className="divide-y divide-line-subtle">
              {openTasks.length === 0 && (
                <p className="px-6 py-6 text-[13.5px] text-ink-3">
                  Nada pendiente. Las tareas llegan al crear un proyecto.
                </p>
              )}
              {openTasks.slice(0, 4).map((task) => {
                const project = projects.find((p) => p.id === task.projectId);
                return (
                  <div
                    key={task.id}
                    className="flex items-start gap-4 px-6 py-4.5 transition hover:bg-master"
                  >
                    <button
                      onClick={() => toggleTaskDone(task.id)}
                      className="mt-1 text-ink-4 transition hover:text-ink"
                      title="Marcar completada"
                    >
                      {task.status === "hecho" ? (
                        <CheckCircle2 className="h-5 w-5 text-ink" />
                      ) : (
                        <Circle className="h-5 w-5" />
                      )}
                    </button>
                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="text-[13.5px] font-medium leading-snug text-ink">
                        {task.title}
                      </p>
                      <div className="flex flex-wrap items-center gap-2.5 text-[12.5px] text-ink-3">
                        {project && (
                          <button
                            onClick={() => openProjectDetail(project.id)}
                            className="hover:text-ink"
                          >
                            {project.name}
                          </button>
                        )}
                        <span>·</span>
                        <span>{formatDateES(task.dueDate)}</span>
                        <span>·</span>
                        <PriorityDot priority={task.priority} />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Mensajes recientes */}
          <section className="flex-1">
            <div className="flex items-center justify-between border-b border-line-subtle px-6 py-3">
              <h2 className="text-[14.5px] font-semibold text-ink">
                Últimos mensajes
              </h2>
              <button
                onClick={() => setActiveView("mensajes")}
                className="text-[13px] font-medium text-ink-2 hover:text-ink"
              >
                Abrir centro →
              </button>
            </div>

            <div className="divide-y divide-line-subtle">
              {recentMessages.length === 0 && (
                <p className="px-6 py-6 text-[13.5px] text-ink-3">
                  Aún no hay conversaciones.
                </p>
              )}
              {recentMessages.map((msg) => {
                const targetName =
                  msg.entityType === "project"
                    ? projects.find((p) => p.id === msg.entityId)?.name ||
                      "Proyecto"
                    : clients.find((c) => c.id === msg.entityId)?.companyName ||
                      "Cliente";

                return (
                  <button
                    key={msg.id}
                    onClick={() =>
                      openChat(msg.entityType, msg.entityId, msg.channel)
                    }
                    className="block w-full px-6 py-4.5 text-left transition hover:bg-master"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="flex min-w-0 items-center gap-2 text-[13px] font-semibold text-ink">
                        <MessageSquare className="h-4 w-4 shrink-0 text-ink-3" />
                        <span className="truncate">{targetName}</span>
                      </span>
                      <span className="shrink-0 text-[12px] text-ink-3">
                        {msg.channel === "cliente" ? "Con cliente" : "Interno"}
                      </span>
                    </div>
                    <p className="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-ink-2">
                      <span className="font-medium text-ink">
                        {msg.senderName}:{" "}
                      </span>
                      {msg.content}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
