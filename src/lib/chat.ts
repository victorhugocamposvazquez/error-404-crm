// Reglas del chat de equipo, sin interfaz: cómo se nombra a personas y fichas,
// las órdenes que empiezan por «/», qué cuenta como sin leer y cómo se agrupan
// los mensajes al pintarlos.

import { ChatMessage, Project, Task } from "../types/crm";

export type RefKind = "client" | "project" | "task" | "lead";

const KIND_BY_LETTER: Record<string, RefKind> = { c: "client", p: "project", t: "task", l: "lead" };
const LETTER_BY_KIND: Record<RefKind, string> = { client: "c", project: "p", task: "t", lead: "l" };

export type Part =
  | { type: "text"; text: string }
  | { type: "mention"; id: string; label: string }
  | { type: "ref"; kind: RefKind; id: string; label: string };

const TOKEN = /([@#])\[([^\]\n]+)\]\(([mcptl]):([^)\s]+)\)/g;

export const mentionToken = (memberId: string, label: string) => `@[${label}](m:${memberId})`;
export const refToken = (kind: RefKind, id: string, label: string) => `#[${label}](${LETTER_BY_KIND[kind]}:${id})`;

/** Parte un mensaje en texto, personas nombradas y fichas enlazadas. */
export function parseContent(content: string): Part[] {
  const parts: Part[] = [];
  let last = 0;
  const push = (text: string) => {
    if (!text) return;
    const prev = parts[parts.length - 1];
    if (prev?.type === "text") prev.text += text;
    else parts.push({ type: "text", text });
  };
  for (const m of content.matchAll(TOKEN)) {
    const [whole, sign, label, letter, id] = m;
    const at = m.index ?? 0;
    const isMention = sign === "@" && letter === "m";
    const kind = sign === "#" ? KIND_BY_LETTER[letter] : undefined;
    if (!isMention && !kind) continue;
    push(content.slice(last, at));
    parts.push(isMention ? { type: "mention", id, label } : { type: "ref", kind: kind as RefKind, id, label });
    last = at + whole.length;
  }
  push(content.slice(last));
  return parts;
}

/** Personas nombradas en un mensaje, sin repetir. */
export function mentionsOf(content: string): string[] {
  const ids = parseContent(content).flatMap((p) => (p.type === "mention" ? [p.id] : []));
  return [...new Set(ids)];
}

/** El mensaje como se lee, sin la sintaxis interna (para vistas previas y para editar). */
export function plainText(content: string): string {
  return parseContent(content)
    .map((p) => (p.type === "text" ? p.text : `${p.type === "mention" ? "@" : "#"}${p.label}`))
    .join("");
}

export interface Picked {
  /** lo que se ve en la caja de texto, p. ej. «@Clara Méndez» */
  shown: string;
  token: string;
}

/** Sustituye en el texto escrito lo que se eligió en los desplegables por su ficha. */
export function buildTokens(text: string, picked: Picked[]): string {
  const byLength = [...picked].sort((a, b) => b.shown.length - a.shown.length);
  let out = "";
  let i = 0;
  while (i < text.length) {
    const hit = byLength.find((p) => text.startsWith(p.shown, i));
    if (hit) {
      out += hit.token;
      i += hit.shown.length;
    } else {
      out += text[i];
      i += 1;
    }
  }
  return out;
}

/** Lo elegido que hay dentro de un mensaje ya guardado, para poder editarlo. */
export function pickedFrom(content: string): Picked[] {
  return parseContent(content).flatMap((p) =>
    p.type === "mention"
      ? [{ shown: `@${p.label}`, token: mentionToken(p.id, p.label) }]
      : p.type === "ref"
      ? [{ shown: `#${p.label}`, token: refToken(p.kind, p.id, p.label) }]
      : []
  );
}

export const COMMANDS = [
  { name: "tarea", hint: "Título de la tarea", help: "Crea una tarea en el proyecto. Nombra a alguien con @ para asignársela." },
  { name: "recordar", hint: "Qué recordar", help: "Te crea una tarea a ti para mañana." },
  { name: "estado", hint: "planificación, en curso, en revisión, entregado o pausado", help: "Cambia el estado del proyecto." },
  { name: "fijar", hint: "", help: "Fija el último mensaje del chat." },
] as const;
export type CommandName = (typeof COMMANDS)[number]["name"];

/** «/tarea Llamar a Javier» → { name: "tarea", text: "Llamar a Javier" }. null si no es una orden. */
export function parseCommand(text: string): { name: CommandName; text: string } | null {
  const m = /^\/([a-záéíóúñ]+)(?:\s+([\s\S]*))?$/i.exec(text.trim());
  if (!m) return null;
  const name = m[1].toLowerCase() as CommandName;
  if (!COMMANDS.some((c) => c.name === name)) return null;
  const rest = (m[2] ?? "").trim();
  if (name !== "fijar" && !rest) return null;
  return { name, text: rest };
}

/** Para comparar sin tildes ni mayúsculas. */
export const fold = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export const threadKey = (entityType: string, entityId: string) => `${entityType}:${entityId}`;

/** Mensajes de otros que no se han leído, y si en alguno me nombran. */
export function unreadOf(
  messages: ChatMessage[],
  me: string,
  lastReadAt: string | undefined
): { count: number; mentioned: boolean } {
  const fresh = messages.filter(
    (m) => m.kind !== "system" && !m.deleted && m.senderId !== me && (!lastReadAt || m.createdAt > lastReadAt)
  );
  return { count: fresh.length, mentioned: fresh.some((m) => mentionsOf(m.content).includes(me)) };
}

/** Pone o quita la reacción de una persona; una reacción sin nadie desaparece. */
export function toggleReaction(
  reactions: Record<string, string[]> | undefined,
  emoji: string,
  memberId: string
): Record<string, string[]> {
  const next: Record<string, string[]> = { ...(reactions ?? {}) };
  const who = next[emoji] ?? [];
  const after = who.includes(memberId) ? who.filter((id) => id !== memberId) : [...who, memberId];
  if (after.length) next[emoji] = after;
  else delete next[emoji];
  return next;
}

export type DisplayRow =
  | { type: "day"; day: string }
  | { type: "new" }
  /** head: lleva nombre y avatar; si no, va pegado al anterior de la misma persona */
  | { type: "message"; message: ChatMessage; head: boolean };

const dayOf = (iso: string) => {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const GROUP_GAP_MS = 5 * 60_000;

/** Filas a pintar: separadores de día, la marca de «nuevos» y los mensajes agrupados por persona. */
export function groupForDisplay(messages: ChatMessage[], lastReadAt: string | undefined, me: string): DisplayRow[] {
  const rows: DisplayRow[] = [];
  let prev: ChatMessage | undefined;
  let newShown = false;
  for (const m of messages) {
    const day = dayOf(m.createdAt);
    const newDay = !prev || dayOf(prev.createdAt) !== day;
    if (newDay) rows.push({ type: "day", day });
    const isNew = !!lastReadAt && m.createdAt > lastReadAt && m.senderId !== me && m.kind !== "system";
    if (isNew && !newShown) {
      rows.push({ type: "new" });
      newShown = true;
    }
    const head =
      newDay ||
      !prev ||
      prev.kind === "system" ||
      m.kind === "system" ||
      prev.senderId !== m.senderId ||
      !!m.replyToId ||
      (isNew && rows[rows.length - 1]?.type === "new") ||
      new Date(m.createdAt).getTime() - new Date(prev.createdAt).getTime() > GROUP_GAP_MS;
    rows.push({ type: "message", message: m, head });
    prev = m;
  }
  return rows;
}

/** Quién forma el equipo de un proyecto: quien lo lleva, los asignados y quien tiene tareas en él. */
export function teamOf(project: Project, tasks: Task[]): string[] {
  const ids = [
    project.ownerId,
    ...(project.memberIds ?? []),
    ...tasks.filter((t) => t.projectId === project.id).map((t) => t.assigneeId),
  ].filter(Boolean);
  return [...new Set(ids)];
}

export const QUICK_REACTIONS = ["👍", "✅", "👀", "❤️", "😂"];

export type Notice =
  | { type: "task_created" | "task_done"; taskId: string; label: string }
  | { type: "text" };

/** Qué cuenta un aviso automático: si habla de una tarea, se pinta como tarjeta de tarea. */
export function noticeOf(content: string): Notice {
  const type = content.startsWith("creó la tarea ") ? "task_created" : content.startsWith("completó la tarea ") ? "task_done" : null;
  const ref = type && parseContent(content).find((p) => p.type === "ref" && p.kind === "task");
  return type && ref && ref.type === "ref" ? { type, taskId: ref.id, label: ref.label } : { type: "text" };
}

/** Dos letras para la cara de un proyecto: «CRM Pacientes…» → «CP». */
export function initialsOf(name: string): string {
  const words = name.split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 1 || /\p{N}/u.test(w));
  if (!words.length) return "?";
  return (words.length > 1 ? words[0][0] + words[1][0] : words[0].slice(0, 2)).toUpperCase();
}

/** Elige, siempre igual para el mismo id, uno de los tonos dados (el color del nombre en el chat). */
export function toneOf<T>(id: string, tones: T[]): T {
  let hash = 0;
  for (const ch of id) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return tones[hash % tones.length];
}
