"use client";

import React, { useEffect, useState } from "react";
import {
  Building2,
  Compass,
  FolderKanban,
  Home,
  Layers,
  LogOut,
  MessageSquare,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Sun,
  Users,
} from "lucide-react";
import { useCrm } from "@/context/CrmContext";
import { ActiveView } from "@/types/crm";
import { MemberAvatar } from "@/components/ui/CalmPrimitives";
import { Theme, applyTheme, currentTheme } from "@/lib/theme";

type NavItem = {
  id: ActiveView;
  label: string;
  /** Segunda tecla del atajo «G + letra» */
  key: string;
  icon: React.ComponentType<{ className?: string }>;
};

const WORK: NavItem[] = [
  { id: "inicio", label: "Inicio", key: "I", icon: Home },
  { id: "captacion", label: "Captación", key: "C", icon: Compass },
  { id: "clientes", label: "Clientes", key: "L", icon: Building2 },
  { id: "proyectos", label: "Proyectos", key: "P", icon: FolderKanban },
  { id: "mensajes", label: "Mensajes", key: "M", icon: MessageSquare },
];

const SPACE: NavItem[] = [
  { id: "catalogo", label: "Catálogo", key: "T", icon: Layers },
  { id: "equipo", label: "Equipo", key: "E", icon: Users },
];

const iconBtn =
  "flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-ink-3 transition hover:bg-hover hover:text-ink";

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

  const [theme, setTheme] = useState<Theme>("dark");
  useEffect(() => setTheme(currentTheme()), []);
  const toggleTheme = () => {
    const next: Theme = theme === "dark" ? "light" : "dark";
    applyTheme(next);
    setTheme(next);
  };
  const themeLabel = theme === "dark" ? "Cambiar a tema claro" : "Cambiar a tema oscuro";
  const ThemeIcon = theme === "dark" ? Sun : Moon;

  const counts: Partial<Record<ActiveView, number>> = {
    captacion: leads.filter((l) => l.stage !== "ganado" && l.stage !== "perdido").length,
    proyectos: projects.filter((p) => p.status !== "entregado" && p.status !== "pausado").length,
    mensajes: messages.length,
  };

  // Barra estrecha: solo iconos
  if (focusMode) {
    return (
      <aside className="flex h-screen w-[52px] shrink-0 flex-col items-center border-r border-line bg-rail py-3">
        <button
          onClick={() => setFocusMode(false)}
          title="Mostrar la barra lateral"
          className="mb-3 flex h-6 w-6 items-center justify-center rounded-[5px] bg-btn text-[10px] font-semibold text-btn-ink"
        >
          E4
        </button>
        <button onClick={() => setCommandOpen(true)} title="Buscar (⌘K)" className={`${iconBtn} mb-2`}>
          <Search className="h-4 w-4" />
        </button>
        <nav className="flex flex-1 flex-col items-center gap-0.5">
          {[...WORK, ...SPACE].map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveView(item.id)}
                title={`${item.label} (G y después ${item.key})`}
                aria-current={isActive ? "page" : undefined}
                className={`flex h-7 w-7 items-center justify-center rounded-md transition ${
                  isActive ? "bg-hover text-ink" : "text-ink-3 hover:bg-hover hover:text-ink"
                }`}
              >
                <Icon className="h-4 w-4" />
              </button>
            );
          })}
        </nav>
        <button onClick={toggleTheme} title={themeLabel} aria-label={themeLabel} className={iconBtn}>
          <ThemeIcon className="h-4 w-4" />
        </button>
        <button onClick={() => setFocusMode(false)} title="Mostrar nombres" className={`${iconBtn} mt-1`}>
          <PanelLeftOpen className="h-4 w-4" />
        </button>
      </aside>
    );
  }

  const renderItem = (item: NavItem) => {
    const Icon = item.icon;
    const isActive = activeView === item.id;
    const count = counts[item.id];
    return (
      <button
        key={item.id}
        onClick={() => setActiveView(item.id)}
        title={`G y después ${item.key}`}
        aria-current={isActive ? "page" : undefined}
        className={`flex h-[30px] w-full items-center gap-2.5 rounded-md px-2 text-[13px] transition ${
          isActive ? "bg-hover font-medium text-ink" : "text-ink-2 hover:bg-hover hover:text-ink"
        }`}
      >
        <Icon className={`h-4 w-4 shrink-0 ${isActive ? "text-ink" : "text-ink-3"}`} />
        <span className="flex-1 truncate text-left">{item.label}</span>
        {count !== undefined && count > 0 && (
          <span className="text-[12px] tabular-nums text-ink-4">{count}</span>
        )}
      </button>
    );
  };

  return (
    <aside className="flex h-screen w-[232px] shrink-0 flex-col border-r border-line bg-rail px-2.5 py-3">
      {/* Espacio de trabajo */}
      <div className="flex items-center justify-between pl-1.5">
        <div className="flex min-w-0 items-center gap-2">
          <div className="flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-[5px] bg-btn text-[10px] font-semibold text-btn-ink">
            E4
          </div>
          <p className="truncate text-[13.5px] font-semibold text-ink">Error 404</p>
        </div>
        <button onClick={() => setFocusMode(true)} title="Ocultar nombres" className={iconBtn}>
          <PanelLeftClose className="h-4 w-4" />
        </button>
      </div>

      {/* Buscador */}
      <button
        onClick={() => setCommandOpen(true)}
        className="mt-3 flex h-8 w-full items-center gap-2 rounded-md border border-line bg-canvas px-2.5 text-[12.5px] text-ink-3 transition hover:border-line-strong hover:text-ink"
      >
        <Search className="h-3.5 w-3.5" />
        <span className="flex-1 text-left">Buscar</span>
        <kbd className="font-sans text-[11px] text-ink-4">⌘K</kbd>
      </button>

      <nav className="mt-4 flex-1 overflow-y-auto">
        <div className="space-y-0.5">{WORK.map(renderItem)}</div>
        <p className="mb-1 mt-5 px-2 text-[11.5px] font-medium text-ink-4">Espacio</p>
        <div className="space-y-0.5">{SPACE.map(renderItem)}</div>
      </nav>

      {/* Pie */}
      <div className="space-y-2 border-t border-line-subtle pt-3">
        <div className="flex items-center gap-2 px-2 text-[12px] text-ink-3">
          <span
            className={`h-1.5 w-1.5 shrink-0 rounded-full ${isRemote ? "bg-[#16A34A]" : "bg-[#D97706]"}`}
          />
          <span className="truncate">
            {isRemote ? workspaceName || "Espacio de trabajo" : "Datos de ejemplo"}
          </span>
        </div>

        <div className="flex items-center gap-2 pl-1.5">
          <MemberAvatar member={currentUser} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-medium leading-tight text-ink">{currentUser.name}</p>
            <p className="truncate text-[11.5px] leading-tight text-ink-3">{currentUser.roleLabel}</p>
          </div>
          <button type="button" onClick={toggleTheme} title={themeLabel} aria-label={themeLabel} className={iconBtn}>
            <ThemeIcon className="h-4 w-4" />
          </button>
          {signOut && (
            <button
              type="button"
              onClick={signOut}
              title="Cerrar sesión"
              aria-label="Cerrar sesión"
              className={iconBtn}
            >
              <LogOut className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </aside>
  );
}
