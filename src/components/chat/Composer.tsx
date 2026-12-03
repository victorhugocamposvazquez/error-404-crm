"use client";

// Barra de escribir del chat. «@» nombra a una persona, «#» enlaza un cliente, un
// proyecto, una tarea o una oportunidad, y «/» al principio da una orden.
// Intro envía; Mayús+Intro salta de línea; ↑ con la barra vacía edita el último mensaje.

import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { AtSign, Building2, Check, CornerUpLeft, Hash, Pencil, Plus, SendHorizontal, Slash, X } from "lucide-react";
import { useCrm } from "@/context/CrmContext";
import { COMMANDS, Picked, fold, mentionToken, pickedFrom, plainText, refToken, teamOf } from "@/lib/chat";
import { OPEN_LEAD_STAGES, LeadStageIcon, ProjectStatusIcon, TaskStatusIcon } from "@/components/ui/status";
import { MemberAvatar } from "@/components/ui/CalmPrimitives";
import { cx } from "@/components/ui/kit";
import { ChatMessage } from "@/types/crm";

interface Suggestion {
  key: string;
  label: string;
  note: string;
  icon: React.ReactNode;
  /** texto que queda en la barra */
  shown: string;
  token?: string;
}

type Trigger = "@" | "#" | "/";
interface Open {
  trigger: Trigger;
  /** posición del símbolo en el texto */
  start: number;
  query: string;
}

