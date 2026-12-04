"use client";

// Piezas pequeñas de la prospección: la nota, el estado, la fila de una empresa y el
// hueco donde se abre su ficha sin salir de la lista.

import React, { useState } from "react";
import { Check, Info } from "lucide-react";
import { useCrm } from "@/context/CrmContext";
import { Prospect, SCORE_PARTS, WORK_STATE_LABEL, WorkState, scoreBand, whenLabel, workState } from "@/lib/prospects";
import { Dot, SlideOver, Tone, cx } from "@/components/ui/kit";
import { MemberAvatar } from "@/components/ui/CalmPrimitives";
import { Popover } from "@/components/ui/Popover";

export const field =
  "h-11 w-full rounded-[10px] bg-hover px-3 text-[15px] text-ink placeholder:text-ink-4 focus:bg-surface focus:outline-none focus:ring-2 focus:ring-line-strong";

const BAND = {
  ok: { chip: "bg-ok-soft text-ok", bar: "bg-ok" },
  info: { chip: "bg-info-soft text-info", bar: "bg-info" },
  muted: { chip: "bg-hover text-ink-3", bar: "bg-ink-4" },
};

/** La nota de 0 a 100: verde desde 80, azul desde 60, gris por debajo. */
export function Score({ value, size = "md" }: { value: number; size?: "md" | "lg" }) {
  return (
    <span
      className={cx(
        "flex shrink-0 items-center justify-center rounded-[12px] font-bold tabular-nums",
        size === "lg" ? "h-14 w-14 text-[22px]" : "h-10 w-10 text-[15px]",
        BAND[scoreBand(value).tone].chip
      )}
    >
      {value}
    </span>
  );
}

type Scored = Pick<Prospect, "score" | "reasons" | "scoreParts">;

/** De dónde sale la nota de una empresa: cuánto suma cada parte y los motivos que apuntó la captura. */
export function ScoreBreakdown({ prospect: p }: { prospect: Scored }) {
  const bar = BAND[scoreBand(p.score).tone].bar;
  return (
    <>
      {p.scoreParts && (
        <dl className="space-y-3">
          {SCORE_PARTS.map((part) => {
            const got = p.scoreParts![part.key];
            return (
              <div key={part.key} title={part.hint}>
                <div className="flex items-baseline justify-between gap-3 text-[14px]">
                  <dt className="text-ink">{part.label}</dt>
                  <dd className="tabular-nums text-ink-3">
                    <span className="font-semibold text-ink">{got}</span> de {part.max}
                  </dd>
                </div>
                <div aria-hidden className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-hover">
                  <div className={cx("h-full rounded-full", bar)} style={{ width: `${Math.max(0, Math.min(100, (got / part.max) * 100))}%` }} />
                </div>
              </div>
            );
          })}
        </dl>
      )}
      {p.reasons.length > 0 ? (
        <ul className={cx("space-y-1.5 text-[14px] leading-relaxed text-ink-2", p.scoreParts && "mt-4")}>
          {p.reasons.map((r) => (
            <li key={r} className="flex gap-2.5">
              <Check aria-hidden className="mt-1 h-3.5 w-3.5 shrink-0 text-ok" />
              {r}
            </li>
          ))}
        </ul>
      ) : (
        !p.scoreParts && (
          <p className="text-[14px] leading-relaxed text-ink-3">
            Esta empresa se subió sin el detalle de su nota. El fichero .json de la captura lo trae; el .csv, no.
          </p>
        )
      )}
    </>
  );
}

