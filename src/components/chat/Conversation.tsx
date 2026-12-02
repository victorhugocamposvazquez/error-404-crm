"use client";

// Chat de equipo de un proyecto: mensajes con personas nombradas y fichas enlazadas,
// respuestas, reacciones, mensajes fijados, avisos automáticos y tareas que salen de un mensaje.

import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Bell, ChevronLeft, CornerUpLeft, ListPlus, Pencil, Pin, Search, Trash2, X } from "lucide-react";
import { useCrm } from "@/context/CrmContext";
import {
  COMMANDS,
  Picked,
  QUICK_REACTIONS,
  buildTokens,
  fold,
  groupForDisplay,
  mentionToken,
  mentionsOf,
  parseCommand,
  parseContent,
  plainText,
  refToken,
  threadKey,
} from "@/lib/chat";
import { PROJECT_STATUS_META, formatClock, formatDayLabel, formatMessageTime } from "@/lib/format";
import { isoDay } from "@/lib/id";
import { ChatMessage } from "@/types/crm";
import { Btn, Dialog, Menu, cx, iconBtn, keysBlocked } from "@/components/ui/kit";
import { PROJECT_STATUSES, memberOptions } from "@/components/ui/status";
import { MemberAvatar } from "@/components/ui/CalmPrimitives";
import { Composer } from "@/components/chat/Composer";
import { MessageBody } from "@/components/chat/MessageBody";
import { teamMessages } from "@/components/chat/useChats";

const input =
  "h-11 w-full rounded-[10px] border border-line-strong bg-surface px-3 text-[15px] text-ink placeholder:text-ink-4 focus:border-ink-3 focus:outline-none";

/** Convierte un mensaje en tarea: título, para quién y para cuándo. */
function TaskDialog({ message, onClose }: { message: ChatMessage | null; onClose: () => void }) {
  const { team, currentUser, getMember, taskFromMessage } = useCrm();
  const [title, setTitle] = useState("");
  const [assigneeId, setAssigneeId] = useState(currentUser.id);
  const [dueDate, setDueDate] = useState("");
  useEffect(() => {
    if (!message) return;
    // El título sale del mensaje, sin el «@Nombre» ni la almohadilla de lo enlazado.
    const text = parseContent(message.content)
      .map((p) => (p.type === "text" ? p.text : p.type === "ref" ? p.label : ""))
      .join("")
      .replace(/\s+/g, " ")
      .replace(/^[\s,.:;]+/, "")
      .trim();
    setTitle(text.length > 90 ? `${text.slice(0, 88)}…` : text);
    // Si el mensaje nombra a alguien, lo normal es que la tarea sea suya.
    setAssigneeId(mentionsOf(message.content)[0] ?? currentUser.id);
    setDueDate("");
  }, [message, currentUser.id]);

  const assignee = getMember(assigneeId);
  const create = (e: React.FormEvent) => {
    e.preventDefault();
    if (!message || !title.trim()) return;
    taskFromMessage(message.id, { title, assigneeId, dueDate });
    onClose();
  };

  return (
    <Dialog open={!!message} onClose={onClose} label="Crear tarea desde el mensaje" width={520}>
      <form onSubmit={create} className="p-5 md:p-6">
        <h2 className="text-[18px] font-semibold text-ink">Crear tarea desde el mensaje</h2>
        <p className="mt-1 text-[14px] text-ink-3">Queda enlazada al mensaje y aparece en las tareas del proyecto.</p>
        <label className="mt-5 block text-[13.5px] font-semibold text-ink-2">
          Qué hay que hacer
          <input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} className={cx(input, "mt-1.5 font-normal")} />
        </label>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="text-[13.5px] font-semibold text-ink-2">
            Para quién
            <div className="mt-1.5">
              <Menu
                value={assigneeId}
                options={memberOptions(team)}
                onChange={setAssigneeId}
                label="Para quién"
                className={cx(input, "flex items-center gap-2.5 text-left font-normal")}
              >
                <MemberAvatar member={assignee} size="sm" />
                <span className="truncate">{assignee?.name ?? "Sin asignar"}</span>
              </Menu>
            </div>
          </div>
          <label className="block text-[13.5px] font-semibold text-ink-2">
            Para cuándo
            <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className={cx(input, "mt-1.5 font-normal")} />
          </label>
        </div>
        <div className="mt-6 flex justify-end gap-2">
          <Btn onClick={onClose}>Cancelar</Btn>
          <Btn variant="primary" type="submit" disabled={!title.trim()}>
            Crear tarea
          </Btn>
        </div>
      </form>
    </Dialog>
  );
}

