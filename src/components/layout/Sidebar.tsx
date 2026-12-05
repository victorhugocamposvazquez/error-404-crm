"use client";

// Navegación de la app: la división en la que se trabaja va siempre arriba y el menú
// es el mismo en todas las pantallas. En escritorio es la barra lateral; en móvil,
// una barra superior con la división y una barra inferior con las cinco secciones.

import React, { useEffect, useState } from "react";
import {
  Building2,
  ChevronsUpDown,
  Columns3,
  FolderKanban,
  GraduationCap,
  Layers,
  LayoutGrid,
  LogOut,
  MessageSquare,
  Moon,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Sun,
  SunMedium,
  Target,
  Users,
} from "lucide-react";
import { useCrm } from "@/context/CrmContext";
import { ActiveView } from "@/types/crm";
import { MemberAvatar } from "@/components/ui/CalmPrimitives";
import { Theme, applyTheme, currentTheme } from "@/lib/theme";
import { Btn, Dialog, Dot, Menu, Option, cx, iconBtn } from "@/components/ui/kit";
import { OPEN_LEAD_STAGES } from "@/components/ui/status";
import { useChats } from "@/components/chat/useChats";
import { useScope } from "@/components/views/scope";
import { APP_COMMIT, forceAppReload } from "@/components/layout/UpdateBanner";
import { isoDay } from "@/lib/id";
import { AccountSettingsDialog, SettingsTab } from "@/components/layout/AccountSettingsDialog";

