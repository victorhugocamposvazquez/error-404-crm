"use client";

import React, { useState } from "react";
import { Building2, FolderKanban, Lock, Send, Users } from "lucide-react";
import { useCrm } from "@/context/CrmContext";
import { formatMessageTime } from "@/lib/format";
import { ChatChannel, ChatEntityType } from "@/types/crm";

export function MensajesView() {
  const {
    projects,
    clients,
    messages,
    selectedChatTarget,
    setSelectedChatTarget,
    sendMessage,
  } = useCrm();

  const [draft, setDraft] = useState("");

  const activeTarget = selectedChatTarget || {
    entityType: "project" as ChatEntityType,
    entityId: projects[0]?.id || "",
    channel: "interno" as ChatChannel,
  };

  const activeTitle =
    activeTarget.entityType === "project"
      ? projects.find((p) => p.id === activeTarget.entityId)?.name || "Proyecto"
      : clients.find((c) => c.id === activeTarget.entityId)?.companyName ||
        "Cliente";

  const threadMessages = messages.filter(
    (m) =>
      m.entityType === activeTarget.entityType &&
      m.entityId === activeTarget.entityId &&
      m.channel === activeTarget.channel
  );

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim() || !activeTarget.entityId) return;
    sendMessage({
      entityType: activeTarget.entityType,
      entityId: activeTarget.entityId,
      channel: activeTarget.channel,
      content: draft,
    });
    setDraft("");
  };

  return (
    <div className="flex h-full flex-col overflow-hidden bg-[#FDFDFC] lg:flex-row">
      {/* Left Quiet Inbox List */}
      <aside className="flex w-full shrink-0 flex-col border-b border-[#EAEAE6] bg-[#FAF9F7] lg:w-[340px] lg:border-b-0 lg:border-r">
        <div className="px-5 py-5">
          <h1 className="text-[20px] font-semibold tracking-tight text-[#18181B]">
            Mensajes
          </h1>
          <p className="text-[13.5px] text-[#71717A]">
            Proyectos y cuentas en un solo lugar
          </p>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-3 pb-6">
          <div>
            <p className="px-3 pb-2 text-[12.5px] font-medium uppercase tracking-wider text-[#71717A]">
              Proyectos
            </p>
            <div className="space-y-1">
              {projects.length === 0 && (
                <p className="px-3 text-[14.5px] text-[#71717A]">
                  Sin proyectos todavía.
                </p>
              )}
              {projects.map((proj) => {
                const isSelected =
                  activeTarget.entityType === "project" &&
                  activeTarget.entityId === proj.id;
                const count = messages.filter(
                  (m) => m.entityType === "project" && m.entityId === proj.id
                ).length;

                return (
                  <button
                    key={proj.id}
                    onClick={() =>
                      setSelectedChatTarget({
                        entityType: "project",
                        entityId: proj.id,
                        channel: activeTarget.channel,
                      })
                    }
                    className={`flex w-full items-center justify-between gap-2.5 rounded-xl px-3.5 py-3 text-left transition ${
                      isSelected
                        ? "bg-white text-[#18181B] shadow-[0_1px_2px_rgba(0,0,0,0.05)] ring-1 ring-black/[0.06]"
                        : "text-[#52525B] hover:bg-black/[0.03] hover:text-[#18181B]"
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <FolderKanban className="h-4 w-4 shrink-0 text-[#71717A]" />
                      <span className="truncate text-[15px] font-medium">
                        {proj.name}
                      </span>
                    </span>
                    {count > 0 && (
                      <span className="text-[13px] tabular-nums text-[#71717A]">
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="px-3 pb-2 text-[12.5px] font-medium uppercase tracking-wider text-[#71717A]">
              Clientes
            </p>
            <div className="space-y-1">
              {clients.length === 0 && (
                <p className="px-3 text-[14.5px] text-[#71717A]">
                  Sin clientes todavía.
                </p>
              )}
              {clients.map((cli) => {
                const isSelected =
                  activeTarget.entityType === "client" &&
                  activeTarget.entityId === cli.id;
                const count = messages.filter(
                  (m) => m.entityType === "client" && m.entityId === cli.id
                ).length;

                return (
                  <button
                    key={cli.id}
                    onClick={() =>
                      setSelectedChatTarget({
                        entityType: "client",
                        entityId: cli.id,
                        channel: activeTarget.channel,
                      })
                    }
                    className={`flex w-full items-center justify-between gap-2.5 rounded-xl px-3.5 py-3 text-left transition ${
                      isSelected
                        ? "bg-white text-[#18181B] shadow-[0_1px_2px_rgba(0,0,0,0.05)] ring-1 ring-black/[0.06]"
                        : "text-[#52525B] hover:bg-black/[0.03] hover:text-[#18181B]"
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <Building2 className="h-4 w-4 shrink-0 text-[#71717A]" />
                      <span className="truncate text-[15px] font-medium">
                        {cli.companyName}
                      </span>
                    </span>
                    {count > 0 && (
                      <span className="text-[13px] tabular-nums text-[#71717A]">
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </aside>

      {/* Right Editorial Thread */}
      <main className="flex flex-1 flex-col overflow-hidden bg-[#FDFDFC]">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#EAEAE6] bg-white px-8 py-4">
          <div>
            <h2 className="text-[19px] font-semibold text-[#18181B]">
              {activeTitle}
            </h2>
            <p className="text-[13.5px] text-[#71717A]">
              {activeTarget.channel === "interno"
                ? "Canal interno — solo visible para el equipo"
                : "Canal compartido con el cliente"}
            </p>
          </div>

          <div className="inline-flex rounded-lg border border-[#E4E4E0] bg-[#F7F7F4] p-0.5 text-[14px]">
            <button
              onClick={() =>
                setSelectedChatTarget({
                  ...activeTarget,
                  channel: "interno",
                })
              }
              className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 font-medium transition ${
                activeTarget.channel === "interno"
                  ? "bg-[#18181B] text-white"
                  : "text-[#71717A] hover:text-[#18181B]"
              }`}
            >
              <Lock className="h-3.5 w-3.5" />
              <span>Interno</span>
            </button>
            <button
              onClick={() =>
                setSelectedChatTarget({
                  ...activeTarget,
                  channel: "cliente",
                })
              }
              className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 font-medium transition ${
                activeTarget.channel === "cliente"
                  ? "bg-[#18181B] text-white"
                  : "text-[#71717A] hover:text-[#18181B]"
              }`}
            >
              <Users className="h-3.5 w-3.5" />
              <span>Con cliente</span>
            </button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto px-8 py-8 lg:px-14">
          <div className="mx-auto max-w-3xl space-y-7">
            {threadMessages.map((msg) => (
              <div key={msg.id} className="space-y-1.5">
                <div className="flex items-baseline gap-3">
                  <span className="text-[15.5px] font-semibold text-[#18181B]">
                    {msg.senderName}
                  </span>
                  <span className="text-[13.5px] text-[#71717A]">
                    {msg.senderRole}
                  </span>
                  <span className="ml-auto text-[13px] text-[#A1A1AA]">
                    {formatMessageTime(msg.createdAt)}
                  </span>
                </div>
                <p className="text-[16px] leading-relaxed text-[#3F3F46]">
                  {msg.content}
                </p>
              </div>
            ))}

            {threadMessages.length === 0 && (
              <p className="py-16 text-center text-[15.5px] text-[#A1A1AA]">
                Todavía no hay mensajes en este canal. Empieza abajo.
              </p>
            )}
          </div>
        </div>

        <form
          onSubmit={handleSend}
          className="border-t border-[#EAEAE6] bg-white px-8 py-4 lg:px-14"
        >
          <div className="mx-auto flex max-w-3xl items-center gap-3">
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={
                activeTarget.channel === "cliente"
                  ? "Escribe un mensaje para el cliente..."
                  : "Escribe una nota o mensaje interno..."
              }
              className="flex-1 rounded-lg border border-[#E4E4E0] bg-[#FAF9F7] px-4 py-3 text-[15.5px] text-[#18181B] placeholder-[#A1A1AA] focus:border-[#18181B] focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-lg bg-[#18181B] px-5 py-3 text-[14.5px] font-medium text-white transition hover:bg-[#27272A]"
            >
              <Send className="h-4 w-4" />
              <span>Enviar</span>
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}
