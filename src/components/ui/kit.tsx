"use client";

// Piezas compartidas de la interfaz: cabeceras, listas agrupadas con teclado,
// menús de propiedades, página de ficha y campos que guardan al salir.

import React, { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown, ChevronLeft, ChevronRight, Search, X } from "lucide-react";

const InSlideOverContext = createContext(false);

export const cx = (...parts: (string | false | null | undefined)[]) =>
  parts.filter(Boolean).join(" ");

/* ── Teclado ─────────────────────────────────────────────────────────────── */

const TEXT_TAGS = ["INPUT", "TEXTAREA", "SELECT"];

/** true si un atajo de una sola tecla NO debe actuar: se está escribiendo o hay una capa abierta. */
export function keysBlocked(e: KeyboardEvent): boolean {
  if (e.metaKey || e.ctrlKey || e.altKey) return true;
  if (document.body.dataset.overlay) return true;
  const el = e.target as HTMLElement | null;
  return !!el && (el.isContentEditable || TEXT_TAGS.includes(el.tagName));
}

/** Lo que hay abierto encima de la página, en el orden en que se abrió. */
const overlayStack: symbol[] = [];

/**
 * Avisa al resto de la app de que hay un menú, diálogo o ventana lateral abierto.
 * Devuelve si este es el que está encima de todos: Esc solo cierra ese, no lo que tiene debajo.
 */
export function useOverlay(open: boolean): () => boolean {
  const id = useRef(Symbol("overlay"));
  useEffect(() => {
    if (!open) return;
    const me = id.current;
    overlayStack.push(me);
    document.body.dataset.overlay = String(Number(document.body.dataset.overlay || 0) + 1);
    return () => {
      const at = overlayStack.lastIndexOf(me);
      if (at >= 0) overlayStack.splice(at, 1);
      const left = Number(document.body.dataset.overlay || 1) - 1;
      if (left > 0) document.body.dataset.overlay = String(left);
      else delete document.body.dataset.overlay;
    };
  }, [open]);
  return useCallback(() => overlayStack[overlayStack.length - 1] === id.current, []);
}

/* ── Botones y pequeñas piezas ───────────────────────────────────────────── */

const BTN = {
  primary: "bg-btn text-btn-ink hover:bg-btn-hover",
  /** llamar, confirmar: la acción que hace avanzar el trabajo */
  action: "bg-action text-action-ink hover:bg-action-hover",
  outline: "bg-surface text-ink shadow-sm hover:bg-hover hover:shadow-md",
  ghost: "text-ink-2 hover:bg-hover hover:text-ink",
  danger: "text-ink-2 hover:bg-danger-soft hover:text-danger",
};

export function Btn({
  variant = "ghost",
  kbd,
  className,
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof BTN; kbd?: string }) {
  return (
    <button
      type="button"
      {...props}
      className={cx(
        "inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-[10px] px-4 text-[14px] font-semibold transition disabled:cursor-not-allowed disabled:opacity-50",
        BTN[variant],
        className
      )}
    >
      {children}
      {kbd && <Kbd inverse={variant === "primary"}>{kbd}</Kbd>}
    </button>
  );
}

export function Kbd({ children, inverse }: { children: React.ReactNode; inverse?: boolean }) {
  return (
    <kbd
      className={cx(
        "hidden rounded px-1.5 font-sans text-[10.5px] leading-[1.5] md:inline",
        inverse ? "bg-btn-ink/15 text-btn-ink/80" : "bg-hover text-ink-3"
      )}
    >
      {children}
    </kbd>
  );
}

export const iconBtn =
  "flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] text-ink-2 transition hover:bg-hover hover:text-ink";

/**
 * Pestañas. En el móvil van siempre en una línea: si no caben se deslizan con el dedo, y la fila
 * llega hasta el borde de la pantalla para que se vea que sigue. `bleed` es el margen del sitio
 * donde están (el de la página por defecto) y es lo que la fila se sale para llegar a ese borde.
 */
