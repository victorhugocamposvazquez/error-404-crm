"use client";

import React, { useEffect, useState } from "react";
import {
  Building2,
  Compass,
  ChevronRight,
  FolderKanban,
  GraduationCap,
  Home,
  Layers,
  LogOut,
  MessageSquare,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  Sun,
  Users,
} from "lucide-react";
import { useCrm } from "@/context/CrmContext";
import { ActiveView } from "@/types/crm";
import { MemberAvatar } from "@/components/ui/CalmPrimitives";
import { Theme, applyTheme, currentTheme } from "@/lib/theme";
import { Dot } from "@/components/ui/kit";

type NavItem = {
  id: ActiveView;
  label: string;
  /** Segunda tecla del atajo «G + letra» */
  key: string;
  icon: React.ComponentType<{ className?: string }>;
};

const TOP: NavItem[] = [
  { id: "inicio", label: "Mi trabajo", key: "I", icon: Home },
  { id: "mensajes", label: "Bandeja", key: "M", icon: MessageSquare },
];

/** Lo que tiene cada división */
const IN_DIVISION: NavItem[] = [
  { id: "captacion", label: "Oportunidades", key: "C", icon: Compass },
  { id: "clientes", label: "Clientes", key: "L", icon: Building2 },
  { id: "proyectos", label: "Proyectos", key: "P", icon: FolderKanban },
  { id: "formacion", label: "Formación", key: "F", icon: GraduationCap },
];

const SPACE: NavItem[] = [
  { id: "catalogo", label: "Catálogo", key: "T", icon: Layers },
  { id: "equipo", label: "Equipo", key: "E", icon: Users },
];

const iconBtn =
  "flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-ink-3 transition hover:bg-hover hover:text-ink";

