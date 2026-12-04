"use client";

// Chat: un chat de equipo por proyecto. A la izquierda los chats con lo que hay sin leer,
// en el centro la conversación y a la derecha la ficha (cliente, proyecto, tareas, equipo y fijados).

import React, { useEffect, useMemo, useRef, useState } from "react";
import { AtSign, PanelRight, Search } from "lucide-react";
import { useCrm } from "@/context/CrmContext";
import { fold, initialsOf, noticeOf, plainText } from "@/lib/chat";
import { PROJECT_STATUS_META, formatClock, formatDateES } from "@/lib/format";
import { isoDay } from "@/lib/id";
import { ChatMessage } from "@/types/crm";
import { Btn, Empty, cx, iconBtn } from "@/components/ui/kit";
import { ProjectStatusIcon } from "@/components/ui/status";
import { useScope } from "@/components/views/scope";
import { Conversation } from "@/components/chat/Conversation";
import { ContextPanel } from "@/components/chat/ContextPanel";
import { PeekCard, PeekProvider, usePeek } from "@/components/chat/Peek";
import { ChatSummary, teamMessages, useChats } from "@/components/chat/useChats";

type Filter = "todos" | "sin_leer" | "nombran";

/** «09:45» si es de hoy, «Ayer» o «30 nov». */
function shortTime(iso: string): string {
  const d = new Date(iso);
  const local = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  if (local === isoDay()) return formatClock(iso);
  if (local === isoDay(-1)) return "Ayer";
  return formatDateES(local);
}