export function Tabs<T extends string>({
  value,
  onChange,
  options,
  bleed = "max-md:-mx-4 max-md:px-4",
  label = "Ver",
  collapse = true,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string; count?: number }[];
  bleed?: string;
  /** nombre accesible del desplegable del móvil */
  label?: string;
  /** en el móvil, un desplegable con la elegida en vez de la fila de pestañas */
  collapse?: boolean;
}) {
  const current = options.find((o) => o.value === value) ?? options[0];
  return (
    <>
      {collapse && (
        <div className="md:hidden">
          <Menu
            value={value}
            onChange={onChange}
            label={label}
            align="right"
            options={options.map((o) => ({ value: o.value, label: o.label, meta: o.count?.toLocaleString("es-ES") }))}
            className="flex h-10 items-center gap-2 whitespace-nowrap rounded-[10px] bg-surface pl-3.5 pr-2.5 text-[14px] font-semibold text-ink shadow-sm transition active:shadow-md"
          >
            {current.label}
            {current.count !== undefined && <span className="font-normal tabular-nums text-ink-3">{current.count.toLocaleString("es-ES")}</span>}
            <ChevronDown className="h-4 w-4 text-ink-3" />
          </Menu>
        </div>
      )}
    <div className={cx(collapse && "max-md:hidden", "flex items-center gap-1 max-md:-my-1 max-md:overflow-x-auto max-md:py-1 max-md:[scrollbar-width:none] md:flex-wrap md:gap-1.5", bleed)}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          aria-pressed={o.value === value}
          className={cx(
            "flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-3 text-[13.5px] transition md:px-3.5",
            o.value === value
              ? "bg-btn font-semibold text-btn-ink shadow-sm"
              : "bg-surface font-medium text-ink-2 shadow-sm hover:text-ink hover:shadow-md"
          )}
        >
          {o.label}
          {o.count !== undefined && <span className={cx("tabular-nums", o.value === value ? "opacity-80" : "text-ink-3")}>{o.count.toLocaleString("es-ES")}</span>}
        </button>
      ))}
    </div>
    </>
  );
}

/**
 * Cabecera de vista: la división en la que se está, el título, las acciones y, debajo, las pestañas.
 * En el móvil ocupa lo justo: la división ya se lee en la barra de arriba, así que no se repite; las
 * acciones van en la línea del título, y si hay buscador (`search`) este y los botones comparten la
 * línea siguiente, el buscador con todo el ancho que sobra.
 */
export function ViewHeader({
  title,
  scope,
  left,
  leftBelow = false,
  search,
  children,
}: {
  title: string;
  /** división en la que se está (o «Todas las divisiones»); las vistas del espacio no la pasan */
  scope?: string;
  left?: React.ReactNode;
  /** las pestañas van debajo también en el móvil (cuando son pocas y no se pliegan) */
  leftBelow?: boolean;
  /** el filtro de texto de la lista (`FilterInput`) */
  search?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <header className="shrink-0 px-4 pb-3 pt-3 md:px-8 md:pb-4 md:pt-7">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 md:items-end md:gap-3">
        <div className="min-w-0 flex-auto sm:flex-1 sm:basis-[220px]">
          {scope && (
            <p className="mb-1 hidden items-center gap-2 text-[13.5px] font-semibold text-div-ink md:flex">
              <span aria-hidden className="h-2.5 w-2.5 shrink-0 rounded-full bg-div" />
              {scope}
            </p>
          )}
          {/* en el móvil la línea del título mide lo que un botón: no baila si a su lado aparecen acciones */}
          <h1 className="text-[26px] font-semibold leading-10 tracking-[-0.02em] text-ink md:text-[30px] md:leading-tight">{title}</h1>
        </div>
        {/* en el móvil las pestañas son un desplegable y caben al lado del título */}
        {left && !leftBelow && <div className="ml-auto shrink-0 md:hidden">{left}</div>}
        {(search || children) && (
          <div className={cx("ml-auto flex min-w-0 items-center gap-2 sm:flex-wrap", !!search && "max-sm:basis-full")}>
            {search}
            {children}
          </div>
        )}
      </div>
      {left && <div className={cx("mt-3 md:mt-4", !leftBelow && "max-md:hidden")}>{left}</div>}
    </header>
  );
}

/** Filtro de texto de una lista. La tecla «/» lo enfoca. */
export function FilterInput({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
}) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "/" && !keysBlocked(e)) {
        e.preventDefault();
        ref.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  return (
    <label className="flex h-10 w-full min-w-0 items-center gap-2 rounded-[10px] bg-surface px-3 text-ink-3 shadow-sm transition focus-within:shadow-md sm:w-[240px]">
      <Search className="h-3.5 w-3.5 shrink-0" />
      <input
        ref={ref}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => e.key === "Escape" && (e.target as HTMLInputElement).blur()}
        placeholder={placeholder}
        aria-label={placeholder}
        className="w-full min-w-0 bg-transparent text-[14px] text-ink placeholder:text-ink-4 focus:outline-none"
      />
      <Kbd>/</Kbd>
    </label>
  );
}

