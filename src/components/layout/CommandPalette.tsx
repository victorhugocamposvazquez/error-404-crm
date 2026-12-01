"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Building2,
  Compass,
  FolderKanban,
  MessageSquare,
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
    openChat,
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
        className="fixed inset-0 bg-[#18181B]/30 backdrop-blur-[1px]"
        onClick={() => setCommandOpen(false)}
      />
      <div className="relative z-10 w-full max-w-xl overflow-hidden rounded-xl border border-[#E4E4E0] bg-white shadow-2xl">
        <div className="flex items-center gap-3 border-b border-[#EAEAE6] px-5 py-4">
          <Search className="h-4 w-4 text-[#71717A]" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ir a un proyecto, cliente, lead o chat..."
            className="w-full bg-transparent text-[15.5px] text-[#18181B] placeholder-[#A1A1AA] focus:outline-none"
          />
          <kbd className="rounded border border-[#E4E4E0] bg-[#FAFAFA] px-2 py-0.5 text-[12px] text-[#71717A]">
            Esc
          </kbd>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-2 space-y-4">
          {results.matchedProjects.length > 0 && (
            <div>
              <p className="px-3 pb-1.5 pt-2 text-[12.5px] font-medium uppercase tracking-wider text-[#71717A]">
                Proyectos
              </p>
              {results.matchedProjects.map((project) => (
                <button
                  key={project.id}
                  onClick={() => {
                    openProjectDetail(project.id);
                    setCommandOpen(false);
                  }}
                  className="flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left transition hover:bg-[#F7F7F4]"
                >
                  <span className="flex items-center gap-3">
                    <FolderKanban className="h-4 w-4 text-[#71717A]" />
                    <span className="text-[15px] font-medium text-[#18181B]">
                      {project.name}
                    </span>
                  </span>
                  <ArrowRight className="h-4 w-4 text-[#A1A1AA]" />
                </button>
              ))}
            </div>
          )}

          {results.matchedClients.length > 0 && (
            <div>
              <p className="px-3 pb-1.5 text-[12.5px] font-medium uppercase tracking-wider text-[#71717A]">
                Clientes
              </p>
              {results.matchedClients.map((client) => (
                <div
                  key={client.id}
                  className="flex items-center justify-between rounded-lg px-3 py-2.5 transition hover:bg-[#F7F7F4]"
                >
                  <button
                    onClick={() => {
                      setActiveView("clientes");
                      setCommandOpen(false);
                    }}
                    className="flex flex-1 items-center gap-3 text-left"
                  >
                    <Building2 className="h-4 w-4 text-[#71717A]" />
                    <div>
                      <p className="text-[15px] font-medium text-[#18181B]">
                        {client.companyName}
                      </p>
                      <p className="text-[13px] text-[#71717A]">
                        {client.contactName}
                      </p>
                    </div>
                  </button>
                  <button
                    onClick={() => {
                      openChat("client", client.id, "cliente");
                      setCommandOpen(false);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[#E4E4E0] bg-white px-2.5 py-1 text-[13px] font-medium text-[#52525B] hover:border-[#18181B] hover:text-[#18181B]"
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
              <p className="px-3 pb-1.5 text-[12.5px] font-medium uppercase tracking-wider text-[#71717A]">
                Captación
              </p>
              {results.matchedLeads.map((lead) => (
                <button
                  key={lead.id}
                  onClick={() => {
                    setActiveView("captacion");
                    setCommandOpen(false);
                  }}
                  className="flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left transition hover:bg-[#F7F7F4]"
                >
                  <span className="flex items-center gap-3">
                    <Compass className="h-4 w-4 text-[#71717A]" />
                    <span>
                      <span className="block text-[15px] font-medium text-[#18181B]">
                        {lead.companyName}
                      </span>
                      <span className="block text-[13px] text-[#71717A]">
                        {lead.title}
                      </span>
                    </span>
                  </span>
                  <ArrowRight className="h-4 w-4 text-[#A1A1AA]" />
                </button>
              ))}
            </div>
          )}

          {results.matchedTeam.length > 0 && (
            <div>
              <p className="px-3 pb-1.5 text-[12.5px] font-medium uppercase tracking-wider text-[#71717A]">
                Equipo
              </p>
              {results.matchedTeam.map((member) => (
                <button
                  key={member.id}
                  onClick={() => {
                    setActiveView("equipo");
                    setCommandOpen(false);
                  }}
                  className="flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left transition hover:bg-[#F7F7F4]"
                >
                  <span className="flex items-center gap-3">
                    <Users className="h-4 w-4 text-[#71717A]" />
                    <span>
                      <span className="block text-[15px] font-medium text-[#18181B]">
                        {member.name}
                      </span>
                      <span className="block text-[13px] text-[#71717A]">
                        {member.roleLabel} · {member.email}
                      </span>
                    </span>
                  </span>
                  <ArrowRight className="h-4 w-4 text-[#A1A1AA]" />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
