"use client";

// Chat: los hilos de conversación de la división en la que se está, del más reciente al más antiguo.

import React, { useMemo } from "react";
import { useCrm } from "@/context/CrmContext";
import { formatMessageTime } from "@/lib/format";
import { ChatChannel, ChatEntityType, ChatMessage } from "@/types/crm";
import { Btn, Empty, ViewHeader, cx } from "@/components/ui/kit";
import { Thread } from "@/components/ui/Thread";
import { useScope } from "@/components/views/scope";

interface ThreadRef {
  entityType: ChatEntityType;
  entityId: string;
  channel: ChatChannel;
}
const same = (a: ThreadRef, b: ThreadRef) =>
  a.entityType === b.entityType && a.entityId === b.entityId && a.channel === b.channel;

export function MensajesView() {
  const { messages, projects, clients, selectedChatTarget, setSelectedChatTarget, openDetail } = useCrm();
  const { division } = useScope();

  const threads = useMemo(() => {
    const map = new Map<string, ThreadRef & { last: ChatMessage; order: number }>();
    messages.forEach((m, order) => {
      map.set(`${m.entityType}:${m.entityId}:${m.channel}`, {
        entityType: m.entityType,
        entityId: m.entityId,
        channel: m.channel,
        last: m,
        order,
      });
    });
    const divisionOf = (t: ThreadRef) =>
      (t.entityType === "project" ? projects : clients).find((x) => x.id === t.entityId)?.divisionId;
    return [...map.values()]
      .filter((t) => !division || divisionOf(t) === division.id)
      .sort((a, b) => b.order - a.order);
  }, [messages, projects, clients, division]);

  const nameOf = (t: ThreadRef) =>
    (t.entityType === "project"
      ? projects.find((p) => p.id === t.entityId)?.name
      : clients.find((c) => c.id === t.entityId)?.companyName) ?? "Eliminado";
  const current: ThreadRef | undefined =
    (selectedChatTarget && threads.find((t) => same(t, selectedChatTarget))) ?? threads[0];

  return (
    <div className="flex h-full min-w-0 flex-col">
      <ViewHeader scope={division?.name ?? "Todas las divisiones"} title="Chat" />
      {!current ? (
        <Empty>
          Aún no hay conversaciones{division ? ` en ${division.name}` : ""}. Los mensajes se escriben desde la ficha de un
          proyecto o de un cliente y aparecen aquí.
        </Empty>
      ) : (
        <div className="mx-4 mb-6 flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-line bg-surface md:mx-8 md:mb-8 md:flex-row">
          <div className="max-h-[38%] w-full shrink-0 overflow-y-auto border-b border-line md:max-h-none md:w-[340px] md:border-b-0 md:border-r">
            {threads.map((t) => (
              <button
                key={`${t.entityType}:${t.entityId}:${t.channel}`}
                type="button"
                onClick={() => setSelectedChatTarget({ entityType: t.entityType, entityId: t.entityId, channel: t.channel })}
                className={cx(
                  "block w-full border-b border-line-subtle px-5 py-3.5 text-left hover:bg-hover",
                  same(t, current) && "bg-hover"
                )}
              >
                <span className="flex items-baseline gap-2">
                  <span className="min-w-0 flex-1 truncate text-[14px] font-medium text-ink">{nameOf(t)}</span>
                  <span className="shrink-0 text-[11.5px] text-ink-4">{formatMessageTime(t.last.createdAt)}</span>
                </span>
                <span className="mt-1.5 flex items-baseline gap-2">
                  <span className="min-w-0 flex-1 truncate text-[13px] text-ink-3">
                    {t.last.senderName.split(" ")[0]}: {t.last.content}
                  </span>
                  <span className="shrink-0 text-[11.5px] text-ink-4">
                    {t.channel === "interno" ? "Interno" : "Con cliente"}
                  </span>
                </span>
              </button>
            ))}
          </div>
          <div className="min-w-0 flex-1 overflow-y-auto">
            <div className="mx-auto w-full max-w-[720px] px-5 py-6 md:px-10 md:py-8">
              <div className="mb-8 flex items-center gap-3">
                <h2 className="min-w-0 flex-1 truncate text-[16px] font-semibold text-ink">{nameOf(current)}</h2>
                <Btn
                  variant="outline"
                  onClick={() => openDetail(current.entityType === "project" ? "proyectos" : "clientes", current.entityId)}
                >
                  {current.entityType === "project" ? "Abrir proyecto" : "Abrir cliente"}
                </Btn>
              </div>
              <Thread
                key={`${current.entityType}:${current.entityId}:${current.channel}`}
                entityType={current.entityType}
                entityId={current.entityId}
                initialChannel={current.channel}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