/** La nota como botón: al pulsarla se abre de dónde sale. */
export function ScoreButton({ prospect: p, size = "md", hint = false }: { prospect: Scored; size?: "md" | "lg"; /** una «i» en la esquina de la nota, para que se vea que explica de dónde sale */ hint?: boolean }) {
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null);
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        ref={setAnchor}
        type="button"
        aria-label={`Nota ${p.score} de 100. Ver de dónde sale`}
        aria-haspopup="dialog"
        aria-expanded={open}
        title="Ver de dónde sale la nota"
        onClick={(e) => {
          e.stopPropagation();
          setOpen((o) => !o);
        }}
        className={cx(
          "group shrink-0 rounded-[12px] transition hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-line-strong",
          hint ? "relative" : "hover:shadow-md",
          open && "shadow-md"
        )}
      >
        <Score value={p.score} size={size} />
        {hint && (
          <span
            aria-hidden
            className="absolute -bottom-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-surface text-ink-3 shadow-sm transition group-hover:text-ink group-hover:shadow-md"
          >
            <Info className="h-3.5 w-3.5" />
          </span>
        )}
      </button>
      {open && (
        <Popover anchor={anchor} onClose={() => setOpen(false)} label="De dónde sale la nota" width={340}>
          <div className="p-4">
            <div className="mb-4 flex items-center gap-3">
              <Score value={p.score} />
              <p className="text-[15px] font-semibold leading-snug text-ink">
                {scoreBand(p.score).label}
                <span className="block text-[13.5px] font-normal text-ink-3">Nota {p.score} de 100</span>
              </p>
            </div>
            <ScoreBreakdown prospect={p} />
          </div>
        </Popover>
      )}
    </>
  );
}

/** La «i» que explica qué es la nota: el orden en que se llama, no a quién. Va dentro de la caja del filtro, a su izquierda, y toma su color. */
export function ScoreHelp() {
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null);
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        ref={setAnchor}
        type="button"
        aria-label="Qué es la nota"
        aria-haspopup="dialog"
        aria-expanded={open}
        title="Qué es la nota"
        onClick={() => setOpen((o) => !o)}
        className={cx("flex h-10 w-9 shrink-0 items-center justify-center rounded-l-[10px] pl-1 transition hover:opacity-100", open ? "opacity-100" : "opacity-60")}
      >
        <Info className="h-[18px] w-[18px]" />
      </button>
      {open && (
        <Popover anchor={anchor} onClose={() => setOpen(false)} label="Qué es la nota" width={380}>
          <div className="p-5">
            <h3 className="text-[16px] font-semibold text-ink">Qué es la nota</h3>
            <p className="mt-1.5 text-[14px] leading-relaxed text-ink-2">
              La prioridad de llamada, de 0 a 100. Se llama a todas las empresas: la nota solo decide a cuáles primero. La calcula la captura con lo que
              encuentra de cada una en internet (su web, Google Maps y sus redes) y suma tres cosas:
            </p>
            <dl className="mt-4 space-y-3">
              {SCORE_PARTS.map((part) => (
                <div key={part.key}>
                  <dt className="flex items-baseline justify-between gap-3 text-[14px] font-semibold text-ink">
                    {part.label}
                    <span className="font-normal tabular-nums text-ink-3">hasta {part.max}</span>
                  </dt>
                  <dd className="mt-0.5 text-[13.5px] leading-relaxed text-ink-3">{part.hint}</dd>
                </div>
              ))}
            </dl>
            <ul className="mt-4 space-y-2 border-t border-line-subtle pt-4 text-[14px] text-ink-2">
              {[
                [92, "80 o más"],
                [68, "de 60 a 79"],
                [45, "menos de 60"],
              ].map(([sample, range]) => (
                <li key={range} className="flex items-center gap-3">
                  <Score value={sample as number} />
                  <span>
                    <span className="font-semibold text-ink">{scoreBand(sample as number).label}</span>: {range}
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-[13.5px] leading-relaxed text-ink-3">
              En la cola de llamadas de Hoy salen primero las de más nota. Pulsa la nota de cualquier empresa para ver de dónde sale la suya.
            </p>
          </div>
        </Popover>
      )}
    </>
  );
}

const STATE_TONE: Record<WorkState, Tone> = {
  sin_llamar: "muted",
  seguimiento: "warn",
  interesada: "ok",
  descartada: "muted",
  no_contactar: "danger",
};

export function StateTag({ prospect }: { prospect: Pick<Prospect, "status" | "attempts"> }) {
  const state = workState(prospect);
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap text-[13.5px] text-ink-2">
      <Dot tone={STATE_TONE[state]} />
      {WORK_STATE_LABEL[state]}
    </span>
  );
}

