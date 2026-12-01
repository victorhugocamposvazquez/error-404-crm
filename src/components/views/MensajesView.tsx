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
    <div className="flex h-full flex-col overflow-hidden bg-canvas lg:flex-row">
      {/* Left Quiet Inbox List */}
      <aside className="flex w-full shrink-0 flex-col border-b border-line bg-master lg:w-[340px] lg:border-b-0 lg:border-r">
        <div className="px-4 py-3">
          <h1 className="text-[16px] font-semibold tracking-tight text-ink">
            Mensajes
          </h1>
          <p className="text-[12.5px] text-ink-3">
            Proyectos y cuentas en un solo lugar
          </p>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-3 pb-6">
          <div>
            <p className="px-3 pb-2 text-[12px] font-medium uppercase tracking-wider text-ink-3">
              Proyectos
            </p>
            <div className="space-y-1">
              {projects.length === 0 && (
                <p className="px-3 text-[13px] text-ink-3">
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
                    className={`flex w-full items-center justify-between gap-2.5 rounded-lg px-3 py-2 text-left transition ${
                      isSelected
                        ? "bg-surface text-ink ring-1 ring-line"
                        : "text-ink-2 hover:bg-hover hover:text-ink"
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <FolderKanban className="h-4 w-4 shrink-0 text-ink-3" />
                      <span className="truncate text-[13.5px] font-medium">
                        {proj.name}
                      </span>
                    </span>
                    {count > 0 && (
                      <span className="text-[12px] tabular-nums text-ink-3">
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="px-3 pb-2 text-[12px] font-medium uppercase tracking-wider text-ink-3">
              Clientes
            </p>
            <div className="space-y-1">
              {clients.length === 0 && (
                <p className="px-3 text-[13px] text-ink-3">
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
                    className={`flex w-full items-center justify-between gap-2.5 rounded-lg px-3 py-2 text-left transition ${
                      isSelected
                        ? "bg-surface text-ink ring-1 ring-line"
                        : "text-ink-2 hover:bg-hover hover:text-ink"
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <Building2 className="h-4 w-4 shrink-0 text-ink-3" />
                      <span className="truncate text-[13.5px] font-medium">
                        {cli.companyName}
                      </span>
                    </span>
                    {count > 0 && (
                      <span className="text-[12px] tabular-nums text-ink-3">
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
      <main className="flex flex-1 flex-col overflow-hidden bg-canvas">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-line bg-surface px-6 py-2.5">
          <div>
            <h2 className="text-[15px] font-semibold text-ink">
              {activeTitle}
            </h2>
            <p className="text-[12.5px] text-ink-3">
              {activeTarget.channel === "interno"
                ? "Canal interno — solo visible para el equipo"
                : "Canal compartido con el cliente"}
            </p>
          </div>

          <div className="inline-flex rounded-md border border-line bg-rail p-0.5 text-[13px]">
            <button
              onClick={() =>
                setSelectedChatTarget({
                  ...activeTarget,
                  channel: "interno",
                })
              }
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium transition ${
                activeTarget.channel === "interno"
                  ? "bg-btn text-btn-ink"
                  : "text-ink-3 hover:text-ink"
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
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium transition ${
                activeTarget.channel === "cliente"
                  ? "bg-btn text-btn-ink"
                  : "text-ink-3 hover:text-ink"
              }`}
            >
              <Users className="h-3.5 w-3.5" />
              <span>Con cliente</span>
            </button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto px-6 py-6 lg:px-14">
          <div className="mx-auto max-w-3xl space-y-7">
            {threadMessages.map((msg) => (
              <div key={msg.id} className="space-y-1.5">
                <div className="flex items-baseline gap-3">
                  <span className="text-[13.5px] font-semibold text-ink">
                    {msg.senderName}
                  </span>
                  <span className="text-[12.5px] text-ink-3">
                    {msg.senderRole}
                  </span>
                  <span className="ml-auto text-[12px] text-ink-4">
                    {formatMessageTime(msg.createdAt)}
                  </span>
                </div>
                <p className="text-[14px] leading-relaxed text-ink-2">
                  {msg.content}
                </p>
              </div>
            ))}

            {threadMessages.length === 0 && (
              <p className="py-16 text-center text-[13.5px] text-ink-4">
                Todavía no hay mensajes en este canal. Empieza abajo.
              </p>
            )}
          </div>
        </div>

        <form
          onSubmit={handleSend}
          className="border-t border-line bg-surface px-6 py-2.5 lg:px-14"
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
              className="flex-1 rounded-md border border-line bg-master px-3 py-2 text-[13.5px] text-ink placeholder-ink-4 focus:border-ink focus:bg-surface focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-md bg-btn px-4 py-2 text-[13px] font-medium text-btn-ink transition hover:bg-btn-hover"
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
