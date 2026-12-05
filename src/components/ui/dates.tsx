"use client";

// Fechas con calendario propio, igual en todos los navegadores y en el móvil:
// el mes entero a la vista, de lunes a domingo, con hoy marcado y atajos para lo habitual.

import React, { useEffect, useRef, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { WEEKDAYS, dayLabel, dayOf, monthGrid, monthLabel, shiftMonth } from "@/lib/calendar";
import { isoDay } from "@/lib/id";
import { cx } from "@/components/ui/kit";
import { Popover } from "@/components/ui/Popover";

const isDay = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v);
const longDay = (day: string) => {
  const [y, m, d] = day.split("-").map(Number);
  return new Intl.DateTimeFormat("es-ES", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date(y, m - 1, d));
};
const shift = (day: string, days: number) => {
  const [y, m, d] = day.split("-").map(Number);
  return dayOf(new Date(y, m - 1, d + days));
};

/** Un mes a la vista. Flechas para moverse por los días, Intro para elegir. */
export function Calendar({ value, onPick, min }: { value: string; onPick: (day: string) => void; /** primer día que se puede elegir */ min?: string }) {
  const today = isoDay();
  const start = isDay(value) ? value : min && min > today ? min : today;
  const [cursor, setCursor] = useState(start);
  const [view, setView] = useState({ year: Number(start.slice(0, 4)), month: Number(start.slice(5, 7)) - 1 });
  const grid = useRef<HTMLDivElement>(null);
  const moved = useRef(false);

  // Si la fecha cambia desde fuera (un atajo), el calendario la sigue.
  useEffect(() => {
    if (!isDay(value)) return;
    setCursor(value);
    setView({ year: Number(value.slice(0, 4)), month: Number(value.slice(5, 7)) - 1 });
  }, [value]);

  // Al moverse con el teclado, el foco acompaña al día.
  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    grid.current?.querySelector<HTMLButtonElement>(`[data-day="${cursor}"]`)?.focus();
  }, [cursor]);

  const go = (day: string) => {
    if (min && day < min) return;
    moved.current = true;
    setCursor(day);
    setView({ year: Number(day.slice(0, 4)), month: Number(day.slice(5, 7)) - 1 });
  };
  const onKey = (e: React.KeyboardEvent) => {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
    if (!step) return;
    e.preventDefault();
    e.stopPropagation();
    go(shift(cursor, step));
  };
  const page = (delta: number) => setView((v) => shiftMonth(v.year, v.month, delta));
  const nav = "flex h-9 w-9 items-center justify-center rounded-full text-ink-2 transition hover:bg-hover hover:text-ink";
  const month = `${view.year}-${String(view.month + 1).padStart(2, "0")}`;
  // El día con el que entra el tabulador: el del cursor si se ve; si no, el primero del mes.
  const tabStop = cursor.startsWith(month) ? cursor : `${month}-01`;

  return (
    <div className="select-none p-3">
      <div className="flex items-center gap-1 pb-2">
        <p aria-live="polite" className="flex-1 pl-2 text-[15px] font-semibold text-ink">
          {monthLabel(view.year, view.month)}
        </p>
        <button type="button" onClick={() => page(-1)} aria-label="Mes anterior" className={nav}>
          <ChevronLeft className="h-4 w-4" />
        </button>
        <button type="button" onClick={() => page(1)} aria-label="Mes siguiente" className={nav}>
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
      <div aria-hidden className="grid grid-cols-7 pb-1 text-center text-[12.5px] font-semibold text-ink-3">
        {WEEKDAYS.map((d, i) => (
          <span key={i} className={cx("py-1", i > 4 && "text-ink-4")}>
            {d}
          </span>
        ))}
      </div>
      <div ref={grid} onKeyDown={onKey} className="grid grid-cols-7 gap-y-0.5">
        {monthGrid(view.year, view.month)
          .flat()
          .map((day) => {
            const outside = !day.startsWith(month);
            const selected = day === value;
            const off = !!min && day < min;
            return (
              <button
                key={day}
                type="button"
                data-day={day}
                disabled={off}
                tabIndex={day === tabStop ? 0 : -1}
                aria-label={longDay(day)}
                aria-pressed={selected}
                aria-current={day === today ? "date" : undefined}
                onClick={() => onPick(day)}
                className={cx(
                  "mx-auto flex h-10 w-10 items-center justify-center rounded-full text-[14.5px] tabular-nums transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-line-strong",
                  selected
                    ? "bg-btn font-semibold text-btn-ink"
                    : off
                    ? "cursor-not-allowed text-ink-4 opacity-40"
                    : cx("hover:bg-hover", day === today ? "bg-hover font-bold text-ink" : outside ? "text-ink-4" : "text-ink")
                )}
              >
                {Number(day.slice(8))}
              </button>
            );
          })}
      </div>
    </div>
  );
}

