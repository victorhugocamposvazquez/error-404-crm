"use client";

// Conversación de un proyecto o de un cliente, con sus dos hilos.

import React, { useState } from "react";
import { useCrm } from "@/context/CrmContext";
import { formatMessageTime } from "@/lib/format";
import { ChatChannel, ChatEntityType } from "@/types/crm";
import { Btn, Kbd, Tabs } from "@/components/ui/kit";

const CHANNELS: { value: ChatChannel; label: string }[] = [
  { value: "interno", label: "Interno" },
  { value: "cliente", label: "Con cliente" },
];

export function Thread({
  entityType,
  entityId,
  initialChannel = "interno",
  only,
}: {
  entityType: ChatEntityType;
  entityId: string;
  initialChannel?: ChatChannel;
  /** enseña solo este canal, sin pestañas */
  only?: ChatChannel;
}) {
  const { messages, sendMessage } = useCrm();
  const [channel, setChannel] = useState<ChatChannel>(only ?? initialChannel);
  const [text, setText] = useState("");
  const all = messages.filter((m) => m.entityType === entityType && m.entityId === entityId);
  const list = all.filter((m) => m.channel === channel);

  const send = () => {
    if (!text.trim()) return;
    sendMessage({ entityType, entityId, channel, content: text });
    setText("");
  };

  return (
    <div>
      {!only && (
        <Tabs
          value={channel}
          onChange={setChannel}
          options={CHANNELS.map((c) => ({ ...c, count: all.filter((m) => m.channel === c.value).length }))}
        />
      )}
      <p
        className={`mt-4 rounded-md border px-3 py-2 text-[12.5px] ${
          channel === "cliente"
            ? "border-ok/30 bg-ok/10 text-ok"
            : "border-line bg-hover text-ink-3"
        }`}
      >
        {channel === "cliente"
          ? "Canal compartido con el cliente — todo lo que escribas aquí es visible para el cliente."
          : "Canal interno privado — solo visible para tu equipo."}
      </p>
      <div className="mt-5 space-y-7">
        {list.length === 0 && (
          <p className="text-[13px] text-ink-3">
            {channel === "interno"
              ? "Sin notas internas. Lo que escribas aquí solo lo ve el equipo."
              : "Sin mensajes con el cliente en este hilo."}
          </p>
        )}
        {list.map((m) => (
          <div key={m.id}>
            <p className="flex items-baseline gap-2.5 text-[13.5px]">
              <span className="font-medium text-ink">{m.senderName}</span>
              <span className="text-[12px] text-ink-4">{formatMessageTime(m.createdAt)}</span>
            </p>
            <p className="mt-1.5 whitespace-pre-wrap text-[14px] leading-[1.7] text-ink-2">{m.content}</p>
          </div>
        ))}
      </div>
      <div className="mt-8 rounded-lg border border-line bg-surface focus-within:border-line-strong">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
              e.preventDefault();
              send();
            }
          }}
          rows={3}
          aria-label="Mensaje"
          placeholder={channel === "interno" ? "Escribe una nota interna…" : "Escribe al cliente…"}
          className="block w-full resize-none bg-transparent px-4 py-3.5 text-[14px] leading-relaxed text-ink placeholder:text-ink-4 focus:outline-none"
        />
        <div className="flex items-center justify-end gap-3 px-3 pb-3">
          <span className="text-[11.5px] text-ink-4">
            <Kbd>⌘</Kbd> <Kbd>↵</Kbd> para enviar
          </span>
          <Btn variant="primary" onClick={send} disabled={!text.trim()}>
            Enviar
          </Btn>
        </div>
      </div>
    </div>
  );
}
