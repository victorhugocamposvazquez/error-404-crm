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
    <div className="flex h-full flex-col overflow-y-auto bg-[#FDFDFC]">
      {/* Architectural Header Bar */}
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#EAEAE6] px-8 py-5">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight text-[#18181B]">
            Hola, {currentUser.name.split(" ")[0]}
          </h1>
          <p className="mt-0.5 text-[15px] text-[#71717A]">
            Resumen operativo de hoy · Captación, entregas y conversaciones
          </p>
        </div>
        <button
          onClick={() => setActiveView("captacion")}
          className="inline-flex items-center gap-2 rounded-lg bg-[#18181B] px-4 py-2.5 text-[14.5px] font-medium text-white transition hover:bg-[#27272A]"
        >
          <span>Abrir captación</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </header>

      {/* Hairline KPI Strip (Swiss precision, zero floating cards) */}
      <section className="grid grid-cols-2 border-b border-[#EAEAE6] bg-white lg:grid-cols-4">
        <button
          onClick={() => setActiveView("captacion")}
          className="px-8 py-6 text-left transition hover:bg-[#FAF9F7]"
        >
          <p className="text-[13.5px] font-medium text-[#71717A]">
            Pipeline activo
          </p>
          <p className="mt-1.5 font-display text-[26px] font-semibold tabular-nums text-[#18181B]">
            {formatCurrency(pipelineTotal)}
          </p>
          <p className="mt-1 text-[14px] text-[#71717A]">
            {activeLeads.length} oportunidades abiertas
          </p>
        </button>

        <button
          onClick={() => setActiveView("proyectos")}
          className="border-l border-[#EAEAE6] px-8 py-6 text-left transition hover:bg-[#FAF9F7]"
        >
          <p className="text-[13.5px] font-medium text-[#71717A]">
            Proyectos en marcha
          </p>
          <p className="mt-1.5 font-display text-[26px] font-semibold tabular-nums text-[#18181B]">
            {activeProjects.length}
          </p>
          <p className="mt-1 text-[14px] text-[#71717A]">
            CRMs a medida, pre-creados y web
          </p>
        </button>

        <button
          onClick={() => setActiveView("proyectos")}
          className="border-t border-[#EAEAE6] px-8 py-6 text-left transition hover:bg-[#FAF9F7] lg:border-l lg:border-t-0"
        >
          <p className="text-[13.5px] font-medium text-[#71717A]">
            Tareas abiertas
          </p>
          <p className="mt-1.5 font-display text-[26px] font-semibold tabular-nums text-[#18181B]">
            {openTasks.length}
          </p>
          <p className="mt-1 text-[14px] text-[#71717A]">
            {openTasks.filter((t) => t.priority === "alta").length} prioridad alta
          </p>
        </button>

        <button
          onClick={() => setActiveView("mensajes")}
          className="border-l border-t border-[#EAEAE6] px-8 py-6 text-left transition hover:bg-[#FAF9F7] lg:border-t-0"
        >
          <p className="text-[13.5px] font-medium text-[#71717A]">
            Mensajes activos
          </p>
          <p className="mt-1.5 font-display text-[26px] font-semibold tabular-nums text-[#18181B]">
            {messages.length}
          </p>
          <p className="mt-1 text-[14px] text-[#71717A]">
            Equipo interno y clientes
          </p>
        </button>
      </section>

      {/* Editorial Split Canvas */}
      <div className="grid flex-1 grid-cols-1 lg:grid-cols-12">
        {/* Left: Seguimientos comerciales */}
        <section className="border-b border-[#EAEAE6] lg:col-span-7 lg:border-b-0 lg:border-r">
          <div className="flex items-center justify-between border-b border-[#F0F0EC] px-8 py-5">
            <h2 className="text-[17px] font-semibold text-[#18181B]">
              Próximos seguimientos comerciales
            </h2>
            <button
              onClick={() => setActiveView("captacion")}
              className="text-[14px] font-medium text-[#52525B] hover:text-[#18181B]"
            >
              Ver pipeline →
            </button>
          </div>

          <div className="divide-y divide-[#F0F0EC]">
            {upcomingFollowUps.length === 0 && (
              <p className="px-8 py-8 text-[15px] text-[#71717A]">
                Sin seguimientos pendientes. Cada oportunidad de Captación con fecha de próximo paso aparecerá aquí.
              </p>
            )}
            {upcomingFollowUps.map((lead) => {
              const owner = getMember(lead.ownerId);
              return (
                <div
                  key={lead.id}
                  onClick={() => setActiveView("captacion")}
                  className="flex cursor-pointer flex-col gap-3 px-8 py-5 transition hover:bg-[#FAF9F7] sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="text-[16px] font-semibold text-[#18181B]">
                        {lead.companyName}
                      </span>
                      <span className="text-[14px] text-[#71717A]">
                        · {lead.contactName}
                      </span>
                    </div>
                    <p className="text-[15px] text-[#52525B]">
                      {lead.nextAction || lead.title}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-6">
                    <div className="text-left sm:text-right">
                      <p className="text-[15.5px] font-semibold tabular-nums text-[#18181B]">
                        {formatCurrency(lead.estimatedValue)}
                      </p>
                      <p className="text-[13.5px] text-[#71717A]">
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
          <section className="border-b border-[#EAEAE6]">
            <div className="flex items-center justify-between border-b border-[#F0F0EC] px-8 py-5">
              <h2 className="text-[17px] font-semibold text-[#18181B]">
                Tareas en foco
              </h2>
              <button
                onClick={() => setActiveView("proyectos")}
                className="text-[14px] font-medium text-[#52525B] hover:text-[#18181B]"
              >
                Proyectos →
              </button>
            </div>

            <div className="divide-y divide-[#F0F0EC]">
              {openTasks.length === 0 && (
                <p className="px-8 py-8 text-[15px] text-[#71717A]">
                  Nada pendiente. Las tareas llegan al crear un proyecto.
                </p>
              )}
              {openTasks.slice(0, 4).map((task) => {
                const project = projects.find((p) => p.id === task.projectId);
                return (
                  <div
                    key={task.id}
                    className="flex items-start gap-4 px-8 py-4.5 transition hover:bg-[#FAF9F7]"
                  >
                    <button
                      onClick={() => toggleTaskDone(task.id)}
                      className="mt-1 text-[#A1A1AA] transition hover:text-[#18181B]"
                      title="Marcar completada"
                    >
                      {task.status === "hecho" ? (
                        <CheckCircle2 className="h-5 w-5 text-[#18181B]" />
                      ) : (
                        <Circle className="h-5 w-5" />
                      )}
                    </button>
                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="text-[15.5px] font-medium leading-snug text-[#18181B]">
                        {task.title}
                      </p>
                      <div className="flex flex-wrap items-center gap-2.5 text-[13.5px] text-[#71717A]">
                        {project && (
                          <button
                            onClick={() => openProjectDetail(project.id)}
                            className="hover:text-[#18181B]"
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
            <div className="flex items-center justify-between border-b border-[#F0F0EC] px-8 py-5">
              <h2 className="text-[17px] font-semibold text-[#18181B]">
                Últimos mensajes
              </h2>
              <button
                onClick={() => setActiveView("mensajes")}
                className="text-[14px] font-medium text-[#52525B] hover:text-[#18181B]"
              >
                Abrir centro →
              </button>
            </div>

            <div className="divide-y divide-[#F0F0EC]">
              {recentMessages.length === 0 && (
                <p className="px-8 py-8 text-[15px] text-[#71717A]">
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
                    className="block w-full px-8 py-4.5 text-left transition hover:bg-[#FAF9F7]"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="flex min-w-0 items-center gap-2 text-[14.5px] font-semibold text-[#18181B]">
                        <MessageSquare className="h-4 w-4 shrink-0 text-[#71717A]" />
                        <span className="truncate">{targetName}</span>
                      </span>
                      <span className="shrink-0 text-[13px] text-[#71717A]">
                        {msg.channel === "cliente" ? "Con cliente" : "Interno"}
                      </span>
                    </div>
                    <p className="mt-1.5 line-clamp-2 text-[14.5px] leading-relaxed text-[#52525B]">
                      <span className="font-medium text-[#18181B]">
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