function workspaceBadge(name: string | null): string {
  const parts = (name || "Error 404").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "E4";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

type NavItem = {
  id: ActiveView;
  label: string;
  /** Segunda tecla del atajo «G + letra» */
  key: string;
  icon: React.ComponentType<{ className?: string }>;
  /** peso del ancho en la barra inferior del móvil */
  grow?: number;
  /** false: en el móvil no va en la barra inferior, sino en el menú de la cuenta */
  mobile?: false;
};

const MAIN: NavItem[] = [
  { id: "inicio", label: "Hoy", key: "I", icon: SunMedium, grow: 0.8 },
  { id: "prospeccion", label: "Prospección", key: "R", icon: Target, grow: 1.25 },
  { id: "clientes", label: "Empresas", key: "L", icon: Building2, mobile: false },
  { id: "captacion", label: "Oportunidades", key: "C", icon: Columns3, grow: 1.35 },
  { id: "proyectos", label: "Proyectos", key: "P", icon: FolderKanban },
  { id: "mensajes", label: "Chat", key: "M", icon: MessageSquare, grow: 0.8 },
];

const MORE: NavItem[] = [
  { id: "formacion", label: "Formación", key: "F", icon: GraduationCap },
  { id: "catalogo", label: "Catálogo", key: "T", icon: Layers },
  { id: "equipo", label: "Equipo", key: "E", icon: Users },
];

const ALL = "__todas";
const NEW = "__nueva";

function useTheme() {
  const [theme, setTheme] = useState<Theme>("light");
  useEffect(() => setTheme(currentTheme()), []);
  const toggle = () => {
    const next: Theme = theme === "dark" ? "light" : "dark";
    applyTheme(next);
    setTheme(next);
  };
  return {
    toggle,
    label: theme === "dark" ? "Cambiar a tema claro" : "Cambiar a tema oscuro",
    Icon: theme === "dark" ? Sun : Moon,
  };
}

/** Lo pendiente de cada sección dentro de la división en la que se está. */
function useCounts(): Partial<Record<ActiveView, number>> {
  const { leads, tasks, projects, currentUser } = useCrm();
  const unread = useChats().reduce((sum, c) => sum + c.unread, 0);
  const { division, inScope } = useScope();
  const today = isoDay();
  const openLeads = inScope(leads).filter((l) => OPEN_LEAD_STAGES.includes(l.stage));
  const scopedProjects = inScope(projects);
  const projectIds = new Set(scopedProjects.map((p) => p.id));
  const dueLeads = openLeads.filter((l) => l.ownerId === currentUser.id && !!l.nextFollowUp && l.nextFollowUp <= today);
  const dueTasks = tasks.filter(
    (t) =>
      t.status !== "hecho" &&
      t.assigneeId === currentUser.id &&
      !!t.dueDate &&
      t.dueDate <= today &&
      (!division || projectIds.has(t.projectId))
  );
  return {
    inicio: dueLeads.length + dueTasks.length,
    captacion: openLeads.length,
    proyectos: scopedProjects.filter((p) => p.status !== "entregado" && p.status !== "pausado").length,
    mensajes: unread,
  };
}

/** El selector de división: siempre en el mismo sitio, con su nombre y su color. */
function DivisionSwitcher({ compact = false }: { compact?: boolean }) {
  const { divisions, divisionId, activeView, setActiveView, addDivision } = useCrm();
  const { division } = useScope();
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");

  const options: Option<string>[] = [
    ...divisions.map((d) => ({ value: d.id, label: d.name, icon: <Dot tone={d.tone} /> })),
    { value: ALL, label: "Todas las divisiones", icon: <LayoutGrid className="h-3.5 w-3.5 text-ink-3" /> },
    { value: NEW, label: "Nueva división", icon: <Plus className="h-3.5 w-3.5 text-ink-3" /> },
  ];
  const pick = (value: string) => {
    if (value === NEW) setAdding(true);
    else setActiveView(activeView, value === ALL ? null : value);
  };
  const create = () => {
    if (name.trim()) {
      const d = addDivision(name);
      setActiveView(activeView, d.id);
    }
    setName("");
    setAdding(false);
  };

  return (
    <>
      <Menu
        value={divisionId ?? ALL}
        options={options}
        onChange={pick}
        label="División"
        className={cx(
          "flex w-full items-center rounded-xl bg-div-soft text-left text-ink shadow-sm transition hover:shadow-md",
          compact ? "h-11 gap-2.5 pl-1.5 pr-2.5" : "min-h-[60px] gap-3 px-3 py-2.5"
        )}
      >
        <span
          aria-hidden
          className={cx(
            "flex shrink-0 items-center justify-center rounded-[10px] bg-div text-div-on",
            compact ? "h-8 w-8" : "h-9 w-9"
          )}
        >
          {division ? (
            <span className="text-[15px] font-bold">{division.name.slice(0, 1).toUpperCase()}</span>
          ) : (
            <LayoutGrid className="h-4 w-4" />
          )}
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          {/* arriba, en pequeño, qué es; debajo, en grande, cuál */}
          <span className={cx("font-semibold leading-tight text-ink-3", compact ? "text-[11.5px]" : "text-[12.5px]")}>División</span>
          <span className="truncate text-[15.5px] font-bold leading-tight text-div-ink">{division?.name ?? "Todas"}</span>
        </span>
        <ChevronsUpDown className="h-4 w-4 shrink-0 text-div-ink" />
      </Menu>

      <Dialog open={adding} onClose={() => setAdding(false)} label="Nueva división" width={440}>
        <form
          className="min-h-0 flex-1 overflow-y-auto p-5 pb-[max(20px,env(safe-area-inset-bottom))]"
          onSubmit={(e) => {
            e.preventDefault();
            create();
          }}
        >
          <h2 className="text-[17px] font-semibold text-ink">Nueva división</h2>
          <p className="mt-1 text-[14px] text-ink-3">
            Una división es una línea de negocio con sus oportunidades, clientes, proyectos, chat y formación.
          </p>
          <input
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            aria-label="Nombre de la división"
            placeholder="Nombre de la división"
            className="mt-4 h-11 w-full rounded-[10px] bg-hover px-3 text-[15px] text-ink placeholder:text-ink-4 focus:bg-surface focus:outline-none focus:ring-2 focus:ring-line-strong"
          />
          <div className="mt-4 flex justify-end gap-2">
            <Btn variant="outline" onClick={() => setAdding(false)}>
              Cancelar
            </Btn>
            <Btn variant="primary" type="submit" disabled={!name.trim()}>
              Crear división
            </Btn>
          </div>
        </form>
      </Dialog>
    </>
  );
}

/** Barra lateral de escritorio. */
export function Sidebar() {
  const { activeView, setActiveView, setCommandOpen, openCreate, currentUser, divisionId, isRemote, workspaceName, signOut } = useCrm();
  const counts = useCounts();
  const theme = useTheme();
  const [settingsTab, setSettingsTab] = useState<SettingsTab | null>(null);

  const item = (it: NavItem) => {
    const isActive = activeView === it.id;
    const count = counts[it.id] ?? 0;
    return (
      <button
        key={it.id}
        onClick={() => setActiveView(it.id, divisionId)}
        title={`G y después ${it.key}`}
        aria-current={isActive ? "page" : undefined}
        className={cx(
          "flex h-11 w-full items-center gap-3 rounded-[10px] px-3 text-[15px] transition",
          isActive ? "bg-div-soft font-semibold text-div-ink" : "font-medium text-ink-2 hover:bg-hover hover:text-ink"
        )}
      >
        <it.icon className="h-[18px] w-[18px] shrink-0" />
        <span className="flex-1 truncate text-left">{it.label}</span>
        {count > 0 &&
          (it.id === "mensajes" ? (
            <span title="Mensajes sin leer" className="flex h-5 min-w-5 items-center justify-center rounded-full bg-div px-1.5 text-[12px] font-bold tabular-nums text-div-on">
              {count}
            </span>
          ) : (
            <span className={cx("text-[13px] tabular-nums", !isActive && "text-ink-3")}>{count}</span>
          ))}
      </button>
    );
  };

  return (
    <aside className="relative z-20 hidden h-full w-[256px] shrink-0 flex-col gap-4 bg-rail px-3.5 py-5 shadow-card md:flex">
      <button
        type="button"
        onClick={() => setSettingsTab("espacio")}
        title="Cambiar nombre de la empresa o ajustes del espacio"
        className="group flex w-full items-center gap-2.5 rounded-[10px] px-2 py-1.5 text-left transition hover:bg-hover"
      >
        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-btn text-[12px] font-bold text-btn-ink">
          {workspaceBadge(workspaceName)}
        </div>
        <p className="min-w-0 flex-1 truncate text-[15.5px] font-semibold text-ink">
          {workspaceName || "Error 404"}
        </p>
        <Pencil className="h-3.5 w-3.5 shrink-0 text-ink-3 opacity-0 transition group-hover:opacity-100" />
      </button>

      <DivisionSwitcher />

      <div className="flex items-center gap-2">
        <button
          onClick={() => setCommandOpen(true)}
          className="flex h-10 min-w-0 flex-1 items-center gap-2.5 rounded-[10px] bg-canvas px-3 text-[14px] text-ink-3 transition hover:bg-hover hover:text-ink"
        >
          <Search className="h-4 w-4 shrink-0" />
          <span className="flex-1 truncate text-left">Buscar</span>
          <kbd className="font-sans text-[11.5px] text-ink-4">⌘K</kbd>
        </button>
        <button
          type="button"
          onClick={() => openCreate("lead")}
          title="Crear oportunidad, empresa o proyecto (C)"
          className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-[10px] bg-btn px-3 text-[13.5px] font-medium text-btn-ink shadow-sm transition hover:bg-btn-hover"
        >
          <Plus className="h-4 w-4" />
          <span>Nuevo</span>
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto">
        <p className="mb-1.5 px-3 text-[12.5px] font-semibold text-ink-3">Operativa</p>
        <div className="space-y-0.5">{MAIN.map(item)}</div>
        <p className="mb-1.5 mt-6 px-3 text-[12.5px] font-semibold text-ink-3">Espacio</p>
        <div className="space-y-0.5">{MORE.map(item)}</div>
      </nav>

      <div className="space-y-3 border-t border-line-subtle pt-4">
        {!isRemote && (
          <p className="flex items-center gap-2 px-2 text-[12.5px] text-ink-3">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#D97706]" />
            Datos de ejemplo
          </p>
        )}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSettingsTab("perfil")}
            title="Perfil y ajustes de cuenta"
            className="flex min-w-0 flex-1 items-center gap-2.5 rounded-[10px] px-1.5 py-1.5 text-left transition hover:bg-hover"
          >
            <MemberAvatar member={currentUser} size="lg" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[14.5px] font-semibold leading-tight text-ink">{currentUser.name}</p>
              <p className="truncate text-[13px] leading-tight text-ink-3">{currentUser.roleLabel}</p>
            </div>
          </button>
          <button type="button" onClick={theme.toggle} title={theme.label} aria-label={theme.label} className={iconBtn}>
            <theme.Icon className="h-4 w-4" />
          </button>
          {signOut && (
            <button type="button" onClick={signOut} title="Cerrar sesión" aria-label="Cerrar sesión" className={iconBtn}>
              <LogOut className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      <AccountSettingsDialog
        open={settingsTab !== null}
        initialTab={settingsTab ?? "perfil"}
        onClose={() => setSettingsTab(null)}
      />
    </aside>
  );
}

/** Barra superior del móvil: la división, buscar y lo demás. */
export function MobileTopBar() {
  const { setActiveView, setCommandOpen, openCreate, currentUser, divisionId, signOut } = useCrm();
  const theme = useTheme();
  const [settingsTab, setSettingsTab] = useState<SettingsTab | null>(null);

  const options: Option<string>[] = [
    ...[...MAIN.filter((it) => it.mobile === false), ...MORE].map((it) => ({ value: it.id as string, label: it.label, icon: <it.icon className="h-4 w-4 text-ink-3" /> })),
    { value: "perfil", label: "Perfil y contraseña", icon: <Settings className="h-4 w-4 text-ink-3" /> },
    { value: "empresa", label: "Nombre de empresa", icon: <Building2 className="h-4 w-4 text-ink-3" /> },
    { value: "tema", label: theme.label, icon: <theme.Icon className="h-4 w-4 text-ink-3" /> },
    {
      value: "actualizar",
      label: "Actualizar app",
      meta: APP_COMMIT && APP_COMMIT !== "dev" ? APP_COMMIT : undefined,
      icon: <RefreshCw className="h-4 w-4 text-ink-3" />,
    },
    ...(signOut ? [{ value: "salir", label: "Cerrar sesión", icon: <LogOut className="h-4 w-4 text-ink-3" /> }] : []),
  ];
  const pick = (value: string) => {
    if (value === "tema") theme.toggle();
    else if (value === "perfil") setSettingsTab("perfil");
    else if (value === "empresa") setSettingsTab("espacio");
    else if (value === "actualizar") void forceAppReload();
    else if (value === "salir") signOut?.();
    else setActiveView(value as ActiveView, divisionId);
  };

  return (
    <header className="relative z-20 flex shrink-0 items-center gap-2 bg-rail px-3 pb-2.5 pt-[calc(env(safe-area-inset-top)+14px)] shadow-sm md:hidden">
      <div className="min-w-0 flex-1">
        <div className="max-w-[230px]">
          <DivisionSwitcher compact />
        </div>
      </div>
      <button
        type="button"
        onClick={() => openCreate()}
        aria-label="Crear nuevo"
        title="Crear nuevo"
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-btn text-btn-ink shadow-sm transition hover:bg-btn-hover"
      >
        <Plus className="h-[18px] w-[18px]" />
      </button>
      <button
        type="button"
        onClick={() => setCommandOpen(true)}
        aria-label="Buscar"
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-canvas text-ink-2"
      >
        <Search className="h-[18px] w-[18px]" />
      </button>
      <Menu
        value=""
        options={options}
        onChange={pick}
        label="Más"
        align="right"
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full"
      >
        <MemberAvatar member={currentUser} size="lg" />
      </Menu>
      <AccountSettingsDialog
        open={settingsTab !== null}
        initialTab={settingsTab ?? "perfil"}
        onClose={() => setSettingsTab(null)}
      />
    </header>
  );
}

/** Barra inferior del móvil: las cinco secciones, siempre a mano. */
export function MobileTabs() {
  const { activeView, setActiveView, divisionId } = useCrm();
  const counts = useCounts();
  return (
    <nav
      aria-label="Secciones"
      className="relative z-20 flex shrink-0 bg-rail px-1 pb-[max(4px,calc(env(safe-area-inset-bottom)-18px))] pt-0.5 shadow-up md:hidden"
    >
      {MAIN.filter((it) => it.mobile !== false).map((it) => {
        const isActive = activeView === it.id;
        const count = counts[it.id] ?? 0;
        return (
          <button
            key={it.id}
            type="button"
            onClick={() => setActiveView(it.id, divisionId)}
            aria-current={isActive ? "page" : undefined}
            style={{ flexGrow: it.grow ?? 1 }}
            className={cx(
              "flex min-h-[46px] basis-0 flex-col items-center justify-center gap-0.5 rounded-xl text-[12px]",
              isActive ? "font-bold text-div-ink" : "font-semibold text-ink-3"
            )}
          >
            <span className="relative flex">
              <it.icon className="h-5 w-5" />
              {(it.id === "inicio" || it.id === "mensajes") && count > 0 && (
                <span className="absolute -right-3 -top-1.5 min-w-[16px] rounded-full bg-btn px-1 text-center text-[10.5px] font-bold leading-4 text-btn-ink">
                  {count}
                </span>
              )}
            </span>
            {it.label}
          </button>
        );
      })}
    </nav>
  );
}