/** Qué desplegable toca según lo escrito hasta el cursor. */
function detect(text: string, caret: number): Open | null {
  const before = text.slice(0, caret);
  if (/^\/[a-záéíóúñ]*$/i.test(before)) return { trigger: "/", start: 0, query: before.slice(1) };
  const m = /(^|\s)([@#])([^\s@#][^@#\n]{0,30}|)$/.exec(before);
  if (!m) return null;
  return { trigger: m[2] as Trigger, start: before.length - m[3].length - 1, query: m[3] };
}

const SHORTCUTS: { symbol: Trigger; label: string; title: string; icon: typeof AtSign }[] = [
  { symbol: "@", label: "Nombrar", title: "Nombrar a una persona (@)", icon: AtSign },
  { symbol: "#", label: "Enlazar", title: "Enlazar cliente, proyecto, tarea u oportunidad (#)", icon: Hash },
  { symbol: "/", label: "Órdenes", title: "Dar una orden (/)", icon: Slash },
];

export function Composer({
  projectId,
  onSubmit,
  replyTo,
  onCancelReply,
  editing,
  onCancelEdit,
  onEditLast,
}: {
  projectId: string;
  /** texto tal cual se escribió y lo elegido en los desplegables; false deja el texto en la barra */
  onSubmit: (text: string, picked: Picked[]) => boolean | void;
  replyTo: ChatMessage | null;
  onCancelReply: () => void;
  editing: ChatMessage | null;
  onCancelEdit: () => void;
  onEditLast: () => void;
}) {
  const { team, tasks, projects, clients, leads, getMember } = useCrm();
  const [text, setText] = useState("");
  const [picked, setPicked] = useState<Picked[]>([]);
  const [open, setOpen] = useState<Open | null>(null);
  const [index, setIndex] = useState(0);
  /** en móvil, los tres atajos se despliegan con «+» */
  const [more, setMore] = useState(false);
  const ref = useRef<HTMLTextAreaElement>(null);

  // Al editar, la barra se llena con el mensaje tal como se lee.
  useEffect(() => {
    if (!editing) return;
    setText(plainText(editing.content));
    setPicked(pickedFrom(editing.content));
    ref.current?.focus();
  }, [editing]);
  useEffect(() => {
    if (replyTo) ref.current?.focus();
  }, [replyTo]);

  /** dónde dejar el cursor tras insertar algo; se aplica al pintar, antes de la siguiente tecla */
  const caretTo = useRef<number | null>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 168)}px`;
    if (caretTo.current !== null) {
      el.setSelectionRange(caretTo.current, caretTo.current);
      caretTo.current = null;
    }
  }, [text]);

  const project = projects.find((p) => p.id === projectId);
  const suggestions = useMemo<Suggestion[]>(() => {
    if (!open) return [];
    const q = fold(open.query.trim());
    const hit = (s: string) => !q || fold(s).includes(q);
    if (open.trigger === "/") {
      return COMMANDS.filter((c) => c.name.startsWith(q)).map((c) => ({
        key: c.name,
        label: `/${c.name}`,
        note: c.help,
        icon: <Slash className="h-3.5 w-3.5 text-ink-3" />,
        shown: `/${c.name} `,
      }));
    }
    if (open.trigger === "@") {
      const inTeam = new Set(project ? teamOf(project, tasks) : []);
      return [...team]
        .sort((a, b) => Number(inTeam.has(b.id)) - Number(inTeam.has(a.id)))
        .filter((m) => hit(m.name))
        .slice(0, 7)
        .map((m) => ({
          key: m.id,
          label: m.name,
          note: inTeam.has(m.id) ? "En este proyecto" : m.roleLabel,
          icon: <MemberAvatar member={m} size="sm" />,
          shown: `@${m.name}`,
          token: mentionToken(m.id, m.name),
        }));
    }
    const client = clients.find((c) => c.id === project?.clientId);
    const mine = tasks.filter((t) => t.projectId === projectId).sort((a, b) => Number(a.status === "hecho") - Number(b.status === "hecho"));
    const list: Suggestion[] = [
      ...mine.map((t) => ({
        key: `t${t.id}`,
        label: t.title,
        note: `Tarea · ${getMember(t.assigneeId)?.name.split(" ")[0] ?? "sin asignar"}`,
        icon: <TaskStatusIcon status={t.status} />,
        shown: `#${t.title}`,
        token: refToken("task", t.id, t.title),
      })),
      ...(project
        ? [{ key: `p${project.id}`, label: project.name, note: "Este proyecto", icon: <ProjectStatusIcon status={project.status} />, shown: `#${project.name}`, token: refToken("project", project.id, project.name) }]
        : []),
      ...(client
        ? [{ key: `c${client.id}`, label: client.companyName, note: "Cliente de este proyecto", icon: <Building2 className="h-3.5 w-3.5 text-ink-3" />, shown: `#${client.companyName}`, token: refToken("client", client.id, client.companyName) }]
        : []),
      ...projects
        .filter((p) => p.id !== projectId)
        .map((p) => ({ key: `p${p.id}`, label: p.name, note: "Proyecto", icon: <ProjectStatusIcon status={p.status} />, shown: `#${p.name}`, token: refToken("project", p.id, p.name) })),
      ...clients
        .filter((c) => c.id !== client?.id)
        .map((c) => ({ key: `c${c.id}`, label: c.companyName, note: "Cliente", icon: <Building2 className="h-3.5 w-3.5 text-ink-3" />, shown: `#${c.companyName}`, token: refToken("client", c.id, c.companyName) })),
      ...leads
        .filter((l) => OPEN_LEAD_STAGES.includes(l.stage))
        .map((l) => ({ key: `l${l.id}`, label: l.companyName, note: "Oportunidad", icon: <LeadStageIcon stage={l.stage} />, shown: `#${l.companyName}`, token: refToken("lead", l.id, l.companyName) })),
    ];
    return list.filter((s) => hit(s.label)).slice(0, 8);
  }, [open, team, tasks, projects, clients, leads, project, projectId, getMember]);

  const sync = (value: string, caret: number) => {
    setText(value);
    setOpen(detect(value, caret));
    setIndex(0);
  };

  const pick = (s: Suggestion) => {
    const el = ref.current;
    if (!open || !el) return;
    const caret = el.selectionStart ?? text.length;
    const insert = s.token ? `${s.shown} ` : s.shown;
    const value = text.slice(0, open.start) + insert + text.slice(caret);
    const token = s.token;
    if (token) setPicked((prev) => [...prev.filter((p) => p.shown !== s.shown), { shown: s.shown, token }]);
    caretTo.current = open.start + insert.length;
    setText(value);
    setOpen(null);
    el.focus();
  };

  const insertSymbol = (symbol: Trigger) => {
    const el = ref.current;
    if (!el) return;
    setMore(false);
    const caret = el.selectionStart ?? text.length;
    const needsSpace = symbol !== "/" && caret > 0 && !/\s$/.test(text.slice(0, caret));
    const value = symbol === "/" ? "/" : text.slice(0, caret) + (needsSpace ? " " : "") + symbol + text.slice(caret);
    const at = symbol === "/" ? 1 : caret + (needsSpace ? 2 : 1);
    caretTo.current = at;
    sync(value, at);
    el.focus();
  };

  const clear = () => {
    setText("");
    setPicked([]);
    setOpen(null);
  };
  const submit = () => {
    if (!text.trim()) return;
    if (onSubmit(text, picked) !== false) clear();
    ref.current?.focus();
  };
  const cancel = () => {
    if (editing) {
      onCancelEdit();
      clear();
    } else if (replyTo) onCancelReply();
  };

  const round = "flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-ink-2 transition hover:bg-hover hover:text-ink";

  return (
    <div className="relative shrink-0 border-t border-line bg-hover px-2 pb-2 pt-2 md:px-4 md:pb-2">
      <div className="relative mx-auto w-full max-w-[900px]">
        {open && suggestions.length > 0 && (
          <div
            role="listbox"
            aria-label={open.trigger === "@" ? "Personas" : open.trigger === "#" ? "Fichas" : "Órdenes"}
            className="absolute bottom-full left-0 right-0 z-30 mb-2 max-h-[320px] overflow-y-auto rounded-2xl border border-line bg-surface p-1.5 shadow-xl md:right-auto md:w-[440px]"
          >
            {suggestions.map((s, i) => (
              <button
                key={s.key}
                type="button"
                role="option"
                aria-selected={i === index}
                onMouseEnter={() => setIndex(i)}
                onMouseDown={(e) => {
                  e.preventDefault();
                  pick(s);
                }}
                className={cx("flex min-h-11 w-full items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-left", i === index ? "bg-hover" : "")}
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center">{s.icon}</span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-[14.5px] font-semibold text-ink">{s.label}</span>
                  <span className="truncate text-[13px] text-ink-3">{s.note}</span>
                </span>
              </button>
            ))}
          </div>
        )}

        {(replyTo || editing) && (
          <div className="mb-2 flex items-center gap-2.5 rounded-xl border-l-4 border-action bg-surface py-1.5 pl-3 pr-1.5 shadow-sm">
            {editing ? <Pencil className="h-4 w-4 shrink-0 text-action" /> : <CornerUpLeft className="h-4 w-4 shrink-0 text-action" />}
            <span className="min-w-0 flex-1 text-[13.5px] leading-snug">
              <span className="block font-semibold text-action">
                {editing ? "Editando tu mensaje" : `Respondiendo a ${replyTo?.senderName.split(" ")[0]}`}
              </span>
              <span className="block truncate text-ink-2">{plainText((editing ?? replyTo)?.content ?? "")}</span>
            </span>
            <button type="button" onClick={cancel} aria-label="Cancelar" title="Cancelar (Esc)" className={cx(round, "!h-9 !w-9")}>
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {more && (
          <div className="mb-2 flex gap-2 sm:hidden">
            {SHORTCUTS.map((s) => (
              <button
                key={s.symbol}
                type="button"
                onClick={() => insertSymbol(s.symbol)}
                className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full bg-surface text-[14px] font-semibold text-ink-2 shadow-sm"
              >
                <s.icon className="h-4 w-4" />
                {s.label}
              </button>
            ))}
          </div>
        )}

        <div className="flex items-end gap-2">
          <div className="flex min-h-12 min-w-0 flex-1 items-end rounded-[24px] bg-surface px-1 shadow-sm ring-1 ring-transparent transition focus-within:ring-line-strong">
            <button
              type="button"
              onClick={() => setMore((m) => !m)}
              aria-label="Nombrar, enlazar u órdenes"
              aria-expanded={more}
              className={cx(round, "mb-[3px] sm:hidden")}
            >
              <Plus className={cx("h-5 w-5 transition-transform", more && "rotate-45")} />
            </button>
            {SHORTCUTS.map((s) => (
              <button
                key={s.symbol}
                type="button"
                onClick={() => insertSymbol(s.symbol)}
                title={s.title}
                aria-label={s.label}
                className={cx(round, "mb-[3px] hidden sm:flex")}
              >
                <s.icon className="h-[18px] w-[18px]" />
              </button>
            ))}
            <textarea
              ref={ref}
              rows={1}
              value={text}
              aria-label="Mensaje"
              placeholder="Mensaje"
              onChange={(e) => sync(e.target.value, e.target.selectionStart ?? e.target.value.length)}
              onClick={(e) => setOpen(detect(text, e.currentTarget.selectionStart ?? text.length))}
              onBlur={() => setOpen(null)}
              onKeyDown={(e) => {
                if (open && suggestions.length) {
                  if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                    e.preventDefault();
                    setIndex((i) => (i + (e.key === "ArrowDown" ? 1 : suggestions.length - 1)) % suggestions.length);
                    return;
                  }
                  if (e.key === "Enter" || e.key === "Tab") {
                    e.preventDefault();
                    pick(suggestions[index]);
                    return;
                  }
                  if (e.key === "Escape") {
                    e.preventDefault();
                    e.stopPropagation();
                    setOpen(null);
                    return;
                  }
                }
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  submit();
                } else if (e.key === "ArrowUp" && !text) {
                  e.preventDefault();
                  onEditLast();
                } else if (e.key === "Escape" && (replyTo || editing)) {
                  e.preventDefault();
                  e.stopPropagation();
                  cancel();
                }
              }}
              className="block max-h-[168px] min-w-0 flex-1 resize-none self-center bg-transparent px-2 py-3 text-[15.5px] leading-[1.4] text-ink placeholder:text-ink-4 focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={submit}
            disabled={!text.trim()}
            aria-label={editing ? "Guardar" : "Enviar"}
            title={editing ? "Guardar (Intro)" : "Enviar (Intro). Mayús + Intro salta de línea."}
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-action text-action-ink shadow-sm transition hover:bg-action-hover disabled:bg-surface disabled:text-ink-4"
          >
            {editing ? <Check className="h-5 w-5" /> : <SendHorizontal className="h-5 w-5" />}
          </button>
        </div>

        <p className="hidden items-center gap-4 overflow-hidden whitespace-nowrap px-3 pt-1.5 text-[12.5px] text-ink-3 md:flex">
          {SHORTCUTS.map((s) => (
            <span key={s.symbol}>
              <b className="font-semibold text-ink-2">{s.symbol}</b> {s.label.toLowerCase()}
            </span>
          ))}
          <span className="ml-auto hidden 2xl:inline">Intro envía, Mayús + Intro salta de línea</span>
        </p>
      </div>
    </div>
  );
}
