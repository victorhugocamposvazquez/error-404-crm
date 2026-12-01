"use client";

import React from "react";
import {
  Building2,
  Compass,
  FolderKanban,
  Layers,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Sun,
  LogOut,
  Users,
} from "lucide-react";
import { useCrm } from "@/context/CrmContext";
import { ActiveView } from "@/types/crm";
import { MemberAvatar } from "@/components/ui/CalmPrimitives";

const NAV_ITEMS: {
  id: ActiveView;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "inicio", label: "Inicio", icon: Sun },
  { id: "captacion", label: "Captación", icon: Compass },
  { id: "clientes", label: "Clientes", icon: Building2 },
  { id: "proyectos", label: "Proyectos", icon: FolderKanban },
  { id: "mensajes", label: "Mensajes", icon: MessageSquare },
  { id: "catalogo", label: "Catálogo", icon: Layers },
  { id: "equipo", label: "Equipo", icon: Users },
];

export function Sidebar() {
  const {
    activeView,
    setActiveView,
    focusMode,
    setFocusMode,
    setCommandOpen,
    currentUser,
    leads,
    projects,
    messages,
    isRemote,
    workspaceName,
    signOut,
  } = useCrm();

  const openLeadsCount = leads.filter(
    (l) => l.stage !== "ganado" && l.stage !== "perdido"
  ).length;
  const activeProjectsCount = projects.filter(
    (p) => p.status !== "entregado" && p.status !== "pausado"
  ).length;

  // Compact quiet native rail when focusMode is active
  if (focusMode) {
    return (
      <aside className="flex h-screen w-[68px] shrink-0 flex-col items-center border-r border-[#EAEAE6] bg-[#F7F7F4] py-5">
        <button
          onClick={() => setFocusMode(false)}
          title="Expandir barra lateral"
          className="mb-5 flex h-9 w-9 items-center justify-center rounded-lg bg-[#18181B] text-[12.5px] font-semibold text-white transition hover:bg-[#27272A]"
        >
          E4
        </button>

        <button
          onClick={() => setCommandOpen(true)}
          title="Buscar rápido (⌘K)"
          className="mb-4 flex h-9 w-9 items-center justify-center rounded-lg border border-[#E4E4E0] bg-white text-[#71717A] transition hover:text-[#18181B]"
        >
          <Search className="h-4 w-4" />
        </button>

        <nav className="flex flex-1 flex-col items-center gap-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveView(item.id)}
                title={item.label}
                className={`flex h-10 w-10 items-center justify-center rounded-lg transition ${
                  isActive
                    ? "bg-white text-[#18181B] shadow-[0_1px_2px_rgba(0,0,0,0.06)] ring-1 ring-black/[0.06]"
                    : "text-[#71717A] hover:bg-black/[0.04] hover:text-[#18181B]"
                }`}
              >
                <Icon className="h-[19px] w-[19px]" />
              </button>
            );
          })}
        </nav>

        <button
          onClick={() => setFocusMode(false)}
          title="Mostrar nombres"
          className="mb-10 flex h-9 w-9 items-center justify-center rounded-lg text-[#71717A] transition hover:bg-black/[0.04] hover:text-[#18181B]"
        >
          <PanelLeftOpen className="h-4 w-4" />
        </button>
      </aside>
    );
  }

  return (
    <aside className="flex h-screen w-[236px] shrink-0 flex-col border-r border-[#EAEAE6] bg-[#F7F7F4] px-3.5 py-5">
      {/* Brand */}
      <div className="flex items-center justify-between px-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#18181B] text-[12px] font-semibold tracking-tight text-white">
            E4
          </div>
          <div>
            <p className="font-display text-[15.5px] font-semibold leading-none text-[#18181B]">
              Error 404
            </p>
            <p className="mt-0.5 text-[12.5px] text-[#71717A]">Studio CRM</p>
          </div>
        </div>
        <button
          onClick={() => setFocusMode(true)}
          title="Compactar barra lateral"
          className="rounded-md p-1.5 text-[#71717A] transition hover:bg-black/[0.05] hover:text-[#18181B]"
        >
          <PanelLeftClose className="h-4 w-4" />
        </button>
      </div>

      {/* Quick Command */}
      <button
        onClick={() => setCommandOpen(true)}
        className="mt-5 flex w-full items-center justify-between rounded-lg border border-[#E4E4E0] bg-white px-3 py-2 text-[14px] text-[#71717A] transition hover:border-[#D4D4CE] hover:text-[#18181B]"
      >
        <span className="flex items-center gap-2">
          <Search className="h-3.5 w-3.5" />
          <span>Buscar...</span>
        </span>
        <kbd className="text-[12px] font-medium text-[#A1A1AA]">⌘K</kbd>
      </button>

      {/* Primary Nav */}
      <nav className="mt-6 flex-1 space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeView === item.id;
          const count =
            item.id === "captacion"
              ? openLeadsCount
              : item.id === "proyectos"
              ? activeProjectsCount
              : item.id === "mensajes"
              ? messages.length
              : null;

          return (
            <button
              key={item.id}
              onClick={() => setActiveView(item.id)}
              className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-[15px] transition ${
                isActive
                  ? "bg-white font-medium text-[#18181B] shadow-[0_1px_2px_rgba(0,0,0,0.05)] ring-1 ring-black/[0.06]"
                  : "text-[#52525B] hover:bg-black/[0.04] hover:text-[#18181B]"
              }`}
            >
              <span className="flex items-center gap-3">
                <Icon
                  className={`h-[18px] w-[18px] ${
                    isActive ? "text-[#18181B]" : "text-[#71717A]"
                  }`}
                />
                <span>{item.label}</span>
              </span>
              {count !== null && (
                <span className="text-[13px] tabular-nums text-[#71717A]">
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Quiet Footer */}
      <div className="mb-8 space-y-3 border-t border-[#E6E6E1] pt-4">
        <div className="flex items-center gap-2 px-2 text-[13px] text-[#71717A]">
          <span
            className={`h-2 w-2 shrink-0 rounded-full ${
              isRemote ? "bg-[#16A34A]" : "bg-[#D97706]"
            }`}
          />
          <span className="truncate">
            {isRemote ? workspaceName || "Espacio de trabajo" : "Datos de ejemplo"}
          </span>
        </div>

        <div className="flex items-center gap-2.5 px-2">
          <MemberAvatar member={currentUser} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[14px] font-medium text-[#18181B]">
              {currentUser.name}
            </p>
            <p className="truncate text-[12.5px] text-[#71717A]">
              {currentUser.roleLabel}
            </p>
          </div>
          {signOut && (
            <button
              type="button"
              onClick={signOut}
              title="Cerrar sesión"
              aria-label="Cerrar sesión"
              className="rounded-md p-1.5 text-[#71717A] transition hover:bg-[#EDEDE8] hover:text-[#18181B]"
            >
              <LogOut className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </aside>
  );
}