function Face({ message }: { message: ChatMessage }) {
  const { getMember, currentUser } = useCrm();
  const member = getMember(message.senderId);
  const initials =
    member?.initials ??
    message.senderName
      .split(" ")
      .map((w) => w[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();
  return (
    <span
      aria-hidden
      className={cx(
        "flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[12.5px] font-semibold",
        message.senderId === currentUser.id ? "bg-div-soft text-div-ink" : "bg-hover text-ink-2"
      )}
    >
      {initials}
    </span>
  );
}

const tool = "flex h-9 w-9 items-center justify-center rounded-lg text-ink-2 transition hover:bg-hover hover:text-ink";

export function Conversation({
  projectId,
  title,
  subtitle,
  onBack,
  onTitle,
  actions,
  focus,
}: {
  projectId: string;
  title: string;
  subtitle?: string;
  /** en móvil, volver a la lista de chats */
  onBack?: () => void;
  /** al pulsar el nombre (abre la ficha lateral) */
  onTitle?: () => void;
  actions?: React.ReactNode;
  /** mensaje al que saltar; `n` cambia para repetir el salto al mismo */
  focus?: { id: string; n: number } | null;
}) {
  const {
    messages,
    tasks,
    projects,
    currentUser,
    getMember,
    sendMessage,
    editMessage,
    deleteMessage,
    reactToMessage,
    pinMessage,
    postChatNotice,
    addTask,
    updateProject,
    chatReads,
    chatReadsReady,
    markChatRead,
    showToast,
  } = useCrm();
  const me = currentUser.id;
  const project = projects.find((p) => p.id === projectId);
  const list = useMemo(() => teamMessages(messages, projectId), [messages, projectId]);
  const byId = useMemo(() => new Map(list.map((m) => [m.id, m])), [list]);
  const pinned = list.filter((m) => m.pinned && !m.deleted);

  const [replyTo, setReplyTo] = useState<ChatMessage | null>(null);
  const [editing, setEditing] = useState<ChatMessage | null>(null);
  const [taskFor, setTaskFor] = useState<ChatMessage | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState("");
  const scroller = useRef<HTMLDivElement>(null);

  // Lo que había leído al entrar marca dónde empiezan los «nuevos»; después el chat queda leído.
  const [seenAt, setSeenAt] = useState<string | undefined>(undefined);
  const snapped = useRef<string | null>(null);
  useEffect(() => {
    if (!chatReadsReady) return;
    if (snapped.current !== projectId) {
      snapped.current = projectId;
      setSeenAt(chatReads[threadKey("project", projectId)]);
    }
    markChatRead("project", projectId);
    // chatReads solo se consulta al cambiar de chat
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chatReadsReady, projectId, list.length, markChatRead]);

  useEffect(() => {
    setReplyTo(null);
    setEditing(null);
    setSelected(null);
    setSearching(false);
    setQuery("");
  }, [projectId]);

  const rows = useMemo(() => groupForDisplay(list, seenAt, me), [list, seenAt, me]);

  // Al entrar se va a lo nuevo (o al final); al llegar un mensaje, al final.
  const toBottom = useCallback(() => {
    const el = scroller.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, []);
  const placed = useRef<string | null>(null);
  useLayoutEffect(() => {
    if (!chatReadsReady || placed.current === projectId) return;
    placed.current = projectId;
    const mark = scroller.current?.querySelector("[data-new]");
    if (mark) mark.scrollIntoView({ block: "center" });
    else toBottom();
  }, [chatReadsReady, projectId, rows, toBottom]);
  const count = useRef(list.length);
  useEffect(() => {
    if (list.length > count.current) toBottom();
    count.current = list.length;
  }, [list.length, toBottom]);

  const jump = useCallback((id: string) => {
    setSearching(false);
    setQuery("");
    setSelected(id);
    setFlash(id);
    requestAnimationFrame(() => document.getElementById(`msg-${id}`)?.scrollIntoView({ block: "center", behavior: "smooth" }));
    window.setTimeout(() => setFlash((f) => (f === id ? null : f)), 1800);
  }, []);
  useEffect(() => {
    if (focus) jump(focus.id);
  }, [focus, jump]);

  const startEdit = (m: ChatMessage) => {
    setReplyTo(null);
    setEditing(m);
  };
  const remove = (m: ChatMessage) => {
    if (window.confirm("¿Borrar este mensaje? El equipo verá que se ha eliminado.")) deleteMessage(m.id);
  };
  const editLast = () => {
    const last = [...list].reverse().find((m) => m.senderId === me && m.kind !== "system" && !m.deleted);
    if (last) startEdit(last);
  };

  /** Órdenes que empiezan por «/». Devuelve false si falta algo y hay que seguir escribiendo. */
  const run = (text: string, picked: Picked[]): boolean | null => {
    const bare = /^\/([a-záéíóúñ]+)\s*$/i.exec(text.trim());
    const known = bare && COMMANDS.find((c) => c.name === bare[1].toLowerCase() && c.name !== "fijar");
    if (known) {
      showToast(`Después de /${known.name} escribe: ${known.hint.toLowerCase()}`);
      return false;
    }
    const command = parseCommand(text);
    if (!command) return null;

    if (command.name === "fijar") {
      const last = [...list].reverse().find((m) => m.kind !== "system" && !m.deleted);
      if (!last) showToast("Todavía no hay mensajes que fijar");
      else if (last.pinned) showToast("El último mensaje ya está fijado");
      else {
        pinMessage(last.id);
        showToast("Mensaje fijado");
      }
      return true;
    }
    if (command.name === "estado") {
      const q = fold(command.text);
      const label = (s: (typeof PROJECT_STATUSES)[number]) => fold(PROJECT_STATUS_META[s].label);
      const status =
        PROJECT_STATUSES.find((s) => label(s) === q) ?? PROJECT_STATUSES.find((s) => label(s).includes(q) || q.includes(label(s)));
      if (!status) {
        showToast("No conozco ese estado. Prueba: planificación, en curso, en revisión, entregado o pausado");
        return false;
      }
      if (project?.status === status) showToast(`El proyecto ya está en «${PROJECT_STATUS_META[status].label}»`);
      else updateProject(projectId, { status });
      return true;
    }

    const content = buildTokens(command.text, picked);
    const taskTitle = parseContent(content)
      .map((p) => (p.type === "text" ? p.text : p.type === "ref" ? p.label : ""))
      .join("")
      .replace(/\s+/g, " ")
      .trim();
    if (!taskTitle) {
      showToast("Falta decir qué hay que hacer");
      return false;
    }
    if (command.name === "recordar") {
      addTask({ projectId, title: taskTitle, description: "", status: "pendiente", priority: "media", assigneeId: me, dueDate: isoDay(1) });
      showToast("Apuntado: te aparecerá mañana en Hoy");
      return true;
    }
    const who = getMember(mentionsOf(content)[0] ?? me) ?? currentUser;
    const task = addTask({ projectId, title: taskTitle, description: "", status: "pendiente", priority: "media", assigneeId: who.id, dueDate: "" });
    postChatNotice(
      projectId,
      `creó la tarea ${refToken("task", task.id, task.title)}${who.id !== me ? ` para ${mentionToken(who.id, who.name)}` : ""}`
    );
    return true;
  };

  const submit = (text: string, picked: Picked[]) => {
    if (editing) {
      editMessage(editing.id, buildTokens(text, picked));
      setEditing(null);
      return;
    }
    const ran = run(text, picked);
    if (ran !== null) return ran;
    sendMessage({
      entityType: "project",
      entityId: projectId,
      channel: "interno",
      content: buildTokens(text, picked),
      replyToId: replyTo?.id,
    });
    setReplyTo(null);
    setSelected(null);
  };

  // Con un mensaje señalado: R responde, E edita, T crea tarea, F fija. ↑ y ↓ cambian de mensaje.
  const state = useRef({ list, selected, me });
  useEffect(() => {
    state.current = { list, selected, me };
  });
  useEffect(() => {
    let lastG = 0;
    const onKey = (e: KeyboardEvent) => {
      if (keysBlocked(e)) return;
      const key = e.key.toLowerCase();
      if (key === "g") {
        lastG = Date.now();
        return;
      }
      if (Date.now() - lastG < 1200) return;
      const { list: all, selected: id, me: mine } = state.current;
      const pickable = all.filter((m) => m.kind !== "system" && !m.deleted);
      if (e.key === "ArrowUp" || e.key === "ArrowDown") {
        if (!pickable.length) return;
        e.preventDefault();
        const at = pickable.findIndex((m) => m.id === id);
        const next = at < 0 ? pickable.length - 1 : Math.min(pickable.length - 1, Math.max(0, at + (e.key === "ArrowUp" ? -1 : 1)));
        setSelected(pickable[next].id);
        document.getElementById(`msg-${pickable[next].id}`)?.scrollIntoView({ block: "nearest" });
        return;
      }
      const message = pickable.find((m) => m.id === id);
      if (!message) return;
      if (e.key === "Escape") {
        e.stopImmediatePropagation();
        setSelected(null);
      } else if (key === "r") {
        e.preventDefault();
        setEditing(null);
        setReplyTo(message);
      } else if (key === "e" && message.senderId === mine) {
        e.preventDefault();
        setReplyTo(null);
        setEditing(message);
      } else if (key === "t") {
        e.preventDefault();
        setTaskFor(message);
      } else if (key === "f") {
        e.preventDefault();
        pinMessage(message.id);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pinMessage]);

  const q = fold(query.trim());
  const found = q
    ? list.filter((m) => m.kind !== "system" && !m.deleted && (fold(plainText(m.content)).includes(q) || fold(m.senderName).includes(q)))
    : [];

  const item = (m: ChatMessage, head: boolean) => {
    const mine = m.senderId === me;
    const original = m.replyToId ? byId.get(m.replyToId) : undefined;
    const reactions = Object.entries(m.reactions ?? {}).filter(([, ids]) => ids.length);
    const isSelected = selected === m.id;
    const task = m.taskId ? tasks.find((t) => t.id === m.taskId) : undefined;
    return (
      <div
        key={m.id}
        id={`msg-${m.id}`}
        onClick={(e) => {
          e.stopPropagation();
          if (!m.deleted) setSelected(m.id);
        }}
        className={cx(
          "group relative flex gap-3 rounded-xl px-2 py-1 transition-colors md:px-3",
          head && "mt-2.5",
          flash === m.id ? "bg-div-soft" : isSelected ? "bg-hover" : "md:hover:bg-hover"
        )}
      >
        <div className="flex w-9 shrink-0 justify-center pt-0.5">
          {head ? (
            <Face message={m} />
          ) : (
            <span className="hidden pt-1 text-[11px] tabular-nums text-ink-4 group-hover:block">{formatClock(m.createdAt)}</span>
          )}
        </div>
        <div className="min-w-0 max-w-[760px] flex-1">
          {head && (
            <div className="flex items-baseline gap-2">
              <span className="truncate text-[14.5px] font-semibold text-ink">{m.senderName}</span>
              <span className="shrink-0 text-[12.5px] tabular-nums text-ink-3">{formatClock(m.createdAt)}</span>
            </div>
          )}
          {m.replyToId && (
            <button
              type="button"
              onClick={() => original && jump(original.id)}
              className="mb-0.5 mt-0.5 flex max-w-full items-center gap-1.5 border-l-2 border-line-strong pl-2 text-left text-[13.5px] text-ink-3 hover:text-ink-2"
            >
              <CornerUpLeft className="h-3.5 w-3.5 shrink-0" />
              <span className="shrink-0 font-semibold">{original ? original.senderName.split(" ")[0] : "Mensaje"}</span>
              <span className="truncate">{original && !original.deleted ? plainText(original.content) : "eliminado"}</span>
            </button>
          )}
          {m.deleted ? (
            <p className="text-[14.5px] italic text-ink-3">Mensaje eliminado</p>
          ) : (
            <MessageBody content={m.content} />
          )}
          {(m.editedAt || m.pinned) && !m.deleted && (
            <p className="mt-0.5 flex items-center gap-2 text-[12.5px] text-ink-3">
              {m.pinned && (
                <span className="inline-flex items-center gap-1 font-semibold text-div-ink">
                  <Pin className="h-3 w-3" /> Fijado
                </span>
              )}
              {m.editedAt && <span>editado</span>}
            </p>
          )}
          {m.taskId && !m.deleted && (
            <p className="mt-1 text-[13.5px] text-ink-3">
              Tarea: <MessageBody inline content={refToken("task", m.taskId, task?.title ?? "eliminada")} />
            </p>
          )}
          {reactions.length > 0 && (
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {reactions.map(([emoji, ids]) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => reactToMessage(m.id, emoji)}
                  title={ids.map((id) => getMember(id)?.name ?? "Alguien").join(", ")}
                  aria-label={`${emoji} ${ids.length}`}
                  aria-pressed={ids.includes(me)}
                  className={cx(
                    "flex h-8 items-center gap-1.5 rounded-full border px-2.5 text-[13.5px] font-semibold tabular-nums",
                    ids.includes(me) ? "border-div-line bg-div-soft text-div-ink" : "border-line bg-surface text-ink-2 hover:border-line-strong"
                  )}
                >
                  <span>{emoji}</span>
                  {ids.length}
                </button>
              ))}
            </div>
          )}
        </div>

        {!m.deleted && (
          <div
            role="toolbar"
            aria-label="Acciones del mensaje"
            className={cx(
              "absolute -top-4 right-2 z-10 items-center rounded-xl border border-line bg-surface p-0.5 shadow-lg",
              isSelected ? "flex" : "hidden md:group-hover:flex"
            )}
          >
            {QUICK_REACTIONS.map((emoji, i) => (
              <button
                key={emoji}
                type="button"
                onClick={() => reactToMessage(m.id, emoji)}
                title={`Reaccionar con ${emoji}`}
                aria-label={`Reaccionar con ${emoji}`}
                className={cx(tool, "text-[17px]", i > 2 && "hidden sm:flex")}
              >
                {emoji}
              </button>
            ))}
            <span aria-hidden className="mx-0.5 h-5 w-px bg-line" />
            <button
              type="button"
              onClick={() => {
                setEditing(null);
                setReplyTo(m);
              }}
              title="Responder (R)"
              aria-label="Responder"
              className={tool}
            >
              <CornerUpLeft className="h-4 w-4" />
            </button>
            <button type="button" onClick={() => setTaskFor(m)} title="Crear tarea (T)" aria-label="Crear tarea" className={tool}>
              <ListPlus className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => pinMessage(m.id)}
              title={m.pinned ? "Soltar (F)" : "Fijar (F)"}
              aria-label={m.pinned ? "Soltar" : "Fijar"}
              className={cx(tool, m.pinned && "text-div-ink")}
            >
              <Pin className="h-4 w-4" />
            </button>
            {mine && (
              <>
                <button type="button" onClick={() => startEdit(m)} title="Editar (E)" aria-label="Editar" className={tool}>
                  <Pencil className="h-4 w-4" />
                </button>
                <button type="button" onClick={() => remove(m)} title="Borrar" aria-label="Borrar" className={cx(tool, "hover:!bg-danger-soft hover:!text-danger")}>
                  <Trash2 className="h-4 w-4" />
                </button>
              </>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="flex h-full min-h-0 min-w-0 flex-1 flex-col bg-surface">
      <header className="flex h-[60px] shrink-0 items-center gap-1 border-b border-line px-2 md:px-4">
        {onBack && (
          <button type="button" onClick={onBack} aria-label="Volver a los chats" title="Volver a los chats" className={cx(iconBtn, "md:hidden")}>
            <ChevronLeft className="h-5 w-5" />
          </button>
        )}
        {searching ? (
          <label className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-[10px] border border-line-strong px-3 text-ink-3">
            <Search className="h-4 w-4 shrink-0" />
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  e.stopPropagation();
                  setSearching(false);
                  setQuery("");
                }
              }}
              aria-label="Buscar en este chat"
              placeholder="Buscar en este chat"
              className="w-full bg-transparent text-[15px] text-ink placeholder:text-ink-4 focus:outline-none"
            />
          </label>
        ) : (
          <button type="button" onClick={onTitle} disabled={!onTitle} className="min-w-0 flex-1 px-1.5 text-left">
            <span className="block truncate text-[16px] font-semibold leading-tight text-ink">{title}</span>
            {subtitle && <span className="block truncate text-[13px] text-ink-3">{subtitle}</span>}
          </button>
        )}
        <button
          type="button"
          onClick={() => {
            setSearching((s) => !s);
            setQuery("");
          }}
          aria-label={searching ? "Cerrar la búsqueda" : "Buscar en este chat"}
          title={searching ? "Cerrar la búsqueda" : "Buscar en este chat"}
          className={iconBtn}
        >
          {searching ? <X className="h-[18px] w-[18px]" /> : <Search className="h-[18px] w-[18px]" />}
        </button>
        {actions}
      </header>

      {pinned.length > 0 && !q && (
        <button
          type="button"
          onClick={() => {
            // cada pulsación salta al fijado anterior al señalado
            const at = pinned.findIndex((m) => m.id === selected);
            jump(pinned[(at <= 0 ? pinned.length : at) - 1].id);
          }}
          className="flex h-11 shrink-0 items-center gap-2.5 border-b border-line bg-canvas px-4 text-left text-[13.5px] hover:bg-hover md:px-5"
        >
          <Pin className="h-3.5 w-3.5 shrink-0 text-div-ink" />
          <span className="shrink-0 font-semibold text-ink">{pinned.length === 1 ? "Fijado" : `${pinned.length} fijados`}</span>
          <span className="truncate text-ink-3">{plainText(pinned[pinned.length - 1].content)}</span>
        </button>
      )}

      <div ref={scroller} onClick={() => setSelected(null)} className="min-h-0 flex-1 overflow-y-auto px-1.5 pb-4 pt-5 md:px-3">
        {q ? (
          found.length === 0 ? (
            <p className="px-4 py-16 text-center text-[15px] text-ink-3">Nada en este chat con «{query.trim()}».</p>
          ) : (
            <>
              <p className="px-3 pb-2 text-[13.5px] font-semibold text-ink-3">
                {found.length === 1 ? "1 mensaje" : `${found.length} mensajes`}
              </p>
              {found.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => jump(m.id)}
                  className="flex w-full gap-3 rounded-xl px-2 py-2 text-left hover:bg-hover md:px-3"
                >
                  <Face message={m} />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline gap-2">
                      <span className="truncate text-[14.5px] font-semibold text-ink">{m.senderName}</span>
                      <span className="shrink-0 text-[12.5px] text-ink-3">{formatMessageTime(m.createdAt)}</span>
                    </span>
                    <span className="line-clamp-2 text-[14.5px] text-ink-2">{plainText(m.content)}</span>
                  </span>
                </button>
              ))}
            </>
          )
        ) : list.length === 0 ? (
          <div className="mx-auto max-w-[400px] px-4 py-16 text-center text-[15px] leading-relaxed text-ink-3">
            <p className="font-semibold text-ink-2">Aquí habla el equipo de este proyecto.</p>
            <p className="mt-2">Escribe el primer mensaje. Con @ nombras a alguien, con # enlazas una tarea o al cliente, y con / das una orden.</p>
          </div>
        ) : (
          rows.map((row, i) =>
            row.type === "day" ? (
              <div key={`d${row.day}`} className="flex items-center gap-3 px-3 pb-1 pt-4 first:pt-0">
                <span aria-hidden className="h-px flex-1 bg-line" />
                <span className="text-[12.5px] font-semibold text-ink-3 first-letter:uppercase">{formatDayLabel(row.day)}</span>
                <span aria-hidden className="h-px flex-1 bg-line" />
              </div>
            ) : row.type === "new" ? (
              <div key={`n${i}`} data-new className="flex items-center gap-3 px-3 pt-3 text-[12.5px] font-bold text-div-ink">
                <span aria-hidden className="h-px flex-1 bg-div" />
                Nuevos
                <span aria-hidden className="h-px flex-1 bg-div" />
              </div>
            ) : row.message.kind === "system" ? (
              <div key={row.message.id} className="mt-2 flex gap-3 px-2 py-1 text-[13.5px] leading-[1.7] text-ink-3 md:px-3">
                <span className="flex w-9 shrink-0 justify-center pt-1">
                  <Bell className="h-3.5 w-3.5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="font-semibold text-ink-2">{row.message.senderName.split(" ")[0]}</span>{" "}
                  <MessageBody inline content={row.message.content} />
                  <span className="ml-2 text-[12.5px] tabular-nums text-ink-4">{formatClock(row.message.createdAt)}</span>
                </span>
              </div>
            ) : (
              item(row.message, row.head)
            )
          )
        )}
      </div>

      <Composer
        key={projectId}
        projectId={projectId}
        onSubmit={submit}
        replyTo={replyTo}
        onCancelReply={() => setReplyTo(null)}
        editing={editing}
        onCancelEdit={() => setEditing(null)}
        onEditLast={editLast}
      />
      <TaskDialog message={taskFor} onClose={() => setTaskFor(null)} />
    </div>
  );
}