export function Empty({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-4 px-6 py-20 text-center text-[15px] leading-relaxed text-ink-3">
      <p className="max-w-[380px]">{children}</p>
      {action}
    </div>
  );
}

/* ── Estado: anillo, punto y barras de prioridad ─────────────────────────── */

export type Tone = "muted" | "info" | "violet" | "warn" | "ok" | "danger";

const TONE: Record<Tone, string> = {
  muted: "var(--ink-4)",
  info: "var(--info)",
  violet: "var(--violet)",
  warn: "var(--warn)",
  ok: "var(--ok)",
  danger: "var(--danger)",
};

export interface RingSpec {
  /** 0–1: cuánto se ha avanzado */
  fraction?: number;
  tone: Tone;
  state?: "done" | "off";
}

/** Anillo que se llena según avanza el estado; completo con ✓ y descartado con ✕. */
export function StatusRing({ fraction = 0, tone, state }: RingSpec) {
  const circ = 2 * Math.PI * 1.6;
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden className="shrink-0" style={{ color: TONE[tone] }}>
      {state === "done" ? (
        <>
          <circle cx="7" cy="7" r="6" fill="currentColor" />
          <path d="M4.4 7.2l1.8 1.8 3.4-3.8" fill="none" stroke="var(--canvas)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </>
      ) : state === "off" ? (
        <>
          <circle cx="7" cy="7" r="6" fill="currentColor" opacity="0.6" />
          <path d="M5 5l4 4M9 5l-4 4" stroke="var(--canvas)" strokeWidth="1.4" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="7" cy="7" r="5.25" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray={fraction === 0 ? "1.7 1.6" : undefined} />
          {fraction > 0 && (
            <circle cx="7" cy="7" r="1.6" fill="none" stroke="currentColor" strokeWidth="3.2" strokeDasharray={`${fraction * circ} ${circ}`} transform="rotate(-90 7 7)" />
          )}
        </>
      )}
    </svg>
  );
}

export function Dot({ tone }: { tone: Tone }) {
  return <span aria-hidden className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: TONE[tone] }} />;
}

export function PriorityBars({ level }: { level: 1 | 2 | 3 }) {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden className="shrink-0 text-ink-2">
      {[0, 1, 2].map((i) => (
        <rect key={i} x={2 + i * 4} y={10 - i * 3} width="2.4" height={2 + i * 3} rx="0.8" fill="currentColor" opacity={i < level ? 1 : 0.25} />
      ))}
    </svg>
  );
}

/* ── Menú de propiedad ───────────────────────────────────────────────────── */

export interface Option<T extends string> {
  value: T;
  label: string;
  icon?: React.ReactNode;
  /** dato a la derecha de la opción, p. ej. cuántas hay */
  meta?: string;
}

export const propBtn =
  "flex h-9 w-full min-w-0 items-center gap-2.5 rounded-lg px-2.5 text-left text-[14px] text-ink transition max-md:bg-hover/65 md:px-2 md:hover:bg-hover";

