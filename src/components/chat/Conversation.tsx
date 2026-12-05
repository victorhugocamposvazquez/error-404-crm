"use client";

// Chat de equipo de un proyecto, con el aspecto de la mensajería que todo el mundo conoce:
// mis mensajes a la derecha en verde, los del resto a la izquierda en blanco con su nombre,
// la hora dentro del globo y un fondo de garabatos. Lo propio del CRM va encima: accesos
// directos al cliente y al proyecto, tareas como tarjetas y fichas que se abren sin salir.

import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  Ban,
  Building2,
  Check,
  ChevronDown,
  ChevronLeft,
  Copy,
  CornerUpLeft,
  ListPlus,
  Pencil,
  Phone,
  Pin,
  PinOff,
  Search,
  Smile,
  Trash2,
  X,
} from "lucide-react";
import { useCrm } from "@/context/CrmContext";
import {
  COMMANDS,
  Picked,
  QUICK_REACTIONS,
  buildTokens,
  fold,
  groupForDisplay,
  initialsOf,
  mentionToken,
  mentionsOf,
  noticeOf,
  parseCommand,
  parseContent,
  plainText,
  refToken,
  teamOf,
  threadKey,
  toneOf,
} from "@/lib/chat";
import { PROJECT_STATUS_META, formatClock, formatDateES, formatDayLabel, formatMessageTime } from "@/lib/format";
import { isoDay } from "@/lib/id";
import { ChatMessage, Task } from "@/types/crm";
import { Btn, Dialog, Menu, cx, iconBtn, keysBlocked, useOverlay } from "@/components/ui/kit";
import { PROJECT_STATUSES, ProjectStatusIcon, TaskStatusIcon, memberOptions } from "@/components/ui/status";
import { MemberAvatar } from "@/components/ui/CalmPrimitives";
import { Composer } from "@/components/chat/Composer";
import { MessageBody } from "@/components/chat/MessageBody";
import { usePeek } from "@/components/chat/Peek";
import { teamMessages } from "@/components/chat/useChats";
import { DateField } from "@/components/ui/dates";

const input =
  "h-11 w-full rounded-[10px] bg-hover px-3 text-[15px] text-ink placeholder:text-ink-4 focus:bg-surface focus:outline-none focus:ring-2 focus:ring-line-strong";

/** true en pantallas táctiles, donde las acciones de un mensaje se abren en una hoja inferior. */
const isTouch = () => !window.matchMedia("(hover: hover) and (pointer: fine)").matches;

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
      <form onSubmit={create} className="min-h-0 flex-1 overflow-y-auto p-5 pb-[max(20px,env(safe-area-inset-bottom))] md:p-6">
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
          <div className="text-[13.5px] font-semibold text-ink-2">
            Para cuándo
            <DateField value={dueDate} onChange={setDueDate} label="Para cuándo" className={cx(input, "mt-1.5 font-normal")} />
          </div>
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
  const { getMember } = useCrm();
  const initials =
    getMember(message.senderId)?.initials ??
    message.senderName
      .split(" ")
      .map((w) => w[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();
  return (
    <span aria-hidden className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface text-[11.5px] font-semibold text-ink-2 shadow-sm">
      {initials}
    </span>
  );
}

/** Una tarea dentro de la conversación: se ve de quién es y para cuándo, y se marca sin salir del chat. */
function TaskCard({ task, caption, time, compact = false }: { task: Task; caption?: string; time?: string; compact?: boolean }) {
  const { getMember, updateTaskStatus, openDetail } = useCrm();
  const peek = usePeek();
  const done = task.status === "hecho";
  const late = !done && !!task.dueDate && task.dueDate <= isoDay();
  const toggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    updateTaskStatus(task.id, done ? "pendiente" : "hecho");
  };
  return (
    <div className={cx("w-full bg-surface text-left shadow-sm", compact ? "rounded-[10px] p-1" : "rounded-2xl p-2.5")}>
      {caption && (
        <p className="flex items-center gap-1.5 px-1.5 pb-1.5 text-[12.5px] text-ink-3">
          <ListPlus className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">{caption}</span>
          {time && <span className="ml-auto shrink-0 tabular-nums">{time}</span>}
        </p>
      )}
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={toggle}
          title={done ? "Marcar como pendiente" : "Marcar como hecha"}
          aria-label={done ? "Marcar como pendiente" : "Marcar como hecha"}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full hover:bg-hover"
        >
          <TaskStatusIcon status={task.status} />
        </button>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            if (peek) peek.open({ kind: "task", id: task.id });
            else openDetail("proyectos", task.projectId);
          }}
          className="min-w-0 flex-1 py-0.5 text-left"
        >
          <span className={cx("block text-[14.5px] font-semibold leading-snug", done ? "text-ink-3 line-through" : "text-ink", compact && "truncate")}>
            {task.title}
          </span>
          <span className={cx("block truncate text-[13px]", late ? "font-semibold text-warn" : "text-ink-3")}>
            {compact && "Tarea de "}
            {getMember(task.assigneeId)?.name ?? "sin asignar"}
            {task.dueDate && `, para el ${formatDateES(task.dueDate)}`}
          </span>
        </button>
        {!compact && (
          <button
            type="button"
            onClick={toggle}
            className={cx(
              "flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[13.5px] font-semibold transition",
              done ? "bg-ok-soft text-ok" : "bg-surface text-ink shadow-sm hover:shadow-md"
            )}
          >
            {done && <Check className="h-4 w-4" />}
            {done ? "Hecha" : "Marcar hecha"}
          </button>
        )}
      </div>
    </div>
  );
}