function useIsDesktop() {
  const [desktop, setDesktop] = useState(false);
  useEffect(() => {
    const media = window.matchMedia("(min-width: 768px)");
    const sync = () => setDesktop(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);
  return desktop;
}

export function MensajesView() {
  return (
    <PeekProvider>
      <ChatScreen />
    </PeekProvider>
  );
}

function ChatScreen() {
  const { detailId, divisionId, projects, messages, currentUser, openDetail, closeDetail, setActiveView } = useCrm();
  const peek = usePeek();
  const { division } = useScope();
  const chats = useChats();
  const desktop = useIsDesktop();
  const [filter, setFilter] = useState<Filter>("todos");
  const [text, setText] = useState("");
  /** null: la ficha se ve sola en pantallas anchas; true o false cuando se ha elegido */
  const [info, setInfo] = useState<boolean | null>(null);
  const [focus, setFocus] = useState<{ id: string; n: number } | null>(null);

  const q = fold(text.trim());
  const visible = useMemo(() => {
    const rows: (ChatSummary & { hit?: ChatMessage })[] = [];
    for (const chat of chats) {
      if (filter === "sin_leer" && !chat.unread) continue;
      if (filter === "nombran" && !chat.mentioned) continue;
      if (!q) {
        rows.push(chat);
        continue;
      }
      const byName = fold(chat.project.name).includes(q) || fold(chat.client?.companyName ?? "").includes(q);
      const hit = [...teamMessages(messages, chat.project.id)]
        .reverse()
        .find((m) => m.kind !== "system" && !m.deleted && fold(plainText(m.content)).includes(q));
      if (byName || hit) rows.push({ ...chat, hit });
    }
    return rows;
  }, [chats, filter, q, messages]);

  // En pantalla ancha siempre hay una conversación abierta; en móvil, solo al entrar en una.
  // La que se abre sola no cambia al filtrar: abrir un chat lo da por leído.
  const [auto, setAuto] = useState<string | null>(null);
  useEffect(() => {
    if (detailId) setAuto(detailId);
    else if (desktop && (!auto || !chats.some((c) => c.project.id === auto))) setAuto(chats[0]?.project.id ?? null);
  }, [desktop, detailId, chats, auto]);
  const shownId = detailId ?? (desktop ? auto : null);
  const project = projects.find((p) => p.id === shownId);
  const open = (id: string, messageId?: string) => {
    openDetail("mensajes", id, divisionId);
    setFocus(messageId ? { id: messageId, n: Date.now() } : null);
  };

  // Alt + ↑ / ↓ cambia de chat.
  const nav = useRef({ visible, shownId, open });
  useEffect(() => {
    nav.current = { visible, shownId, open };
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!e.altKey || (e.key !== "ArrowUp" && e.key !== "ArrowDown") || document.body.dataset.overlay) return;
      const { visible: list, shownId: id, open: go } = nav.current;
      if (!list.length) return;
      e.preventDefault();
      const at = list.findIndex((c) => c.project.id === id);
      const next = (at + (e.key === "ArrowDown" ? 1 : list.length - 1)) % list.length;
      go(list[at < 0 ? 0 : next].project.id);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // En pantallas estrechas la ficha tapa la conversación: al cambiar de chat se recoge.
  // La vista rápida es del chat en el que se abrió: también se cierra.
  const closePeek = peek?.close;
  useEffect(() => {
    if (!window.matchMedia("(min-width: 1280px)").matches) setInfo((v) => (v ? false : v));
    closePeek?.();
  }, [detailId, closePeek]);
  const peeking = !!peek?.target;
  useEffect(() => {
    if (!peeking) return;
    // La vista rápida es lo que está más arriba: Esc la cierra antes que cualquier otra cosa.
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || document.body.dataset.overlay || (e.target as HTMLElement).closest?.("input, textarea")) return;
      e.stopImmediatePropagation();
      closePeek?.();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [peeking, closePeek]);

  const unreadChats = chats.filter((c) => c.unread).length;
  const mentionChats = chats.filter((c) => c.mentioned).length;
  const toggleInfo = () =>
    setInfo((v) => (v === null ? !window.matchMedia("(min-width: 1280px)").matches : !v));

  const preview = (chat: ChatSummary & { hit?: ChatMessage }) => {
    const m = chat.hit ?? chat.last;
    if (!m) return "Sin mensajes todavía";
    const name = m.senderName.split(" ")[0];
    if (m.kind === "system") {
      const notice = noticeOf(m.content);
      if (notice.type === "task_created") return `${name} creó la tarea «${notice.label}»`;
      if (notice.type === "task_done") return `${name} completó «${notice.label}»`;
      return `${name} ${plainText(m.content)}`;
    }
    return `${m.senderId === currentUser.id ? "Tú" : name}: ${plainText(m.content)}`;
  };

  return (
    <div className="relative flex h-full min-h-0 min-w-0 bg-surface">
      {/* Chats */}
      <div className={cx("relative z-10 h-full w-full shrink-0 flex-col md:flex md:w-[320px] md:shadow-card", detailId ? "hidden" : "flex")}>
        {/* en el móvil la división ya se lee arriba y el buscador va en la línea del título */}
        <div className="shrink-0 px-4 pb-3 pt-3 max-md:flex max-md:flex-wrap max-md:items-center max-md:gap-x-3 md:pt-7">
          <p className="mb-1 hidden items-center gap-2 text-[13.5px] font-semibold text-div-ink md:flex">
            <span aria-hidden className="h-2.5 w-2.5 shrink-0 rounded-full bg-div" />
            {division?.name ?? "Todas las divisiones"}
          </p>
          <h1 className="text-[26px] font-semibold leading-10 tracking-[-0.02em] text-ink md:leading-tight">Chat</h1>
          <label className="flex h-10 min-w-0 items-center gap-2 rounded-full bg-hover px-3.5 text-ink-3 ring-1 ring-transparent focus-within:ring-line-strong max-md:flex-1 md:mt-4">
            <Search className="h-4 w-4 shrink-0" />
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => e.key === "Escape" && setText("")}
              aria-label="Buscar proyecto o mensaje"
              placeholder="Buscar proyecto o mensaje"
              className="w-full min-w-0 bg-transparent text-[14.5px] text-ink placeholder:text-ink-4 focus:outline-none"
            />
          </label>
          <div role="group" aria-label="Qué chats ver" className="mt-2.5 flex gap-2 overflow-x-auto [scrollbar-width:none] max-md:basis-full md:mt-3">
            {(
              [
                ["todos", "Todos", 0],
                ["sin_leer", "Sin leer", unreadChats],
                ["nombran", "Me nombran", mentionChats],
              ] as [Filter, string, number][]
            ).map(([value, label, count]) => (
              <button
                key={value}
                type="button"
                onClick={() => setFilter(value)}
                aria-pressed={filter === value}
                className={cx(
                  "flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-[13.5px] transition",
                  filter === value ? "bg-bubble font-semibold text-ink" : "bg-hover font-medium text-ink-2 hover:text-ink"
                )}
              >
                {label}
                {count > 0 && <span className="tabular-nums text-ink-3">{count}</span>}
              </button>
            ))}
          </div>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">
          {chats.length === 0 ? (
            <Empty action={<Btn variant="outline" onClick={() => setActiveView("proyectos", divisionId)}>Ver proyectos</Btn>}>
              No estás en el equipo de ningún proyecto{division ? ` de ${division.name}` : ""}. Cuando te añadan a uno, su chat aparecerá aquí.
            </Empty>
          ) : visible.length === 0 ? (
            <p className="px-3 py-10 text-center text-[14.5px] text-ink-3">
              {q ? `Nada con «${text.trim()}».` : filter === "sin_leer" ? "Estás al día: no hay nada sin leer." : "Nadie te ha nombrado en lo que tienes sin leer."}
            </p>
          ) : (
            visible.map((chat) => {
              const current = chat.project.id === shownId;
              const m = chat.hit ?? chat.last;
              return (
                <button
                  key={chat.project.id}
                  type="button"
                  onClick={() => open(chat.project.id, chat.hit?.id)}
                  aria-current={current ? "true" : undefined}
                  className={cx(
                    "flex w-full items-center gap-3 rounded-xl px-2.5 py-2.5 text-left transition",
                    current ? "md:bg-hover" : "hover:bg-hover"
                  )}
                >
                  <span className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-div-soft text-[14px] font-bold text-div-ink">
                    {initialsOf(chat.project.name)}
                    <span
                      title={PROJECT_STATUS_META[chat.project.status].label}
                      className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-surface ring-1 ring-line"
                    >
                      <ProjectStatusIcon status={chat.project.status} />
                    </span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline gap-2">
                      <span className={cx("min-w-0 flex-1 truncate text-[15px] text-ink", chat.unread ? "font-bold" : "font-semibold")}>
                        {chat.project.name}
                      </span>
                      {m && <span className={cx("shrink-0 text-[12.5px] tabular-nums", chat.unread ? "font-semibold text-action" : "text-ink-3")}>{shortTime(m.createdAt)}</span>}
                    </span>
                    <span className="mt-0.5 flex items-center gap-2">
                      <span className={cx("min-w-0 flex-1 truncate text-[14px]", chat.unread ? "text-ink" : "text-ink-3")}>{preview(chat)}</span>
                      {chat.mentioned && (
                        <span title="Te nombran" className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-action text-action-ink">
                          <AtSign className="h-3 w-3" />
                        </span>
                      )}
                      {chat.unread > 0 && (
                        <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-action px-1.5 text-[12px] font-bold tabular-nums text-action-ink">
                          {chat.unread}
                        </span>
                      )}
                    </span>
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Conversación */}
      <div className={cx("h-full min-w-0 flex-1 md:flex", detailId ? "flex" : "hidden")}>
        {project ? (
          <Conversation
            projectId={project.id}
            title={project.name}
            shortcutsOnlyNarrow={info !== false}
            onBack={closeDetail}
            onTitle={toggleInfo}
            focus={focus}
            actions={
              <button
                type="button"
                onClick={toggleInfo}
                aria-label="Ficha: cliente, proyecto, tareas y equipo"
                title="Ficha: cliente, proyecto, tareas y equipo"
                className={iconBtn}
              >
                <PanelRight className="h-[18px] w-[18px]" />
              </button>
            }
          />
        ) : (
          <div className="flex flex-1 items-center justify-center">
            <Empty>{chats.length ? "Elige un chat de la lista." : "Aún no hay chats de equipo."}</Empty>
          </div>
        )}
      </div>

      {/* Vista rápida de lo que se pulsa en el chat: ocupa el sitio de la ficha en pantallas
          anchas, es un cajón en las medianas y una hoja inferior en el móvil. */}
      {peeking && (
        <>
          <div aria-hidden onClick={closePeek} className="fixed inset-0 z-40 bg-scrim md:hidden" />
          <div className="fixed inset-x-0 bottom-0 z-50 h-[84dvh] overflow-hidden rounded-t-[24px] bg-surface shadow-2xl md:absolute md:inset-x-auto md:inset-y-0 md:right-0 md:z-20 md:h-auto md:w-[360px] md:rounded-none xl:static xl:z-10 xl:w-[320px] xl:shrink-0 xl:shadow-card">
            <PeekCard chatProjectId={project?.id} />
          </div>
        </>
      )}

      {/* Ficha: fija en pantallas anchas; en el resto se abre encima de la conversación */}
      {project && !peeking && (
        <div
          className={cx(
            "absolute inset-y-0 right-0 z-20 w-full shadow-pop md:w-[340px] xl:static xl:z-10 xl:w-[300px] xl:shrink-0 xl:shadow-card",
            info === null ? "hidden xl:block" : info ? "block" : "hidden"
          )}
        >
          <ContextPanel
            projectId={project.id}
            onClose={() => setInfo(false)}
            onJump={(id) => {
              setFocus({ id, n: Date.now() });
              if (!window.matchMedia("(min-width: 1280px)").matches) setInfo(false);
            }}
          />
        </div>
      )}
    </div>
  );
}