/** Botón que abre una lista de opciones. Flechas, Intro o el número de la opción para elegir. */
export function Menu<T extends string>({
  value,
  options,
  onChange,
  label,
  children,
  className = propBtn,
  align = "left",
}: {
  value: T | "";
  options: Option<T>[];
  onChange: (v: T) => void;
  /** nombre accesible del botón, p. ej. «Etapa» */
  label: string;
  children: React.ReactNode;
  className?: string;
  align?: "left" | "right";
}) {
  const [open, setOpen] = useState(false);
  const [idx, setIdx] = useState(0);
  const idxRef = useRef(0);
  const box = useRef<HTMLDivElement>(null);
  useOverlay(open);

  const move = (i: number) => {
    idxRef.current = i;
    setIdx(i);
  };

  useEffect(() => {
    if (!open) return;
    move(Math.max(0, options.findIndex((o) => o.value === value)));
    const pick = (o: Option<T> | undefined) => {
      if (!o) return;
      setOpen(false);
      if (o.value !== value) onChange(o.value);
    };
    const onDown = (e: MouseEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      const n = options.length;
      if (e.key === "Escape") setOpen(false);
      else if (e.key === "ArrowDown") move((idxRef.current + 1) % n);
      else if (e.key === "ArrowUp") move((idxRef.current - 1 + n) % n);
      else if (e.key === "Enter") pick(options[idxRef.current]);
      else if (/^[1-9]$/.test(e.key)) pick(options[Number(e.key) - 1]);
      else return;
      e.preventDefault();
      e.stopPropagation();
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  return (
    <div ref={box} className="relative min-w-0" onClick={(e) => e.stopPropagation()}>
      <button
        type="button"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        title={label}
        onClick={() => setOpen((o) => !o)}
        className={className}
      >
        {children}
      </button>
      {open && (
        <div
          role="listbox"
          aria-label={label}
          className={cx(
            "absolute z-40 mt-1.5 max-h-[360px] min-w-[236px] overflow-y-auto rounded-xl bg-surface p-1.5 shadow-pop",
            align === "right" ? "right-0" : "left-0"
          )}
        >
          {options.map((o, i) => (
            <button
              key={o.value}
              type="button"
              role="option"
              aria-selected={o.value === value}
              onMouseEnter={() => move(i)}
              onClick={() => {
                setOpen(false);
                if (o.value !== value) onChange(o.value);
              }}
              className={cx(
                "flex h-10 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-[14px]",
                i === idx ? "bg-hover text-ink" : "text-ink-2"
              )}
            >
              {o.icon}
              <span className="flex-1 truncate">{o.label}</span>
              {o.meta && <span className="tabular-nums text-ink-3">{o.meta}</span>}
              {o.value === value && <Check className="h-3.5 w-3.5 text-ink-3" />}
              {i < 9 && <span className="hidden w-3 text-right text-[11px] tabular-nums text-ink-4 md:inline">{i + 1}</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** Selector desplegable del sistema de diseño (sustituye al select nativo del navegador). */
export function SelectMenu<T extends string>({
  value,
  options,
  onChange,
  label,
  placeholder = "Seleccionar",
  prefix,
  size = "sm",
  fullWidth = false,
  align = "left",
  className,
}: {
  value: T | "";
  options: Option<T>[];
  onChange: (v: T) => void;
  label: string;
  placeholder?: string;
  prefix?: string;
  size?: "sm" | "md";
  fullWidth?: boolean;
  align?: "left" | "right";
  className?: string;
}) {
  const current = options.find((o) => o.value === value);
  return (
    <Menu
      value={value}
      options={options}
      onChange={onChange}
      label={label}
      align={align}
      className={cx(
        "inline-flex items-center justify-between gap-2.5 rounded-[10px] bg-surface px-3.5 text-left font-medium text-ink shadow-sm transition hover:bg-hover hover:shadow-md focus:outline-none focus:ring-2 focus:ring-line-strong",
        size === "md" ? "h-10 text-[14px]" : "h-9 text-[13.5px]",
        fullWidth && "w-full",
        className
      )}
    >
      <span className="flex min-w-0 items-center gap-2 truncate">
        {current?.icon}
        {prefix && <span className="text-ink-3">{prefix}</span>}
        <span className={cx("truncate", !current && "text-ink-3")}>{current?.label ?? placeholder}</span>
      </span>
      <ChevronDown className="h-4 w-4 shrink-0 text-ink-3" />
    </Menu>
  );
}

/* ── Lista agrupada con teclado ──────────────────────────────────────────── */

export interface Group<T> {
  key: string;
  label: string;
  icon?: React.ReactNode;
  /** dato secundario de la cabecera, p. ej. la suma de importes */
  meta?: string;
  items: T[];
}

/** Lista de filas de una línea, agrupadas. J/K o flechas para moverse, Intro para abrir. */
export function GroupedList<T extends { id: string }>({
  groups,
  row,
  onOpen,
  empty,
}: {
  groups: Group<T>[];
  row: (item: T) => React.ReactNode;
  onOpen: (item: T) => void;
  empty: React.ReactNode;
}) {
  const [closed, setClosed] = useState<Set<string>>(new Set());
  const [focus, setFocus] = useState<string | null>(null);
  const visible = groups.filter((g) => g.items.length > 0);
  const flat = visible.flatMap((g) => (closed.has(g.key) ? [] : g.items));
  const live = useRef({ flat, focus, onOpen });
  useEffect(() => {
    live.current = { flat, focus, onOpen };
  });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (keysBlocked(e)) return;
      const { flat: list, focus: current, onOpen: open } = live.current;
      if (!list.length) return;
      const i = list.findIndex((x) => x.id === current);
      let next: T | undefined;
      if (e.key === "j" || e.key === "ArrowDown") next = list[Math.min(list.length - 1, i + 1)];
      else if (e.key === "k" || e.key === "ArrowUp") next = list[Math.max(0, i - 1)];
      else if (e.key === "Enter" && i >= 0) {
        e.preventDefault();
        open(list[i]);
        return;
      } else return;
      e.preventDefault();
      if (next) {
        setFocus(next.id);
        document.getElementById(`row-${next.id}`)?.scrollIntoView({ block: "nearest" });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (!visible.length) return <>{empty}</>;

  return (
    <div className="px-4 pb-6 md:min-h-0 md:flex-1 md:overflow-y-auto md:px-8 md:pb-8">
      <div className="overflow-hidden rounded-2xl bg-surface shadow-card">
      {visible.map((g) => {
        const isClosed = closed.has(g.key);
        return (
          <section key={g.key} aria-label={g.label}>
            <button
              type="button"
              aria-expanded={!isClosed}
              onClick={() =>
                setClosed((prev) => {
                  const next = new Set(prev);
                  if (next.has(g.key)) next.delete(g.key);
                  else next.add(g.key);
                  return next;
                })
              }
              className="flex h-11 w-full items-center gap-2.5 border-b border-line-subtle bg-surface px-4 text-left text-[13px] font-semibold text-ink-2 md:px-5"
            >
              <ChevronRight className={cx("h-3 w-3 text-ink-4 transition-transform", !isClosed && "rotate-90")} />
              {g.icon}
              <span>{g.label}</span>
              <span className="font-normal tabular-nums text-ink-4">{g.items.length}</span>
              {g.meta && <span className="ml-auto font-normal tabular-nums text-ink-3">{g.meta}</span>}
            </button>
            {!isClosed &&
              g.items.map((item) => (
                <div
                  key={item.id}
                  id={`row-${item.id}`}
                  role="link"
                  tabIndex={-1}
                  data-on={focus === item.id}
                  onClick={() => onOpen(item)}
                  onMouseEnter={() => setFocus(item.id)}
                  className="flex min-h-[56px] cursor-pointer items-center gap-3 border-b border-line-subtle px-4 text-[14.5px] data-[on=true]:bg-hover md:gap-4 md:px-5"
                >
                  {row(item)}
                </div>
              ))}
          </section>
        );
      })}
      </div>
    </div>
  );
}

/* ── Página de ficha ─────────────────────────────────────────────────────── */

/** Ficha a página completa: contenido a la izquierda y propiedades a la derecha. Esc vuelve. */
export function DetailPage({
  crumbs,
  onBack,
  actions,
  aside,
  children,
}: {
  crumbs: string[];
  onBack: () => void;
  actions?: React.ReactNode;
  aside: React.ReactNode;
  children: React.ReactNode;
}) {
  const inSlideOver = useContext(InSlideOverContext);
  const back = useRef(onBack);
  useEffect(() => {
    back.current = onBack;
  });
  useEffect(() => {
    if (inSlideOver) return; // SlideOver ya gestiona Escape
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || document.body.dataset.overlay) return;
      const el = e.target as HTMLElement;
      if (TEXT_TAGS.includes(el.tagName)) el.blur();
      else back.current();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [inSlideOver]);

  return (
    <div className="@container flex min-h-0 flex-1 flex-col bg-canvas">
      <header className="relative z-10 flex h-[60px] shrink-0 items-center gap-1 bg-surface px-3 shadow-sm md:gap-2 md:px-5">
        <button
          type="button"
          onClick={onBack}
          title={inSlideOver ? "Cerrar panel (Esc)" : "Volver (Esc)"}
          aria-label={inSlideOver ? "Cerrar" : "Volver"}
          className={iconBtn}
        >
          {inSlideOver ? <X className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>
        {/* según el ancho de la ficha (la ventana lateral es estrecha también en escritorio): si no
            cabe la ruta entera se queda el nombre de lo que se abre, y las acciones nunca se salen */}
        <nav aria-label="Ruta" className="flex min-w-0 flex-1 items-center gap-2 text-[14px]">
          {crumbs.map((c, i) => (
            <React.Fragment key={i}>
              {i > 0 && <ChevronRight className="hidden h-3 w-3 shrink-0 text-ink-4 @2xl:block" />}
              {i === crumbs.length - 1 ? (
                <span className="truncate font-medium text-ink">{c}</span>
              ) : (
                <button type="button" onClick={onBack} className="hidden shrink-0 text-ink-3 hover:text-ink @2xl:block">
                  {c}
                </button>
              )}
            </React.Fragment>
          ))}
        </nav>
        <div className="flex shrink-0 items-center gap-1.5">{actions}</div>
      </header>
      <div
        className={cx(
          "flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-y-contain",
          !inSlideOver && "lg:flex-row lg:overflow-hidden"
        )}
      >
        <div className={cx("min-w-0 shrink-0 lg:shrink lg:flex-1", !inSlideOver && "lg:overflow-y-auto")}>
          <div className={cx("mx-auto w-full max-w-[880px]", inSlideOver ? "p-4 md:p-6" : "p-4 md:p-8")}>
            <div className={cx("rounded-2xl bg-surface shadow-card", inSlideOver ? "px-5 py-5 md:px-7 md:py-7" : "px-5 py-6 md:px-9 md:py-9")}>
              {children}
            </div>
          </div>
        </div>
        <aside
          aria-label="Propiedades"
          className={cx(
            "w-full shrink-0 space-y-2 bg-surface shadow-card",
            inSlideOver
              ? "mx-auto mb-6 max-w-[880px] rounded-2xl px-5 py-5 md:mx-6 md:w-auto md:px-6"
              : "px-4 py-6 lg:w-[340px] lg:overflow-y-auto lg:px-6 lg:py-8"
          )}
        >
          {aside}
        </aside>
      </div>
    </div>
  );
}

export function Prop({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-9 items-center gap-2">
      <span className="w-[104px] shrink-0 pl-2 text-[13.5px] text-ink-3">{label}</span>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

export function PropDivider() {
  return <div className="!my-6 border-t border-line-subtle" />;
}

export function Section({
  title,
  meta,
  action,
  children,
}: {
  title: string;
  meta?: React.ReactNode;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="mt-8 md:mt-12">
      <div className="mb-3 flex h-10 items-center gap-2.5 border-b border-line-subtle md:mb-5">
        <h2 className="text-[15px] font-semibold text-ink">{title}</h2>
        {meta !== undefined && <span className="text-[12.5px] tabular-nums text-ink-4">{meta}</span>}
        <div className="ml-auto flex items-center gap-1">{action}</div>
      </div>
      {children}
    </section>
  );
}

/* ── Campos que guardan al salir ─────────────────────────────────────────── */

const quietBase =
  "w-full rounded-lg text-ink placeholder:text-ink-4 transition focus:bg-surface focus:shadow-md focus:ring-2 focus:ring-line-strong focus:outline-none";

/** Campo de una línea. Guarda al salir o con Intro; Esc deshace. Para fechas, `DateField` (ui/dates). */
export function Field({
  value,
  onCommit,
  label,
  type = "text",
  placeholder,
  className,
  display,
  tinted = false,
}: {
  value: string;
  onCommit: (v: string) => void;
  /** nombre accesible */
  label: string;
  type?: "text" | "number" | "email" | "tel";
  placeholder?: string;
  className?: string;
  /** cómo se enseña el valor mientras no se edita, p. ej. «4.200 €» */
  display?: (v: string) => string;
  /** fondo suave siempre visible (útil cuando convive con datos de solo lectura) */
  tinted?: boolean;
}) {
  const [v, setV] = useState(value);
  const [editing, setEditing] = useState(false);
  useEffect(() => setV(value), [value]);
  const shown = display && !editing;
  return (
    <input
      aria-label={label}
      type={shown ? "text" : type}
      value={shown ? display(v) : v}
      placeholder={placeholder}
      onFocus={() => setEditing(true)}
      onChange={(e) => setV(e.target.value)}
      onBlur={() => {
        setEditing(false);
        if (v !== value) onCommit(v);
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter") (e.target as HTMLInputElement).blur();
        if (e.key === "Escape") setV(value);
      }}
      className={cx(
        quietBase,
        tinted
          ? "bg-hover/55 px-2.5 hover:bg-hover"
          : "max-md:bg-hover/65 max-md:px-2.5 md:bg-transparent md:px-2 md:hover:bg-hover",
        "h-9 text-[14px]",
        className
      )}
    />
  );
}

/** Texto largo que crece con el contenido y guarda al salir. */
export function Area({
  value,
  onCommit,
  label,
  placeholder,
  className,
  oneLine = false,
}: {
  value: string;
  onCommit: (v: string) => void;
  label: string;
  placeholder?: string;
  className?: string;
  /** para títulos: una línea que salta a la siguiente si no cabe; Intro guarda */
  oneLine?: boolean;
}) {
  const [v, setV] = useState(value);
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => setV(value), [value]);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight + 2}px`;
  }, [v]);
  return (
    <textarea
      ref={ref}
      aria-label={label}
      rows={oneLine ? 1 : 2}
      value={v}
      placeholder={placeholder}
      onChange={(e) => setV(oneLine ? e.target.value.replace(/\n/g, " ") : e.target.value)}
      onBlur={() => v !== value && onCommit(v)}
      onKeyDown={(e) => {
        if (oneLine && e.key === "Enter") {
          e.preventDefault();
          (e.target as HTMLTextAreaElement).blur();
        }
      }}
      className={cx(
        quietBase,
        oneLine
          ? "bg-transparent px-2 hover:bg-hover"
          : "max-md:bg-hover/60 max-md:px-2.5 md:bg-transparent md:px-2 md:hover:bg-hover",
        "resize-none py-2 text-[15px] leading-[1.6] text-ink-2",
        className
      )}
    />
  );
}

/* ── Diálogo ─────────────────────────────────────────────────────────────── */

export function Dialog({
  open,
  onClose,
  label,
  width = 620,
  children,
}: {
  open: boolean;
  onClose: () => void;
  label: string;
  width?: number;
  children: React.ReactNode;
}) {
  const isTop = useOverlay(open);
  const close = useRef(onClose);
  const [vpBox, setVpBox] = useState<{ top: number; height: number } | null>(null);
  useEffect(() => {
    close.current = onClose;
  });
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      // Un menú abierto dentro del diálogo se cierra antes que el diálogo.
      if (e.key === "Escape" && isTop()) close.current();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, isTop]);

  // En iOS Safari/PWA, 100dvh no siempre se encoge al abrir el teclado virtual:
  // seguimos visualViewport en pantallas estrechas para que la barra inferior del diálogo no quede tapada.
  useEffect(() => {
    if (!open || typeof window === "undefined" || !window.visualViewport) return;
    const vv = window.visualViewport;
    const sync = () => {
      if (window.innerWidth >= 640) {
        setVpBox(null);
        return;
      }
      setVpBox({ top: Math.round(vv.offsetTop), height: Math.round(vv.height) });
    };
    sync();
    vv.addEventListener("resize", sync);
    vv.addEventListener("scroll", sync);
    window.addEventListener("resize", sync);
    return () => {
      vv.removeEventListener("resize", sync);
      vv.removeEventListener("scroll", sync);
      window.removeEventListener("resize", sync);
      setVpBox(null);
    };
  }, [open]);

  if (!open || typeof document === "undefined") return null;
  return createPortal(
    <div
      className="fixed inset-x-0 top-0 z-50 flex h-dvh items-end justify-center bg-scrim p-0 sm:inset-0 sm:h-auto sm:items-center sm:p-4"
      style={vpBox ? { top: vpBox.top, height: vpBox.height } : undefined}
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={label}
        className="flex w-full flex-col overflow-hidden rounded-t-2xl bg-surface shadow-pop sm:rounded-2xl"
        style={{
          maxWidth: width,
          maxHeight: vpBox ? `${Math.round(vpBox.height * 0.9)}px` : "88dvh",
        }}
      >
        {children}
      </div>
    </div>,
    document.body
  );
}


/* ── Panel lateral deslizante (derecha → izquierda, ~50% pantalla) ───────── */

export function SlideOver({
  open,
  onClose,
  label,
  children,
}: {
  open: boolean;
  onClose: () => void;
  label: string;
  children: React.ReactNode;
}) {
  const isTop = useOverlay(open);
  const [rendered, setRendered] = useState(open);
  const [visible, setVisible] = useState(false);
  const closeRef = useRef(onClose);

  useEffect(() => {
    closeRef.current = onClose;
  });

  useEffect(() => {
    if (open) {
      setRendered(true);
      let raf2 = 0;
      const raf1 = requestAnimationFrame(() => {
        raf2 = requestAnimationFrame(() => setVisible(true));
      });
      return () => {
        cancelAnimationFrame(raf1);
        cancelAnimationFrame(raf2);
      };
    } else {
      setVisible(false);
      const timer = setTimeout(() => setRendered(false), 240);
      return () => clearTimeout(timer);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      // Con un menú, un diálogo o un calendario abierto encima, Esc es para eso, no para la ventana.
      if (e.key !== "Escape" || !isTop()) return;
      const el = e.target as HTMLElement | null;
      if (el && TEXT_TAGS.includes(el.tagName)) el.blur();
      else closeRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, isTop]);

  if (!rendered || typeof document === "undefined") return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={label}
      className="fixed inset-0 z-[60] overflow-hidden"
    >
      {/* Fondo semitransparente que mantiene visible el contenido detrás sin desplazarlo */}
      <div
        aria-hidden
        onClick={onClose}
        className={cx(
          "fixed inset-0 bg-scrim backdrop-blur-[1.5px] transition-opacity duration-200 ease-out",
          visible ? "opacity-100" : "opacity-0"
        )}
      />

      {/* Ventana lateral flotante (derecha → izquierda, ~50% de pantalla en escritorio) */}
      <div
        className={cx(
          "fixed bottom-0 right-0 top-0 z-10 flex h-dvh w-full flex-col bg-canvas shadow-pop transition-transform duration-200 ease-out md:w-[56vw] lg:w-[50vw] lg:min-w-[540px] lg:max-w-[840px]",
          visible ? "translate-x-0" : "translate-x-full"
        )}
      >
        <InSlideOverContext.Provider value={true}>
          {children}
        </InSlideOverContext.Provider>
      </div>
    </div>,
    document.body
  );
}

/* ── Paginación numerada ─────────────────────────────────────────────────── */

function buildPageNumbers(current: number, total: number): (number | "dots")[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages: (number | "dots")[] = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);

  if (start > 2) pages.push("dots");
  for (let p = start; p <= end; p++) pages.push(p);
  if (end < total - 1) pages.push("dots");

  pages.push(total);
  return pages;
}

export function Pagination({
  page,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
  loading = false,
}: {
  page: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (nextPage: number) => void;
  loading?: boolean;
}) {
  if (totalItems === 0 || totalPages <= 1) return null;

  const from = (page - 1) * pageSize + 1;
  const to = Math.min(totalItems, page * pageSize);
  const pages = buildPageNumbers(page, totalPages);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line-subtle bg-surface px-4 py-3 text-[13.5px] md:px-5">
      <p className="tabular-nums text-ink-3">
        Mostrando <span className="font-semibold text-ink">{from.toLocaleString("es-ES")}–{to.toLocaleString("es-ES")}</span> de{" "}
        <span className="font-semibold text-ink">{totalItems.toLocaleString("es-ES")}</span> · Página{" "}
        <span className="font-semibold text-ink">{page}</span> de{" "}
        <span className="font-semibold text-ink">{totalPages.toLocaleString("es-ES")}</span>
      </p>

      <nav aria-label="Paginación" className="flex items-center gap-1">
        <button
          type="button"
          disabled={loading || page <= 1}
          onClick={() => onPageChange(page - 1)}
          aria-label="Página anterior"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-2 transition hover:bg-hover hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        {pages.map((p, idx) =>
          p === "dots" ? (
            <span key={`dots-${idx}`} className="px-1.5 text-ink-4">
              …
            </span>
          ) : (
            <button
              key={p}
              type="button"
              disabled={loading}
              onClick={() => onPageChange(p)}
              aria-current={p === page ? "page" : undefined}
              className={cx(
                "inline-flex h-8 min-w-8 items-center justify-center rounded-lg px-2 text-[13.5px] font-medium tabular-nums transition",
                p === page
                  ? "bg-btn font-semibold text-btn-ink shadow-sm"
                  : "text-ink-2 hover:bg-hover hover:text-ink"
              )}
            >
              {p}
            </button>
          )
        )}

        <button
          type="button"
          disabled={loading || page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          aria-label="Página siguiente"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-2 transition hover:bg-hover hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </nav>
    </div>
  );
}