interface SheetAction {
  label: string;
  icon: React.ReactNode;
  run: () => void;
  danger?: boolean;
}

/** En el móvil, tocar un mensaje abre esta hoja: reacciones arriba y las acciones con su nombre. */
function ActionSheet({
  message,
  actions,
  onReact,
  onClose,
}: {
  message: ChatMessage | null;
  actions: SheetAction[];
  onReact: (emoji: string) => void;
  onClose: () => void;
}) {
  useOverlay(!!message);
  useEffect(() => {
    if (!message) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [message, onClose]);
  if (!message) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end bg-scrim" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Qué hacer con el mensaje"
        onClick={(e) => e.stopPropagation()}
        className="w-full rounded-t-[28px] bg-surface px-3 pb-[max(14px,env(safe-area-inset-bottom))] pt-2.5 shadow-2xl"
      >
        <span aria-hidden className="mx-auto mb-3 block h-1 w-10 rounded-full bg-line-strong" />
        <p className="line-clamp-2 px-2 pb-3 text-[14px] leading-snug text-ink-3">
          <span className="font-semibold text-ink-2">{message.senderName.split(" ")[0]}:</span> {plainText(message.content)}
        </p>
        <div className="flex gap-2 pb-3">
          {QUICK_REACTIONS.map((emoji) => (
            <button
              key={emoji}
              type="button"
              onClick={() => {
                onReact(emoji);
                onClose();
              }}
              aria-label={`Reaccionar con ${emoji}`}
              className="flex h-12 flex-1 items-center justify-center rounded-2xl bg-hover text-[24px]"
            >
              {emoji}
            </button>
          ))}
        </div>
        <div className="overflow-hidden rounded-2xl bg-hover">
          {actions.map((a) => (
            <button
              key={a.label}
              type="button"
              onClick={() => {
                onClose();
                a.run();
              }}
              className={cx(
                "flex h-[52px] w-full items-center gap-3.5 border-b border-line-subtle px-4 text-left text-[15.5px] font-medium last:border-b-0",
                a.danger ? "text-danger" : "text-ink"
              )}
            >
              <span className={a.danger ? "" : "text-ink-2"}>{a.icon}</span>
              {a.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/** Colores para el nombre de cada persona dentro de su globo, como en un grupo de WhatsApp. */
const NAME_TONES = ["text-info", "text-violet", "text-warn", "text-ok", "text-danger"];

const beside = "flex h-8 w-8 items-center justify-center rounded-full text-ink-3 transition hover:bg-hover hover:text-ink";
const menuItem = "flex h-10 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-[14.5px] text-ink transition hover:bg-hover";
const shortcut =
  "flex h-8 max-w-[260px] shrink-0 items-center gap-1.5 rounded-full bg-hover px-3 text-[13.5px] font-medium text-ink-2 transition hover:text-ink";

/** El pico del primer globo de cada persona. */
function Tail({ mine }: { mine: boolean }) {
  return (
    <svg aria-hidden viewBox="0 0 8 13" className={cx("absolute top-0 h-[13px] w-2", mine ? "-right-2 -scale-x-100 text-bubble" : "-left-2 text-surface")}>
      <path fill="currentColor" d="M8 0H1.6C.2 0-.3 1 .6 2.2L8 12z" />
    </svg>
  );
}

export function Conversation({
  projectId,
  title,
  subtitle,
  onBack,
  onTitle,
  actions,
  focus,
  shortcutsOnlyNarrow = false,
}: {
  projectId: string;
  title: string;
  /** por defecto, quién está en el chat */
  subtitle?: string;
  /** en móvil, volver a la lista de chats */
  onBack?: () => void;
  /** al pulsar el nombre (abre la ficha lateral) */
  onTitle?: () => void;
  actions?: React.ReactNode;
  /** mensaje al que saltar; `n` cambia para repetir el salto al mismo */
  focus?: { id: string; n: number } | null;
  /** con la ficha lateral a la vista (pantalla ancha) sobran los accesos al cliente y al proyecto */
  shortcutsOnlyNarrow?: boolean;
}) {
  const {
    messages,
    tasks,
    projects,
    clients,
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
    openDetail,
  } = useCrm();
  const peek = usePeek();
  const me = currentUser.id;
  const project = projects.find((p) => p.id === projectId);
  const team = project ? teamOf(project, tasks) : [];
  const list = useMemo(() => teamMessages(messages, projectId), [messages, projectId]);
  const byId = useMemo(() => new Map(list.map((m) => [m.id, m])), [list]);
  const pinned = list.filter((m) => m.pinned && !m.deleted);

  const [replyTo, setReplyTo] = useState<ChatMessage | null>(null);
  const [editing, setEditing] = useState<ChatMessage | null>(null);
  const [taskFor, setTaskFor] = useState<ChatMessage | null>(null);
  const [sheetFor, setSheetFor] = useState<ChatMessage | null>(null);
  /** mensaje con las reacciones o el menú abiertos (en escritorio, al lado del globo) */
  const [reactFor, setReactFor] = useState<string | null>(null);
  const [menuFor, setMenuFor] = useState<{ id: string; up: boolean } | null>(null);
  useEffect(() => {
    if (!reactFor && !menuFor) return;
    const close = () => {
      setReactFor(null);
      setMenuFor(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopImmediatePropagation();
      close();
    };
    window.addEventListener("click", close);
    window.addEventListener("keydown", onKey, true);
    return () => {
      window.removeEventListener("click", close);
      window.removeEventListener("keydown", onKey, true);
    };
  }, [reactFor, menuFor]);
  const [selected, setSelected] = useState<string | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState("");
  /** mensajes llegados mientras se leía más arriba */
  const [fresh, setFresh] = useState(0);
  const [atBottom, setAtBottom] = useState(true);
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
    setFresh(0);
  }, [projectId]);

  const rows = useMemo(() => groupForDisplay(list, seenAt, me), [list, seenAt, me]);

  // Al entrar se va a lo nuevo (o al final). Al llegar un mensaje se baja solo si ya se
  // estaba abajo o es mío; si no, se avisa con el botón de bajar.
  const toBottom = useCallback(() => {
    const el = scroller.current;
    if (el) el.scrollTop = el.scrollHeight;
    setFresh(0);
    setAtBottom(true);
  }, []);
  const placed = useRef<string | null>(null);
  useLayoutEffect(() => {
    if (!chatReadsReady || placed.current === projectId) return;
    placed.current = projectId;
    const mark = scroller.current?.querySelector("[data-new]");
    if (mark) mark.scrollIntoView({ block: "center" });
    else toBottom();
  }, [chatReadsReady, projectId, rows, toBottom]);
  const known = useRef<{ chat: string; ids: Set<string> }>({ chat: projectId, ids: new Set(list.map((m) => m.id)) });
  const bottom = useRef(true);
  useEffect(() => {
    const before = known.current;
    known.current = { chat: projectId, ids: new Set(list.map((m) => m.id)) };
    if (before.chat !== projectId) return;
    const added = list.filter((m) => !before.ids.has(m.id));
    if (!added.length) return;
    if (bottom.current || added.some((m) => m.senderId === me)) toBottom();
    else setFresh((n) => n + added.length);
  }, [list, projectId, me, toBottom]);
  const onScroll = () => {
    const el = scroller.current;
    if (!el) return;
    const near = el.scrollHeight - el.scrollTop - el.clientHeight < 120;
    bottom.current = near;
    setAtBottom(near);
    if (near) setFresh(0);
  };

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

  const startReply = (m: ChatMessage) => {
    setEditing(null);
    setReplyTo(m);
  };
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

  const copy = (m: ChatMessage) => {
    void navigator.clipboard?.writeText(plainText(m.content));
    showToast("Texto copiado");
  };

  const sheetActions: SheetAction[] = sheetFor
    ? [
        { label: "Responder", icon: <CornerUpLeft className="h-5 w-5" />, run: () => startReply(sheetFor) },
        { label: "Crear tarea con este mensaje", icon: <ListPlus className="h-5 w-5" />, run: () => setTaskFor(sheetFor) },
        {
          label: sheetFor.pinned ? "Soltar" : "Fijar arriba",
          icon: sheetFor.pinned ? <PinOff className="h-5 w-5" /> : <Pin className="h-5 w-5" />,
          run: () => pinMessage(sheetFor.id),
        },
        {
          label: "Copiar el texto",
          icon: <Copy className="h-5 w-5" />,
          run: () => copy(sheetFor),
        },
        ...(sheetFor.senderId === me
          ? [
              { label: "Editar", icon: <Pencil className="h-5 w-5" />, run: () => startEdit(sheetFor) },
              { label: "Borrar", icon: <Trash2 className="h-5 w-5" />, run: () => remove(sheetFor), danger: true },
            ]
          : []),
      ]
    : [];

  const bubble = (m: ChatMessage, head: boolean) => {
    const mine = m.senderId === me;
    const original = m.replyToId ? byId.get(m.replyToId) : undefined;
    const reactions = Object.entries(m.reactions ?? {}).filter(([, ids]) => ids.length);
    const marked = selected === m.id || flash === m.id;
    const task = m.taskId ? tasks.find((t) => t.id === m.taskId) : undefined;
    const open = selected === m.id || reactFor === m.id || menuFor?.id === m.id;

    // Acciones del mensaje: aparecen al pasar por él. Con sitio van al lado del globo; en una
    // conversación estrecha, flotando sobre su esquina. En pantallas táctiles no se pintan:
    // ahí tocar el globo abre la hoja inferior.
    const side = !m.deleted && (
      <div
        onClick={(e) => e.stopPropagation()}
        className={cx(
          "absolute -top-4 z-10 hidden shrink-0 items-center gap-0.5 rounded-full bg-surface p-0.5 shadow-raised md:flex",
          mine ? "left-4" : "right-4",
          "@2xl:relative @2xl:inset-auto @2xl:self-start @2xl:bg-transparent @2xl:p-0 @2xl:shadow-none",
          open ? "visible" : "invisible [@media(hover:hover)]:group-hover:visible"
        )}
      >
        <button
          type="button"
          onClick={() => {
            setMenuFor(null);
            setReactFor(reactFor === m.id ? null : m.id);
          }}
          title="Reaccionar"
          aria-label="Reaccionar"
          aria-expanded={reactFor === m.id}
          className={beside}
        >
          <Smile className="h-[18px] w-[18px]" />
        </button>
        <button type="button" onClick={() => startReply(m)} title="Responder (R)" aria-label="Responder" className={beside}>
          <CornerUpLeft className="h-[18px] w-[18px]" />
        </button>
        <button type="button" onClick={() => setTaskFor(m)} title="Crear una tarea con este mensaje (T)" aria-label="Crear tarea" className={beside}>
          <ListPlus className="h-[18px] w-[18px]" />
        </button>
        <button
          type="button"
          onClick={(e) => {
            setReactFor(null);
            // El menú se abre hacia donde hay sitio dentro de la conversación, no de la pantalla: el
            // chat también va metido en la ficha de un proyecto, y ahí ocupa solo una parte.
            const at = e.currentTarget.getBoundingClientRect();
            const box = scroller.current?.getBoundingClientRect();
            const up = !!box && box.bottom - at.bottom < at.top - box.top;
            setMenuFor(menuFor?.id === m.id ? null : { id: m.id, up });
          }}
          title="Más acciones"
          aria-label="Más acciones"
          aria-haspopup="menu"
          aria-expanded={menuFor?.id === m.id}
          className={beside}
        >
          <ChevronDown className="h-[18px] w-[18px]" />
        </button>

        {reactFor === m.id && (
          <div
            role="group"
            aria-label="Reacciones"
            className={cx("absolute -top-12 z-20 flex rounded-full bg-surface p-1 shadow-pop", mine ? "left-0" : "right-0")}
          >
            {QUICK_REACTIONS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                onClick={() => {
                  reactToMessage(m.id, emoji);
                  setReactFor(null);
                }}
                aria-label={`Reaccionar con ${emoji}`}
                className="flex h-10 w-10 items-center justify-center rounded-full text-[21px] transition hover:scale-110 hover:bg-hover"
              >
                {emoji}
              </button>
            ))}
          </div>
        )}
        {menuFor?.id === m.id && (
          <div
            role="menu"
            aria-label="Más acciones del mensaje"
            className={cx("absolute z-20 w-56 rounded-xl bg-surface p-1 shadow-pop", menuFor.up ? "bottom-9" : "top-9", mine ? "left-0" : "right-0")}
          >
            <button type="button" role="menuitem" onClick={() => (setMenuFor(null), pinMessage(m.id))} className={menuItem}>
              {m.pinned ? <PinOff className="h-4 w-4 text-ink-3" /> : <Pin className="h-4 w-4 text-ink-3" />}
              {m.pinned ? "Soltar" : "Fijar"}
            </button>
            <button type="button" role="menuitem" onClick={() => (setMenuFor(null), copy(m))} className={menuItem}>
              <Copy className="h-4 w-4 text-ink-3" />
              Copiar el texto
            </button>
            {mine && (
              <>
                <button type="button" role="menuitem" onClick={() => (setMenuFor(null), startEdit(m))} className={menuItem}>
                  <Pencil className="h-4 w-4 text-ink-3" />
                  Editar
                </button>
                <button type="button" role="menuitem" onClick={() => (setMenuFor(null), remove(m))} className={cx(menuItem, "!text-danger hover:!bg-danger-soft")}>
                  <Trash2 className="h-4 w-4" />
                  Borrar
                </button>
              </>
            )}
          </div>
        )}
      </div>
    );

    return (
      <div
        key={m.id}
        id={`msg-${m.id}`}
        className={cx("group relative flex items-start gap-1.5 px-2 md:px-5", head ? "mt-3" : "mt-[3px]", mine ? "justify-end" : "justify-start")}
      >
        {!mine && <div className="w-8 shrink-0">{head && <Face message={m} />}</div>}
        {mine && side}
        <div className={cx("flex min-w-0 max-w-[84%] flex-col @2xl:max-w-[min(66%,560px)]", mine ? "items-end" : "items-start")}>
          <div
            onClick={(e) => {
              e.stopPropagation();
              if (m.deleted) return;
              if (isTouch()) setSheetFor(m);
              else setSelected(m.id);
            }}
            className={cx(
              "relative max-w-full rounded-[10px] px-2.5 pb-1.5 pt-1.5 text-ink shadow-sm",
              mine ? "bg-bubble" : "bg-surface",
              head && (mine ? "rounded-tr-none" : "rounded-tl-none"),
              marked && "ring-2 ring-action"
            )}
          >
            {head && <Tail mine={mine} />}
            {head && !mine && <p className={cx("pb-0.5 text-[13px] font-semibold leading-snug", toneOf(m.senderId, NAME_TONES))}>{m.senderName}</p>}
            {m.replyToId && !m.deleted && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  if (original) jump(original.id);
                }}
                className={cx(
                  "mb-1 mt-0.5 block w-full max-w-full rounded-md border-l-4 px-2 py-1 text-left text-[13.5px] leading-snug",
                  mine ? "border-action bg-surface/55" : "border-div bg-hover"
                )}
              >
                <span className={cx("block font-semibold", original ? toneOf(original.senderId, NAME_TONES) : "text-ink-2")}>
                  {original ? (original.senderId === me ? "Tú" : original.senderName.split(" ")[0]) : "Mensaje"}
                </span>
                <span className="line-clamp-1 text-ink-2">{original && !original.deleted ? plainText(original.content) : "Mensaje eliminado"}</span>
              </button>
            )}
            {m.deleted ? (
              <p className="flex items-center gap-1.5 pr-1 text-[14.5px] italic text-ink-3">
                <Ban className="h-3.5 w-3.5 shrink-0" />
                {mine ? "Eliminaste este mensaje" : "Se eliminó este mensaje"}
              </p>
            ) : (
              <>
                <MessageBody
                  content={m.content}
                  mine={mine}
                  after={
                    <span
                      aria-hidden
                      className="inline-block h-3"
                      style={{ width: 40 + (mine ? 18 : 0) + (m.editedAt ? 50 : 0) + (m.pinned ? 16 : 0) }}
                    />
                  }
                />
                <span
                  className={cx(
                    "pointer-events-none absolute bottom-[5px] right-2.5 flex items-center gap-1 text-[11.5px] tabular-nums",
                    mine ? "text-bubble-meta" : "text-ink-3"
                  )}
                >
                  {m.pinned && <Pin className="h-3 w-3" aria-label="Fijado" />}
                  {m.editedAt && <span>editado</span>}
                  {formatClock(m.createdAt)}
                  {mine && <Check className="h-3.5 w-3.5" aria-label="Enviado" />}
                </span>
              </>
            )}
          </div>

          {task && !m.deleted && (
            <div className="mt-[3px] w-[320px] max-w-full">
              <TaskCard task={task} compact />
            </div>
          )}

          {reactions.length > 0 && (
            <div className={cx("relative z-[1] -mt-1 flex flex-wrap gap-1", mine ? "justify-end pr-1.5" : "pl-1.5")}>
              {reactions.map(([emoji, ids]) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => reactToMessage(m.id, emoji)}
                  title={ids.map((id) => getMember(id)?.name ?? "Alguien").join(", ")}
                  aria-label={`${emoji} ${ids.length}`}
                  aria-pressed={ids.includes(me)}
                  className={cx(
                    "flex h-6 items-center gap-1 rounded-full bg-surface px-1.5 text-[12.5px] font-semibold tabular-nums shadow-sm",
                    ids.includes(me) ? "text-ink ring-1 ring-action" : "text-ink-2"
                  )}
                >
                  <span>{emoji}</span>
                  {ids.length > 1 && ids.length}
                </button>
              ))}
            </div>
          )}
        </div>
        {!mine && side}
      </div>
    );
  };

  /** Aviso automático: una tarea nueva se ve como tarjeta; lo demás, como una nota centrada. */
  const event = (m: ChatMessage) => {
    const notice = noticeOf(m.content);
    const who = m.senderId === me ? "Tú" : m.senderName.split(" ")[0];
    const task = notice.type === "text" ? undefined : tasks.find((t) => t.id === notice.taskId);
    if (notice.type === "task_created" && task) {
      return (
        <div key={m.id} className="mx-auto mt-3 w-full max-w-[460px] px-3">
          <TaskCard task={task} caption={m.senderId === me ? "Creaste una tarea" : `${who} creó una tarea`} time={formatClock(m.createdAt)} />
        </div>
      );
    }
    const text =
      notice.type === "task_done"
        ? `${m.senderName.split(" ")[0]} completó «${notice.label}»`
        : notice.type === "task_created"
        ? `${m.senderName.split(" ")[0]} creó la tarea «${notice.label}»`
        : `${m.senderName.split(" ")[0]} ${plainText(m.content)}`;
    return (
      <div key={m.id} className="mt-3 flex justify-center px-6">
        <p className="flex max-w-full items-center gap-1.5 rounded-lg bg-surface/90 px-3 py-1 text-center text-[12.5px] leading-snug text-ink-2 shadow-sm">
          {notice.type === "task_done" && <Check className="h-3.5 w-3.5 shrink-0 text-ok" />}
          <span>{text}</span>
          <span className="shrink-0 tabular-nums text-ink-3">{formatClock(m.createdAt)}</span>
        </p>
      </div>
    );
  };

  // Accesos directos: el cliente, llamarle, el proyecto y lo fijado, a un toque y sin salir del chat.
  const client = clients.find((c) => c.id === project?.clientId);
  const pending = tasks.filter((t) => t.projectId === projectId && t.status !== "hecho").length;
  const look = (kind: "client" | "project", id: string) => (peek ? peek.open({ kind, id }) : openDetail(kind === "client" ? "clientes" : "proyectos", id));
  const narrow = shortcutsOnlyNarrow && "xl:hidden";
  const members = team
    .map((id) => (id === me ? "tú" : getMember(id)?.name.split(" ")[0]))
    .filter(Boolean)
    .join(", ");

  return (
    <div className="flex h-full min-h-0 min-w-0 flex-1 flex-col bg-canvas">
      {/* Cabecera y accesos directos: una sola pieza que flota sobre la conversación */}
      <div className="relative z-[2] shrink-0 bg-surface shadow-sm">
      <header className="flex h-[60px] shrink-0 items-center gap-1 px-2 md:px-4">
        {onBack && (
          <button type="button" onClick={onBack} aria-label="Volver a los chats" title="Volver a los chats" className={cx(iconBtn, "md:hidden")}>
            <ChevronLeft className="h-5 w-5" />
          </button>
        )}
        {searching ? (
          <label className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-full bg-hover px-3.5 text-ink-3">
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
          <button type="button" onClick={onTitle} disabled={!onTitle} className="flex min-w-0 flex-1 items-center gap-3 px-1.5 text-left">
            <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-div-soft text-[13.5px] font-bold text-div-ink">
              {initialsOf(project?.name ?? title)}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[16px] font-semibold leading-tight text-ink">{title}</span>
              <span className="block truncate text-[13px] text-ink-3">{subtitle ?? members}</span>
            </span>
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

      {project && !q && (
        <div
          role="group"
          aria-label="Accesos directos"
          className={cx(
            "flex shrink-0 items-center gap-2 overflow-x-auto px-3 pb-2.5 pt-0.5 [scrollbar-width:none] md:px-4",
            narrow && !pinned.length && "xl:hidden"
          )}
        >
          {client && (
            <button type="button" onClick={() => look("client", client.id)} title="Ver el cliente sin salir del chat" className={cx(shortcut, narrow)}>
              <Building2 className="h-3.5 w-3.5 shrink-0 text-ink-3" />
              <span className="truncate">{client.companyName}</span>
            </button>
          )}
          {client?.phone && (
            <a
              href={`tel:${client.phone.replace(/\s+/g, "")}`}
              title={`Llamar al ${client.phone}`}
              className={cx(
                "flex h-8 shrink-0 items-center gap-1.5 rounded-full bg-action px-3 text-[13.5px] font-semibold text-action-ink transition hover:bg-action-hover",
                narrow
              )}
            >
              <Phone className="h-3.5 w-3.5 shrink-0" />
              Llamar{client.contactName ? ` a ${client.contactName.replace(/^(Dra?\.|Sra?\.|D\.|Dña\.)\s*/i, "").split(" ")[0]}` : ""}
            </a>
          )}
          <button type="button" onClick={() => look("project", project.id)} title="Ver el proyecto y sus tareas sin salir del chat" className={cx(shortcut, narrow)}>
            <ProjectStatusIcon status={project.status} />
            <span className="truncate">
              {PROJECT_STATUS_META[project.status].label}
              {pending > 0 && `, ${pending} ${pending === 1 ? "tarea pendiente" : "tareas pendientes"}`}
            </span>
          </button>
          {pinned.length > 0 && (
            <button
              type="button"
              onClick={() => {
                // cada pulsación salta al fijado anterior al señalado
                const at = pinned.findIndex((m) => m.id === selected);
                jump(pinned[(at <= 0 ? pinned.length : at) - 1].id);
              }}
              title="Ir al mensaje fijado"
              className={shortcut}
            >
              <Pin className="h-3.5 w-3.5 shrink-0 text-ink-3" />
              <span className="shrink-0 font-semibold text-ink">{pinned.length === 1 ? "Fijado" : `${pinned.length} fijados`}</span>
              <span className="truncate text-ink-3">{plainText(pinned[pinned.length - 1].content)}</span>
            </button>
          )}
        </div>
      )}

      </div>

      <div className="chat-wall flex min-h-0 flex-1 flex-col">
        <div
          ref={scroller}
          onScroll={() => {
            onScroll();
            if (reactFor || menuFor) {
              setReactFor(null);
              setMenuFor(null);
            }
          }}
          onClick={() => setSelected(null)}
          className="min-h-0 flex-1 overflow-y-auto pb-4 pt-3"
        >
          <div className="@container mx-auto w-full max-w-[900px]">
            {q ? (
              found.length === 0 ? (
                <p className="px-4 py-16 text-center text-[15px] text-ink-3">Nada en este chat con «{query.trim()}».</p>
              ) : (
                <div className="px-2 md:px-5">
                  <p className="px-2 pb-2 pt-2 text-[13.5px] font-semibold text-ink-3">{found.length === 1 ? "1 mensaje" : `${found.length} mensajes`}</p>
                  {found.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => jump(m.id)}
                      className="mb-1.5 flex w-full gap-3 rounded-[10px] bg-surface px-3 py-2.5 text-left shadow-sm transition hover:shadow"
                    >
                      <Face message={m} />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-baseline gap-2">
                          <span className={cx("truncate text-[14.5px] font-semibold", toneOf(m.senderId, NAME_TONES))}>{m.senderName}</span>
                          <span className="shrink-0 text-[12.5px] text-ink-3">{formatMessageTime(m.createdAt)}</span>
                        </span>
                        <span className="line-clamp-2 text-[14.5px] text-ink-2">{plainText(m.content)}</span>
                      </span>
                    </button>
                  ))}
                </div>
              )
            ) : list.length === 0 ? (
              <div className="mx-auto mt-10 max-w-[380px] rounded-2xl bg-surface/90 px-5 py-5 text-center text-[14.5px] leading-relaxed text-ink-2 shadow-sm">
                <p className="font-semibold text-ink">Aquí habla el equipo de este proyecto.</p>
                <p className="mt-1.5">Escribe el primer mensaje. Con @ nombras a alguien, con # enlazas una tarea o al cliente, y con / das una orden.</p>
              </div>
            ) : (
              rows.map((row, i) =>
                row.type === "day" ? (
                  <div key={`d${row.day}`} className="flex justify-center pt-4 first:pt-1">
                    <span className="rounded-lg bg-surface/95 px-3 py-1 text-[12.5px] font-medium text-ink-2 shadow-sm first-letter:uppercase">
                      {formatDayLabel(row.day)}
                    </span>
                  </div>
                ) : row.type === "new" ? (
                  <div key={`n${i}`} data-new className="mt-3 flex justify-center bg-surface/60 py-1.5">
                    <span className="rounded-full bg-surface px-3.5 py-1 text-[12.5px] font-semibold text-ink-2 shadow-sm">Mensajes no leídos</span>
                  </div>
                ) : row.message.kind === "system" ? (
                  event(row.message)
                ) : (
                  bubble(row.message, row.head)
                )
              )
            )}
          </div>
        </div>
        {!atBottom && !q && (
          <button
            type="button"
            onClick={toBottom}
            aria-label={fresh ? `Bajar: ${fresh} mensajes nuevos` : "Bajar al último mensaje"}
            title="Bajar al último mensaje"
            className="absolute bottom-3 right-3 flex h-10 w-10 items-center justify-center rounded-full bg-surface text-ink-2 shadow-lg md:right-5"
          >
            <ChevronDown className="h-5 w-5" />
            {fresh > 0 && (
              <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-action px-1.5 text-[12px] font-bold tabular-nums text-action-ink">
                {fresh}
              </span>
            )}
          </button>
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
      <ActionSheet
        message={sheetFor}
        actions={sheetActions}
        onReact={(emoji) => sheetFor && reactToMessage(sheetFor.id, emoji)}
        onClose={() => setSheetFor(null)}
      />
    </div>
  );
}