export function Sidebar() {
  const {
    activeView,
    setActiveView,
    focusMode,
    setFocusMode,
    setCommandOpen,
    currentUser,
    divisionId,
    divisions,
    addDivision,
    leads,
    isRemote,
    workspaceName,
    signOut,
  } = useCrm();

  // Divisiones desplegadas: la actual (o la primera al entrar); el resto, plegadas, para no apilar el lateral.
  const [opened, setOpened] = useState<Set<string>>(new Set());
  const autoOpened = React.useRef(false);
  useEffect(() => {
    const want = divisionId ?? (autoOpened.current ? undefined : divisions[0]?.id);
    if (!want) return;
    autoOpened.current = true;
    setOpened((prev) => (prev.has(want) ? prev : new Set(prev).add(want)));
  }, [divisionId, divisions]);
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState("");
  const [theme, setTheme] = useState<Theme>("dark");
  useEffect(() => setTheme(currentTheme()), []);
  const toggleTheme = () => {
    const next: Theme = theme === "dark" ? "light" : "dark";
    applyTheme(next);
    setTheme(next);
  };
  const themeLabel = theme === "dark" ? "Cambiar a tema claro" : "Cambiar a tema oscuro";
  const ThemeIcon = theme === "dark" ? Sun : Moon;

  const openLeads = (division: string) =>
    leads.filter((l) => l.divisionId === division && l.stage !== "ganado" && l.stage !== "perdido").length;
  const isOn = (view: ActiveView, division: string | null = null) =>
    activeView === view && (divisionId ?? null) === division;

  const createDivision = () => {
    if (newName.trim()) {
      const d = addDivision(newName);
      setActiveView("captacion", d.id);
    }
    setNewName("");
    setAdding(false);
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
          {TOP.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveView(item.id)}
              title={item.label}
              aria-label={item.label}
              className={`${iconBtn} ${isOn(item.id) ? "bg-hover text-ink" : ""}`}
            >
              <item.icon className="h-4 w-4" />
            </button>
          ))}
          <span className="my-1.5 h-px w-5 bg-line" />
          {divisions.map((d) => (
            <button
              key={d.id}
              onClick={() => setActiveView("captacion", d.id)}
              title={d.name}
              aria-label={d.name}
              className={`${iconBtn} ${divisionId === d.id ? "bg-hover" : ""}`}
            >
              <Dot tone={d.tone} />
            </button>
          ))}
          <span className="my-1.5 h-px w-5 bg-line" />
          {SPACE.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveView(item.id)}
              title={item.label}
              aria-label={item.label}
              className={`${iconBtn} ${isOn(item.id) ? "bg-hover text-ink" : ""}`}
            >
              <item.icon className="h-4 w-4" />
            </button>
          ))}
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

  const renderItem = (item: NavItem, division: string | null = null) => {
    const Icon = item.icon;
    const isActive = isOn(item.id, division);
    const count = division && item.id === "captacion" ? openLeads(division) : 0;
    return (
      <button
        key={`${division ?? ""}${item.id}`}
        onClick={() => setActiveView(item.id, division)}
        title={`G y después ${item.key}`}
        aria-current={isActive ? "page" : undefined}
        className={`flex h-9 w-full items-center gap-3 rounded-md text-[13.5px] transition ${division ? "pl-8 pr-2.5" : "px-2.5"} ${
          isActive ? "bg-hover font-medium text-ink" : "text-ink-2 hover:bg-hover hover:text-ink"
        }`}
      >
        <Icon className={`h-4 w-4 shrink-0 ${isActive ? "text-ink" : "text-ink-3"}`} />
        <span className="flex-1 truncate text-left">{item.label}</span>
        {count > 0 && <span className="text-[12px] tabular-nums text-ink-4">{count}</span>}
      </button>
    );
  };

  return (
    <aside className="flex h-screen w-[256px] shrink-0 flex-col border-r border-line bg-rail px-3.5 py-5">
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
        className="mt-5 flex h-9 w-full items-center gap-2.5 rounded-md border border-line bg-canvas px-3 text-[13px] text-ink-3 transition hover:border-line-strong hover:text-ink"
      >
        <Search className="h-3.5 w-3.5" />
        <span className="flex-1 text-left">Buscar</span>
        <kbd className="font-sans text-[11px] text-ink-4">⌘K</kbd>
      </button>

      <nav className="mt-6 flex-1 overflow-y-auto">
        <div className="space-y-1">{TOP.map((item) => renderItem(item))}</div>

        <div className="mb-2 mt-9 flex items-center justify-between pl-2.5">
          <p className="text-[12px] font-medium text-ink-4">Divisiones</p>
          <button onClick={() => setAdding(true)} title="Nueva división" aria-label="Nueva división" className={`${iconBtn} h-6 w-6`}>
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>
        {divisions.map((d) => {
          const isClosed = !opened.has(d.id);
          return (
            <div key={d.id} className={isClosed ? "mb-1" : "mb-5"}>
              <button
                onClick={() =>
                  setOpened((prev) => {
                    const next = new Set(prev);
                    if (next.has(d.id)) next.delete(d.id);
                    else next.add(d.id);
                    return next;
                  })
                }
                aria-expanded={!isClosed}
                title={d.description || d.name}
                className="flex h-9 w-full items-center gap-2.5 rounded-md px-2.5 text-[13.5px] font-medium text-ink transition hover:bg-hover"
              >
                <ChevronRight className={`h-3 w-3 shrink-0 text-ink-4 transition-transform ${isClosed ? "" : "rotate-90"}`} />
                <Dot tone={d.tone} />
                <span className="flex-1 truncate text-left">{d.name}</span>
              </button>
              {!isClosed && <div className="mt-1 space-y-1">{IN_DIVISION.map((item) => renderItem(item, d.id))}</div>}
            </div>
          );
        })}
        {adding && (
          <input
            autoFocus
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onBlur={createDivision}
            onKeyDown={(e) => {
              if (e.key === "Enter") createDivision();
              if (e.key === "Escape") {
                setNewName("");
                setAdding(false);
              }
            }}
            aria-label="Nombre de la división"
            placeholder="Nombre de la división"
            className="mt-1 h-9 w-full rounded-md border border-line bg-canvas px-2.5 text-[13.5px] text-ink placeholder:text-ink-4 focus:border-line-strong focus:outline-none"
          />
        )}
        {divisions.length === 0 && !adding && (
          <p className="px-2 text-[12px] leading-snug text-ink-4">
            Crea una división por cada línea de negocio: cada una tendrá sus oportunidades, clientes, proyectos y formación.
          </p>
        )}

        <p className="mb-2 mt-9 px-2.5 text-[12px] font-medium text-ink-4">Espacio</p>
        <div className="space-y-1">{SPACE.map((item) => renderItem(item))}</div>
      </nav>

      {/* Pie */}
      <div className="space-y-3.5 border-t border-line-subtle pt-4">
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
