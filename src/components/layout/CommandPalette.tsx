"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Building2,
  CheckSquare,
  Clock,
  Compass,
  FolderKanban,
  MessageCircle,
  MessageSquare,
  Phone,
  Plus,
  Search,
  Users,
} from "lucide-react";
import { useCrm } from "@/context/CrmContext";
import { isMobile, telUrl, whatsappUrl } from "@/lib/prospects";

const RECENT_KEY = "error404.recent.v1";

type RecentItem = {
  kind: "project" | "client" | "lead";
  id: string;
  label: string;
  sub: string;
};

function norm(s: string | undefined | null): string {
  return (s ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function loadRecents(): RecentItem[] {
  try {
    const raw = window.localStorage.getItem(RECENT_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 5) : [];
  } catch {
    return [];
  }
}

function saveRecent(item: RecentItem): RecentItem[] {
  const next = [
    item,
    ...loadRecents().filter((r) => !(r.kind === item.kind && r.id === item.id)),
  ].slice(0, 5);
  try {
    window.localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
    /* ignore storage quota */
  }
  return next;
}

export function CommandPalette() {
  const {
    commandOpen,
    setCommandOpen,
    setActiveView,
    openProjectDetail,
    openDetail,
    openChat,
    openCreate,
    clients,
    projects,
    leads,
    tasks,
    team,
  } = useCrm();

  const [query, setQuery] = useState("");
  const [recents, setRecents] = useState<RecentItem[]>([]);

  useEffect(() => {
    if (!commandOpen) {
      setQuery("");
      return;
    }
    setRecents(loadRecents());
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setCommandOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [commandOpen, setCommandOpen]);

  const openAndRemember = (item: RecentItem) => {
    setRecents(saveRecent(item));
    if (item.kind === "project") openProjectDetail(item.id);
    else if (item.kind === "client") openDetail("clientes", item.id);
    else openDetail("captacion", item.id);
    setCommandOpen(false);
  };

  const results = useMemo(() => {
    const q = norm(query.trim());
    const clientNameById = new Map(clients.map((c) => [c.id, c.companyName]));

    const matchedProjects = projects
      .filter(
        (p) =>
          !q ||
          norm(p.name).includes(q) ||
          norm(p.summary).includes(q) ||
          norm(clientNameById.get(p.clientId)).includes(q)
      )
      .slice(0, q ? 6 : 4);

    const matchedClients = clients
      .filter(
        (c) =>
          !q ||
          norm(c.companyName).includes(q) ||
          norm(c.contactName).includes(q) ||
          norm(c.phone).includes(q) ||
          norm(c.email).includes(q) ||
          norm(c.sector).includes(q)
      )
      .slice(0, q ? 6 : 4);

    const matchedLeads = leads
      .filter(
        (l) =>
          !q ||
          norm(l.companyName).includes(q) ||
          norm(l.contactName).includes(q) ||
          norm(l.phone).includes(q) ||
          norm(l.email).includes(q) ||
          norm(l.title).includes(q) ||
          norm(l.nextAction).includes(q)
      )
      .slice(0, q ? 6 : 4);

    const matchedTasks = q
      ? tasks
          .filter((t) => norm(t.title).includes(q))
          .slice(0, 5)
      : [];

    const matchedTeam = team
      .filter(
        (m) =>
          !q ||
          norm(m.name).includes(q) ||
          norm(m.email).includes(q) ||
          norm(m.roleLabel).includes(q)
      )
      .slice(0, 4);

    const total =
      matchedProjects.length +
      matchedClients.length +
      matchedLeads.length +
      matchedTasks.length +
      matchedTeam.length;

    return { matchedProjects, matchedClients, matchedLeads, matchedTasks, matchedTeam, total };
  }, [query, projects, clients, leads, tasks, team]);

  if (!commandOpen) return null;

  const trimmed = query.trim();

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center px-3 pt-[max(12px,env(safe-area-inset-top))] sm:px-6 sm:pt-[12vh]">
      <div
        className="fixed inset-0 bg-scrim"
        onClick={() => setCommandOpen(false)}
      />
      <div className="relative z-10 w-full max-w-xl overflow-hidden rounded-2xl bg-surface shadow-pop">
        <div className="flex items-center gap-3 border-b border-line-subtle px-4 py-3">
          <Search className="h-4 w-4 shrink-0 text-ink-3" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar empresa, contacto, teléfono, proyecto o tarea…"
            className="w-full bg-transparent text-[16px] text-ink placeholder-ink-4 focus:outline-none sm:text-[15px]"
          />
          {trimmed && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="rounded px-2 py-0.5 text-[12px] font-medium text-ink-3 hover:bg-hover hover:text-ink"
            >
              Limpiar
            </button>
          )}
          <kbd className="rounded bg-hover px-2 py-0.5 text-[12px] text-ink-3">
            Esc
          </kbd>
        </div>

        <div className="max-h-[42dvh] overflow-y-auto p-2.5 space-y-4 sm:max-h-[65vh]">
          {!trimmed && (
            <div>
              <p className="px-3 pb-1.5 pt-1 text-[12.5px] font-medium text-ink-3">
                Acciones rápidas
              </p>
              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-3">
                {(
                  [
                    ["lead", "Nueva oportunidad"],
                    ["client", "Nueva empresa"],
                    ["project", "Nuevo proyecto"],
                  ] as const
                ).map(([kind, label]) => (
                  <button
                    key={kind}
                    type="button"
                    onClick={() => {
                      setCommandOpen(false);
                      openCreate(kind);
                    }}
                    className="flex items-center gap-2 rounded-[10px] bg-hover px-3 py-2.5 text-[13.5px] font-medium text-ink transition hover:bg-div-soft hover:text-div-ink"
                  >
                    <Plus className="h-4 w-4 shrink-0" />
                    <span className="truncate">{label}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {!trimmed && recents.length > 0 && (
            <div>
              <p className="px-3 pb-1.5 text-[12px] font-medium uppercase tracking-wider text-ink-3">
                Recientes
              </p>
              {recents.map((item) => (
                <button
                  key={`${item.kind}-${item.id}`}
                  type="button"
                  onClick={() => openAndRemember(item)}
                  className="flex w-full items-center justify-between rounded-md px-3 py-2 text-left transition hover:bg-rail"
                >
                  <span className="flex min-w-0 items-center gap-3">
                    <Clock className="h-4 w-4 shrink-0 text-ink-3" />
                    <span className="min-w-0">
                      <span className="block truncate text-[14px] font-medium text-ink">
                        {item.label}
                      </span>
                      <span className="block truncate text-[12.5px] text-ink-3">
                        {item.sub}
                      </span>
                    </span>
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-ink-4" />
                </button>
              ))}
            </div>
          )}

          {results.matchedLeads.length > 0 && (
            <div>
              <p className="px-3 pb-1.5 text-[12px] font-medium uppercase tracking-wider text-ink-3">
                Oportunidades
              </p>
              {results.matchedLeads.map((lead) => {
                const tel = telUrl(lead.phone);
                const wa = isMobile(lead.phone) ? whatsappUrl(lead.phone) : "";
                return (
                  <div
                    key={lead.id}
                    className="flex items-center justify-between gap-2 rounded-md px-3 py-2 transition hover:bg-rail"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        openAndRemember({
                          kind: "lead",
                          id: lead.id,
                          label: lead.companyName,
                          sub: `Oportunidad · ${lead.title}`,
                        })
                      }
                      className="flex min-w-0 flex-1 items-center gap-3 text-left"
                    >
                      <Compass className="h-4 w-4 shrink-0 text-ink-3" />
                      <span className="min-w-0">
                        <span className="block truncate text-[14px] font-medium text-ink">
                          {lead.companyName}
                        </span>
                        <span className="block truncate text-[12.5px] text-ink-3">
                          {lead.contactName ? `${lead.contactName} · ` : ""}
                          {lead.title}
                        </span>
                      </span>
                    </button>
                    <div className="flex shrink-0 items-center gap-1">
                      {tel && (
                        <a
                          href={tel}
                          onClick={(e) => e.stopPropagation()}
                          title={`Llamar a ${lead.phone}`}
                          className="inline-flex h-8 items-center gap-1 rounded-md bg-action px-2.5 text-[12px] font-semibold text-action-ink transition hover:bg-action-hover"
                        >
                          <Phone className="h-3.5 w-3.5" />
                          <span className="hidden sm:inline">Llamar</span>
                        </a>
                      )}
                      {wa && (
                        <a
                          href={wa}
                          target="_blank"
                          rel="noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          title="Abrir WhatsApp"
                          className="inline-flex h-8 items-center gap-1 rounded-md bg-hover px-2 text-[12px] font-medium text-ink-2 transition hover:text-ink"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {results.matchedClients.length > 0 && (
            <div>
              <p className="px-3 pb-1.5 text-[12px] font-medium uppercase tracking-wider text-ink-3">
                Empresas / Clientes
              </p>
              {results.matchedClients.map((client) => {
                const tel = telUrl(client.phone);
                const wa = isMobile(client.phone) ? whatsappUrl(client.phone) : "";
                return (
                  <div
                    key={client.id}
                    className="flex items-center justify-between gap-2 rounded-md px-3 py-2 transition hover:bg-rail"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        openAndRemember({
                          kind: "client",
                          id: client.id,
                          label: client.companyName,
                          sub: `Cliente · ${client.contactName || client.sector}`,
                        })
                      }
                      className="flex min-w-0 flex-1 items-center gap-3 text-left"
                    >
                      <Building2 className="h-4 w-4 shrink-0 text-ink-3" />
                      <div className="min-w-0">
                        <p className="truncate text-[14px] font-medium text-ink">
                          {client.companyName}
                        </p>
                        <p className="truncate text-[12.5px] text-ink-3">
                          {client.contactName}
                          {client.phone ? ` · ${client.phone}` : ""}
                        </p>
                      </div>
                    </button>
                    <div className="flex shrink-0 items-center gap-1">
                      {tel && (
                        <a
                          href={tel}
                          onClick={(e) => e.stopPropagation()}
                          title={`Llamar a ${client.phone}`}
                          className="inline-flex h-8 items-center gap-1 rounded-md bg-hover px-2 text-[12px] font-medium text-ink-2 transition hover:text-ink"
                        >
                          <Phone className="h-3.5 w-3.5" />
                        </a>
                      )}
                      {wa && (
                        <a
                          href={wa}
                          target="_blank"
                          rel="noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          title="Abrir WhatsApp"
                          className="inline-flex h-8 items-center gap-1 rounded-md bg-hover px-2 text-[12px] font-medium text-ink-2 transition hover:text-ink"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          openChat("client", client.id, "cliente");
                          setCommandOpen(false);
                        }}
                        className="inline-flex h-8 items-center gap-1.5 rounded-md bg-hover px-2.5 text-[12px] font-medium text-ink-2 transition hover:text-ink"
                      >
                        <MessageSquare className="h-3.5 w-3.5" />
                        Chat
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {results.matchedProjects.length > 0 && (
            <div>
              <p className="px-3 pb-1.5 text-[12px] font-medium uppercase tracking-wider text-ink-3">
                Proyectos
              </p>
              {results.matchedProjects.map((project) => (
                <button
                  key={project.id}
                  type="button"
                  onClick={() =>
                    openAndRemember({
                      kind: "project",
                      id: project.id,
                      label: project.name,
                      sub: "Proyecto",
                    })
                  }
                  className="flex w-full items-center justify-between rounded-md px-3 py-2 text-left transition hover:bg-rail"
                >
                  <span className="flex min-w-0 items-center gap-3">
                    <FolderKanban className="h-4 w-4 shrink-0 text-ink-3" />
                    <span className="truncate text-[14px] font-medium text-ink">
                      {project.name}
                    </span>
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-ink-4" />
                </button>
              ))}
            </div>
          )}

          {results.matchedTasks.length > 0 && (
            <div>
              <p className="px-3 pb-1.5 text-[12px] font-medium uppercase tracking-wider text-ink-3">
                Tareas
              </p>
              {results.matchedTasks.map((task) => {
                const parent = projects.find((p) => p.id === task.projectId);
                return (
                  <button
                    key={task.id}
                    type="button"
                    onClick={() => {
                      if (parent) {
                        openAndRemember({
                          kind: "project",
                          id: parent.id,
                          label: parent.name,
                          sub: `Tarea · ${task.title}`,
                        });
                      } else {
                        setActiveView("proyectos");
                        setCommandOpen(false);
                      }
                    }}
                    className="flex w-full items-center justify-between rounded-md px-3 py-2 text-left transition hover:bg-rail"
                  >
                    <span className="flex min-w-0 items-center gap-3">
                      <CheckSquare className="h-4 w-4 shrink-0 text-ink-3" />
                      <span className="min-w-0">
                        <span className="block truncate text-[14px] font-medium text-ink">
                          {task.title}
                        </span>
                        {parent && (
                          <span className="block truncate text-[12.5px] text-ink-3">
                            {parent.name}
                          </span>
                        )}
                      </span>
                    </span>
                    <ArrowRight className="h-4 w-4 shrink-0 text-ink-4" />
                  </button>
                );
              })}
            </div>
          )}

          {results.matchedTeam.length > 0 && (
            <div>
              <p className="px-3 pb-1.5 text-[12px] font-medium uppercase tracking-wider text-ink-3">
                Equipo
              </p>
              {results.matchedTeam.map((member) => (
                <button
                  key={member.id}
                  type="button"
                  onClick={() => {
                    setActiveView("equipo");
                    setCommandOpen(false);
                  }}
                  className="flex w-full items-center justify-between rounded-md px-3 py-2 text-left transition hover:bg-rail"
                >
                  <span className="flex min-w-0 items-center gap-3">
                    <Users className="h-4 w-4 shrink-0 text-ink-3" />
                    <span className="min-w-0">
                      <span className="block truncate text-[14px] font-medium text-ink">
                        {member.name}
                      </span>
                      <span className="block truncate text-[12.5px] text-ink-3">
                        {member.roleLabel} · {member.email}
                      </span>
                    </span>
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-ink-4" />
                </button>
              ))}
            </div>
          )}

          {trimmed && results.total === 0 && (
            <div className="px-4 py-8 text-center">
              <p className="text-[14.5px] font-medium text-ink">
                Sin resultados para «{trimmed}»
              </p>
              <p className="mt-1 text-[13px] text-ink-3">
                Puedes crear directamente una oportunidad o empresa nueva.
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setCommandOpen(false);
                    openCreate("lead");
                  }}
                  className="inline-flex h-9 items-center gap-1.5 rounded-[10px] bg-btn px-3.5 text-[13.5px] font-semibold text-btn-ink transition hover:bg-btn-hover"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Nueva oportunidad
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCommandOpen(false);
                    openCreate("client");
                  }}
                  className="inline-flex h-9 items-center gap-1.5 rounded-[10px] bg-hover px-3.5 text-[13.5px] font-semibold text-ink transition hover:bg-div-soft hover:text-div-ink"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Nueva empresa
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