const shortcut = "h-8 rounded-full bg-hover px-3 text-[13px] font-medium text-ink-2 transition hover:text-ink";

/** Aspecto de la fecha dentro de una ficha: discreta en escritorio y con fondo suave en móvil para indicar que se edita. */
export const quietDate =
  "h-9 w-full rounded-lg px-2.5 text-[14px] text-ink transition max-md:bg-hover/65 md:px-2 md:hover:bg-hover";

/** Una fecha que se elige en un calendario. Enseña «Hoy», «Mañana» o «mié 9 dic». */
export function DateField({
  value,
  onChange,
  label,
  placeholder = "Sin fecha",
  className = quietDate,
  clearable = true,
  min,
}: {
  /** AAAA-MM-DD, o vacío */
  value: string;
  onChange: (day: string) => void;
  /** nombre accesible, p. ej. «Fecha de entrega» */
  label: string;
  placeholder?: string;
  className?: string;
  clearable?: boolean;
  min?: string;
}) {
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null);
  const [open, setOpen] = useState(false);
  const today = isoDay();
  const shown = isDay(value) ? dayLabel(value, today) : "";
  const pick = (day: string) => {
    setOpen(false);
    if (day !== value) onChange(day);
  };
  return (
    <>
      <button
        ref={setAnchor}
        type="button"
        aria-label={shown ? `${label}: ${shown}` : label}
        aria-haspopup="dialog"
        aria-expanded={open}
        title={label}
        onClick={(e) => {
          e.stopPropagation();
          setOpen((o) => !o);
        }}
        className={cx("flex min-w-0 items-center gap-2 text-left", className)}
      >
        <CalendarDays aria-hidden className="h-4 w-4 shrink-0 opacity-60" />
        <span className={cx("truncate", !shown && "text-ink-4")}>{shown || placeholder}</span>
      </button>
      {open && (
        <Popover anchor={anchor} onClose={() => setOpen(false)} label={label} width={316}>
          <Calendar value={value} onPick={pick} min={min} />
          <div className="flex flex-wrap items-center gap-2 border-t border-line-subtle px-4 py-3">
            <button type="button" onClick={() => pick(today)} className={shortcut}>
              Hoy
            </button>
            <button type="button" onClick={() => pick(shift(today, 1))} className={shortcut}>
              Mañana
            </button>
            <button type="button" onClick={() => pick(shift(today, 7))} className={shortcut}>
              En una semana
            </button>
            {clearable && shown && (
              <button type="button" onClick={() => pick("")} className="ml-auto h-8 px-1 text-[13px] font-semibold text-ink-3 hover:text-danger">
                Quitar
              </button>
            )}
          </div>
        </Popover>
      )}
    </>
  );
}

const HOURS = [9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20];
const MINUTES = ["00", "15", "30", "45"];

/** La hora, en dos toques: la hora y los minutos. Horario de oficina, de 9 a 20. */
export function TimeChips({ value, onChange }: { /** «16:30» */ value: string; onChange: (time: string) => void }) {
  const [hour, minute] = value.split(":");
  const chip = (on: boolean) =>
    cx("h-9 rounded-[10px] text-[14px] tabular-nums transition", on ? "bg-btn font-semibold text-btn-ink" : "bg-hover font-medium text-ink-2 hover:text-ink");
  return (
    <div className="px-3 pb-3">
      <div role="group" aria-label="Hora" className="grid grid-cols-6 gap-1.5">
        {HOURS.map((h) => (
          <button key={h} type="button" aria-pressed={Number(hour) === h} onClick={() => onChange(`${String(h).padStart(2, "0")}:${minute ?? "00"}`)} className={chip(Number(hour) === h)}>
            {h}
          </button>
        ))}
      </div>
      <div role="group" aria-label="Minutos" className="mt-1.5 grid grid-cols-4 gap-1.5">
        {MINUTES.map((m) => (
          <button key={m} type="button" aria-pressed={minute === m} onClick={() => onChange(`${hour ?? "10"}:${m}`)} className={chip(minute === m)}>
            :{m}
          </button>
        ))}
      </div>
    </div>
  );
}