/** Lo que toca con una empresa abierta: cuándo se la vuelve a llamar y cuántas veces van. */
export function nextStep(p: Prospect, now: Date): string {
  const state = workState(p);
  if (state === "sin_llamar") return "";
  if (state !== "seguimiento") return p.discardReason;
  const tries = p.attempts === 1 ? "1 intento" : `${p.attempts} intentos`;
  return p.nextActionAt ? `Llamar ${whenLabel(p.nextActionAt, now)} · ${tries}` : tries;
}

/** Fila de una empresa en una lista. `queue` enseña la hora de la rellamada en vez del estado. */
export function ProspectRow({
  prospect: p,
  current,
  queue = false,
  onOpen,
  id,
}: {
  prospect: Prospect;
  current: boolean;
  queue?: boolean;
  onOpen: () => void;
  /** para poder llevar la fila a la vista al recorrer la lista con el teclado */
  id?: string;
}) {
  const { getMember } = useCrm();
  const now = new Date();
  const place = [p.city, p.province && p.province !== p.city ? p.province : ""].filter(Boolean).join(", ");
  const due = queue && p.nextActionAt ? whenLabel(p.nextActionAt, now) : "";
  return (
    <div
      id={id}
      onClick={onOpen}
      className={cx(
        "flex min-h-[64px] w-full cursor-pointer items-center gap-3 border-b border-line-subtle px-4 py-2.5 transition last:border-b-0 md:gap-4 md:px-5",
        current ? "bg-div-soft" : "hover:bg-hover"
      )}
    >
      <ScoreButton prospect={p} />
      <button type="button" aria-current={current ? "true" : undefined} className="flex min-w-0 flex-1 flex-col text-left focus-visible:outline-none focus-visible:underline">
        <span className="truncate text-[15px] font-semibold text-ink">{p.companyName}</span>
        <span className="truncate text-[13.5px] text-ink-3">
          {place || (!p.software && !p.franchise ? "Sin dirección" : "")}
          {p.software && (
            <>
              {place ? " · " : ""}
              <strong className="font-bold text-ok">{p.software}</strong>
            </>
          )}
          {p.franchise && (
            <>
              {place || p.software ? " · " : ""}
              {p.franchise}
            </>
          )}
        </span>
      </button>
      {queue ? (
        <span className={cx("shrink-0 text-right text-[13.5px]", due ? "font-semibold text-warn" : "text-ink-3")}>
          {due ? due.replace(/^hoy a las /, "") : "Sin llamar"}
          {p.attempts > 0 && <span className="block text-[12.5px] font-normal text-ink-3">{p.attempts === 1 ? "1 intento" : `${p.attempts} intentos`}</span>}
        </span>
      ) : (
        <>
          {/* según el ancho de la lista (se estrecha al abrir la ficha), no el de la pantalla */}
          <span className="hidden w-[150px] shrink-0 @2xl:block">
            <StateTag prospect={p} />
          </span>
          <span className="flex w-4 justify-center @2xl:hidden" title={WORK_STATE_LABEL[workState(p)]}>
            <Dot tone={STATE_TONE[workState(p)]} />
          </span>
          <span className="hidden @md:block">
            <MemberAvatar member={p.assignedTo ? getMember(p.assignedTo) : undefined} size="sm" />
          </span>
        </>
      )}
    </div>
  );
}

/**
 * Ventana lateral deslizante de derecha a izquierda (~50% de pantalla) por encima del fondo,
 * sin desplazar ni colapsar la lista que queda detrás.
 */
export function ProspectPane({ open, onClose, children }: { open: boolean; onClose: () => void; children: React.ReactNode }) {
  return (
    <SlideOver open={open} onClose={onClose} label="Ficha de la empresa">
      <div className="flex h-full min-h-0 flex-col overflow-hidden bg-surface">
        {children}
      </div>
    </SlideOver>
  );
}
