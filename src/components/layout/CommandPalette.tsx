"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Building2,
  Compass,
  FolderKanban,
  MessageSquare,
  Plus,
  Search,
  Users,
} from "lucide-react";
import { useCrm } from "@/context/CrmContext";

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
    team,
  } = useCrm();

  const [query, setQuery] = useState("");

  useEffect(() => {
    if (!commandOpen) {
      setQuery("");
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setCommandOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [commandOpen, setCommandOpen]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matchedProjects = projects
      .filter(
        (p) =>
          !q ||
          p.name.toLowerCase().includes(q) ||
          p.summary.toLowerCase().includes(q)
      )
      .slice(0, 4);

    const matchedClients = clients
      .filter(
        (c) =>
          !q ||
          c.companyName.toLowerCase().includes(q) ||
          c.contactName.toLowerCase().includes(q)
      )
      .slice(0, 4);

    const matchedLeads = leads
      .filter(
        (l) =>
          !q ||
          l.companyName.toLowerCase().includes(q) ||
          l.title.toLowerCase().includes(q)
      )
      .slice(0, 3);

    const matchedTeam = team
      .filter(
        (m) =>
          !q ||
          m.name.toLowerCase().includes(q) ||
          m.email.toLowerCase().includes(q) ||
          m.roleLabel.toLowerCase().includes(q)
      )
      .slice(0, 4);

    return { matchedProjects, matchedClients, matchedLeads, matchedTeam };
  }, [query, projects, clients, leads, team]);

  if (!commandOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center px-6 pt-[12vh]">
      <div
        className="fixed inset-0 bg-scrim"
        onClick={() => setCommandOpen(false)}
      />
      <div className="relative z-10 w-full max-w-xl overflow-hidden rounded-2xl bg-surface shadow-pop">
        <div className="flex items-center gap-3 border-b border-line-subtle px-4 py-3">
          <Search className="h-4 w-4 text-ink-3" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar proyecto, empresa, oportunidad o crear…"
            className="w-full bg-transparent text-[15px] text-ink placeholder-ink-4 focus:outline-none"
          />
          <kbd className="rounded bg-hover px-2 py-0.5 text-[12px] text-ink-3">
            Esc
          </kbd>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-2.5 space-y-4">
          {!query.trim() && (
            <div>
              <p className="px-3 pb-1.5 pt-1 text-[12.5px] font-medium text-ink-3">
                Acciones rápidas
              </p>
              <div className="grid grid-cols-1 gap-1 sm:grid-cols-3">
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
          {results.matchedProjects.length > 0 && (
            <div>
              <p className="px-3 pb-1.5 pt-2 text-[12px] font-medium uppercase tracking-wider text-ink-3">
                Proyectos
              </p>
              {results.matchedProjects.map((project) => (
                <button
                  key={project.id}
                  onClick={() => {
                    openProjectDetail(project.id);
                    setCommandOpen(false);
                  }}
                  className="flex w-full items-center justify-between rounded-md px-3 py-1.5 text-left transition hover:bg-rail"
                >
                  <span className="flex items-center gap-3">
                    <FolderKanban className="h-4 w-4 text-ink-3" />
                    <span className="text-[13.5px] font-medium text-ink">
                      {project.name}
                    </span>
                  </span>
                  <ArrowRight className="h-4 w-4 text-ink-4" />
                </button>
              ))}
            </div>
          )}

          {results.matchedClients.length > 0 && (
            <div>
              <p className="px-3 pb-1.5 text-[12px] font-medium uppercase tracking-wider text-ink-3">
                Clientes
              </p>
              {results.matchedClients.map((client) => (
                <div
                  key={client.id}
                  className="flex items-center justify-between rounded-md px-3 py-1.5 transition hover:bg-rail"
                >
                  <button
                    onClick={() => {
                      openDetail("clientes", client.id);
                      setCommandOpen(false);
                    }}
                    className="flex flex-1 items-center gap-3 text-left"
                  >
                    <Building2 className="h-4 w-4 text-ink-3" />
                    <div>
                      <p className="text-[13.5px] font-medium text-ink">
                        {client.companyName}
                      </p>
                      <p className="text-[12px] text-ink-3">
                        {client.contactName}
                      </p>
                    </div>
                  </button>
                  <button
                    onClick={() => {
                      openChat("client", client.id, "cliente");
                      setCommandOpen(false);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-md bg-hover px-2.5 py-1 text-[12px] font-medium text-ink-2 hover:text-ink"
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                    Chat
                  </button>
                </div>
              ))}
            </div>
          )}

          {results.matchedLeads.length > 0 && (
            <div>
              <p className="px-3 pb-1.5 text-[12px] font-medium uppercase tracking-wider text-ink-3">
                Captación
              </p>
              {results.matchedLeads.map((lead) => (
                <button
                  key={lead.id}
                  onClick={() => {
                    openDetail("captacion", lead.id);
                    setCommandOpen(false);
                  }}
                  className="flex w-full items-center justify-between rounded-md px-3 py-1.5 text-left transition hover:bg-rail"
                >
                  <span className="flex items-center gap-3">
                    <Compass className="h-4 w-4 text-ink-3" />
                    <span>
                      <span className="block text-[13.5px] font-medium text-ink">
                        {lead.companyName}
                      </span>
                      <span className="block text-[12px] text-ink-3">
                        {lead.title}
                      </span>
                    </span>
                  </span>
                  <ArrowRight className="h-4 w-4 text-ink-4" />
                </button>
              ))}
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
                  onClick={() => {
                    setActiveView("equipo");
                    setCommandOpen(false);
                  }}
                  className="flex w-full items-center justify-between rounded-md px-3 py-1.5 text-left transition hover:bg-rail"
                >
                  <span className="flex items-center gap-3">
                    <Users className="h-4 w-4 text-ink-3" />
                    <span>
                      <span className="block text-[13.5px] font-medium text-ink">
                        {member.name}
                      </span>
                      <span className="block text-[12px] text-ink-3">
                        {member.roleLabel} · {member.email}
                      </span>
                    </span>
                  </span>
                  <ArrowRight className="h-4 w-4 text-ink-4" />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
