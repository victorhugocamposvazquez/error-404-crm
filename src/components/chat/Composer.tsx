"use client";

// Caja de escribir del chat. «@» nombra a una persona, «#» enlaza un cliente, un
// proyecto, una tarea o una oportunidad, y «/» al principio da una orden.
// Intro envía; Mayús+Intro salta de línea; ↑ con la caja vacía edita el último mensaje.

import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { AtSign, Building2, Hash, Slash, X } from "lucide-react";
import { useCrm } from "@/context/CrmContext";
import { COMMANDS, Picked, fold, mentionToken, pickedFrom, plainText, refToken, teamOf } from "@/lib/chat";
import { OPEN_LEAD_STAGES, LeadStageIcon, ProjectStatusIcon, TaskStatusIcon } from "@/components/ui/status";
import { MemberAvatar } from "@/components/ui/CalmPrimitives";
import { Btn, cx } from "@/components/ui/kit";
import { ChatMessage } from "@/types/crm";

interface Suggestion {
  key: string;
  label: string;
  note: string;
  icon: React.ReactNode;
  /** texto que queda en la caja */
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
  /** texto tal cual se escribió y lo elegido en los desplegables; false deja el texto en la caja */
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
  const ref = useRef<HTMLTextAreaElement>(null);

  // Al editar, la caja se llena con el mensaje tal como se lee.
  useEffect(() => {
    if (!editing) return;
    setText(plainText(editing.content));
    setPicked(pickedFrom(editing.content));
    ref.current?.focus();
  }, [editing]);
  useEffect(() => {
    if (replyTo) ref.current?.focus();
  }, [replyTo]);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 168)}px`;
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
    setText(value);
    setOpen(null);
    const at = open.start + insert.length;
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(at, at);
    });
  };

  const insertSymbol = (symbol: Trigger) => {
    const el = ref.current;
    if (!el) return;
    const caret = el.selectionStart ?? text.length;
    const needsSpace = symbol !== "/" && caret > 0 && !/\s$/.test(text.slice(0, caret));
    const value = symbol === "/" ? "/" : text.slice(0, caret) + (needsSpace ? " " : "") + symbol + text.slice(caret);
    const at = symbol === "/" ? 1 : caret + (needsSpace ? 2 : 1);
    sync(value, at);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(at, at);
    });
  };

  const clear = () => {
    setText("");
    setPicked([]);
    setOpen(null);
  };
  const submit = () => {
    if (!text.trim()) return;
    if (onSubmit(text, picked) !== false) clear();
  };
  const cancel = () => {
    if (editing) {
      onCancelEdit();
      clear();
    } else if (replyTo) onCancelReply();
  };

  const tool =
    "flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-[13.5px] font-medium text-ink-2 transition hover:bg-hover hover:text-ink";

  return (
    <div className="relative border-t border-line bg-surface px-3 pb-3 pt-2.5 md:px-5 md:pb-4">
      {open && suggestions.length > 0 && (
        <div
          role="listbox"
          aria-label={open.trigger === "@" ? "Personas" : open.trigger === "#" ? "Fichas" : "Órdenes"}
          className="absolute bottom-full left-3 right-3 z-30 mb-1 max-h-[320px] overflow-y-auto rounded-xl border border-line bg-surface p-1.5 shadow-xl md:left-5 md:right-auto md:w-[440px]"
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
              className={cx(
                "flex min-h-11 w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left",
                i === index ? "bg-hover" : ""
              )}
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
        <div className="mb-2 flex items-center gap-2 rounded-lg bg-hover py-1.5 pl-3 pr-1.5 text-[13.5px]">
          <span className="min-w-0 flex-1 truncate text-ink-2">
            <span className="font-semibold text-ink">
              {editing ? "Editando tu mensaje" : `Respondiendo a ${replyTo?.senderName.split(" ")[0]}`}
            </span>
            {!editing && replyTo && <> · {plainText(replyTo.content)}</>}
          </span>
          <button
            type="button"
            onClick={cancel}
            aria-label="Cancelar"
            title="Cancelar (Esc)"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-ink-2 hover:bg-surface"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <div className="rounded-xl border border-line-strong bg-surface focus-within:border-ink-3">
        <textarea
          ref={ref}
          rows={1}
          value={text}
          aria-label="Mensaje"
          placeholder="Escribe al equipo"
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
          className="block max-h-[168px] w-full resize-none bg-transparent px-3.5 pb-1 pt-3 text-[15px] leading-[1.5] text-ink placeholder:text-ink-4 focus:outline-none"
        />
        <div className="flex items-center gap-0.5 px-1.5 pb-1.5">
          <button type="button" onClick={() => insertSymbol("@")} title="Nombrar a una persona (@)" className={tool}>
            <AtSign className="h-4 w-4" />
            <span className="hidden sm:inline">Nombrar</span>
          </button>
          <button type="button" onClick={() => insertSymbol("#")} title="Enlazar cliente, proyecto, tarea u oportunidad (#)" className={tool}>
            <Hash className="h-4 w-4" />
            <span className="hidden sm:inline">Enlazar</span>
          </button>
          <button type="button" onClick={() => insertSymbol("/")} title="Dar una orden (/)" className={tool}>
            <Slash className="h-4 w-4" />
            <span className="hidden sm:inline">Órdenes</span>
          </button>
          <Btn
            variant="primary"
            onClick={submit}
            disabled={!text.trim()}
            title="Intro envía. Mayús + Intro salta de línea."
            className="ml-auto"
          >
            {editing ? "Guardar" : "Enviar"}
          </Btn>
        </div>
      </div>
    </div>
  );
}
