"use client";

// Diálogos de la prospección: subir el fichero de captura, repartir empresas a una
// persona y guardar los filtros puestos como un segmento con nombre.

import React, { useEffect, useRef, useState } from "react";
import { FileUp } from "lucide-react";
import { useCrm } from "@/context/CrmContext";
import { ProspectsApi } from "@/lib/data/prospects";
import { ImportRow, ProspectFilters, WorkState, hasFilters, parseCapture } from "@/lib/prospects";
import { Btn, Dialog, Menu, cx } from "@/components/ui/kit";
import { memberOptions } from "@/components/ui/status";
import { MemberAvatar } from "@/components/ui/CalmPrimitives";
import { field } from "@/components/prospects/parts";

const n = (value: number) => value.toLocaleString("es-ES");
const OPEN_STATES: WorkState[] = ["sin_llamar", "seguimiento"];
/** «frio_industrial» → «frío industrial» no se puede adivinar; al menos se quitan los guiones bajos. */
const label = (vertical: string) => vertical.replace(/_/g, " ");
const title = "text-[18px] font-semibold text-ink";
const lead = "mt-1 text-[14.5px] leading-relaxed text-ink-3";

/* ── Subir empresas ─────────────────────────────────────────────────────── */

type Parsed = { name: string; rows: ImportRow[]; vertical: string; skipped: number };

export function ImportDialog({ open, onClose, api }: { open: boolean; onClose: () => void; api: ProspectsApi }) {
  const input = useRef<HTMLInputElement>(null);
  const [parsed, setParsed] = useState<Parsed | null>(null);
  const [reading, setReading] = useState(false);
  const [done, setDone] = useState<number | null>(null);
  const [result, setResult] = useState<{ nuevas: number; actualizadas: number } | null>(null);
  const [error, setError] = useState("");
  const uploading = done !== null && !result && !error;

  useEffect(() => {
    if (!open) return;
    setParsed(null);
    setReading(false);
    setDone(null);
    setResult(null);
    setError("");
  }, [open]);

  const read = async (file: File | undefined) => {
    if (!file) return;
    setError("");
    setParsed(null);
    setReading(true);
    try {
      const out = parseCapture(await file.text(), file.name);
      if (!out.rows.length) throw new Error("El fichero no trae ninguna empresa con nombre.");
      setParsed({ name: file.name, ...out });
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo leer el fichero.");
    } finally {
      setReading(false);
    }
  };

  const upload = async () => {
    if (!parsed) return;
    setError("");
    setDone(0);
    try {
      setResult(await api.importRows(parsed.rows, parsed.vertical, setDone));
    } catch (e) {
      setError(e instanceof Error ? e.message : "La subida se paró.");
    }
  };

  const percent = parsed && done !== null ? Math.round((done / parsed.rows.length) * 100) : 0;

  return (
    <Dialog open={open} onClose={() => !uploading && onClose()} label="Subir empresas" width={540}>
      <div className="min-h-0 flex-1 overflow-y-auto p-5 pb-[max(20px,env(safe-area-inset-bottom))] md:p-6">
        <h2 className={title}>Subir empresas</h2>
        {result ? (
          <>
            <p className={lead}>
              Hecho. {n(result.nuevas)} {result.nuevas === 1 ? "empresa nueva" : "empresas nuevas"} y {n(result.actualizadas)}{" "}
              {result.actualizadas === 1 ? "actualizada" : "actualizadas"}
              {parsed ? ` de ${label(parsed.vertical)}` : ""}. Las que ya se habían llamado conservan su historial y su estado.
            </p>
            <div className="mt-6 flex justify-end">
              <Btn variant="primary" onClick={onClose}>
                Ver la lista
              </Btn>
            </div>
          </>
        ) : (
          <>
            <p className={lead}>
              Elige el fichero de la captura (.json o .csv). Las empresas que ya estén se actualizan sin tocar las llamadas hechas, así que se puede
              subir tantas veces como haga falta.
            </p>
            {!api.remote && (
              <p className="mt-3 rounded-[10px] bg-warn-soft px-3.5 py-2.5 text-[14px] leading-relaxed text-warn">
                Estás viendo datos de ejemplo. Lo que subas ahora se queda en este navegador y se pierde al recargar.
              </p>
            )}
            <input ref={input} type="file" accept=".json,.csv,application/json,text/csv" className="sr-only" aria-label="Fichero de la captura" onChange={(e) => read(e.target.files?.[0])} />
            <button
              type="button"
              disabled={uploading || reading}
              onClick={() => input.current?.click()}
              className="mt-5 flex w-full items-center gap-3.5 rounded-[14px] bg-hover p-4 text-left transition hover:shadow-md disabled:opacity-60"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] bg-surface text-ink-2 shadow-sm">
                <FileUp className="h-5 w-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px] font-semibold text-ink">
                  {reading ? "Leyendo el fichero…" : parsed ? parsed.name : "Elegir fichero"}
                </span>
                <span className="block text-[13.5px] text-ink-3">
                  {parsed
                    ? `${n(parsed.rows.length)} ${parsed.rows.length === 1 ? "empresa" : "empresas"} de ${label(parsed.vertical)}${
                        parsed.skipped ? ` · ${parsed.skipped === 1 ? "1 fila sin nombre no se sube" : `${n(parsed.skipped)} filas sin nombre no se suben`}` : ""
                      }`
                    : "El que genera el motor de captura"}
                </span>
              </span>
            </button>
            {done !== null && parsed && (
              <div className="mt-4" role="status">
                <div className="h-2 overflow-hidden rounded-full bg-hover">
                  <div className="h-full rounded-full bg-action transition-[width]" style={{ width: `${percent}%` }} />
                </div>
                <p className="mt-2 text-[13.5px] tabular-nums text-ink-3">
                  {n(done)} de {n(parsed.rows.length)} · {percent}%
                </p>
              </div>
            )}
            {error && (
              <p role="alert" className="mt-4 rounded-[10px] bg-danger-soft px-3.5 py-2.5 text-[14px] leading-relaxed text-danger">
                {error}
                {done ? " Puedes volver a pulsar «Subir»: lo que ya entró no se duplica." : ""}
              </p>
            )}
            <div className="mt-6 flex justify-end gap-2">
              <Btn onClick={onClose} disabled={uploading}>
                Cancelar
              </Btn>
              <Btn variant="primary" onClick={upload} disabled={!parsed || uploading}>
                {uploading ? "Subiendo…" : parsed ? `Subir ${n(parsed.rows.length)} ${parsed.rows.length === 1 ? "empresa" : "empresas"}` : "Subir"}
              </Btn>
            </div>
          </>
        )}
      </div>
    </Dialog>
  );
}

/* ── Repartir ───────────────────────────────────────────────────────────── */

export function AssignDialog({
  open,
  onClose,
  api,
  filters,
  scope,
}: {
  open: boolean;
  onClose: () => void;
  api: ProspectsApi;
  filters: ProspectFilters;
  scope: string[] | null;
}) {
  const { team, currentUser, getMember, showToast } = useCrm();
  const [to, setTo] = useState(currentUser.id);
  const [count, setCount] = useState("50");
  const [free, setFree] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const key = JSON.stringify([filters, scope]);

  useEffect(() => {
    if (!open) return;
    setError("");
    setFree(null);
    let alive = true;
    // Solo se reparte lo que nadie tiene y sigue abierto.
    const states: WorkState[] = !filters.state ? ["sin_llamar", "seguimiento"] : OPEN_STATES.includes(filters.state) ? [filters.state] : [];
    Promise.all(states.map((state) => api.list({ ...filters, assignedTo: "none", state }, scope, 0, 1)))
      .then((pages) => alive && setFree(pages.reduce((sum, page) => sum + page.total, 0)))
      .catch(() => alive && setFree(null));
    return () => {
      alive = false;
    };
    // key resume filtros y alcance
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, api, key]);

  const member = getMember(to);
  const amount = Math.max(0, Math.floor(Number(count) || 0));
  const give = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!member || !amount) return;
    setBusy(true);
    setError("");
    try {
      const given = await api.assign(filters, scope, { id: member.id, name: member.name }, amount, { id: currentUser.id, name: currentUser.name });
      showToast(given ? `${n(given)} ${given === 1 ? "empresa" : "empresas"} para ${member.name}` : "No quedaba ninguna sin repartir con esos filtros");
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo repartir");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} label="Repartir empresas" width={520}>
      <form onSubmit={give} className="min-h-0 flex-1 overflow-y-auto p-5 pb-[max(20px,env(safe-area-inset-bottom))] md:p-6">
        <h2 className={title}>Repartir empresas</h2>
        <p className={lead}>
          Se entregan primero las de más nota que nadie tiene todavía{hasFilters(filters) ? ", dentro de los filtros que has puesto" : ""}. Le aparecerán en
          Hoy, en su cola de llamadas.
        </p>
        <div className="mt-5 grid gap-4 sm:grid-cols-[1fr_140px]">
          <div className="text-[13.5px] font-semibold text-ink-2">
            Para quién
            <div className="mt-1.5">
              <Menu value={to} options={memberOptions(team)} onChange={setTo} label="Para quién" className={cx(field, "flex items-center gap-2.5 text-left font-normal")}>
                <MemberAvatar member={member} size="sm" />
                <span className="truncate">{member?.name ?? "Elige a alguien"}</span>
              </Menu>
            </div>
          </div>
          <label className="block text-[13.5px] font-semibold text-ink-2">
            Cuántas
            <input
              type="number"
              inputMode="numeric"
              min={1}
              max={500}
              value={count}
              onChange={(e) => setCount(e.target.value)}
              className={cx(field, "mt-1.5 font-normal tabular-nums")}
            />
          </label>
        </div>
        <p className="mt-3 text-[13.5px] tabular-nums text-ink-3" role="status">
          {free === null ? "Contando las que quedan sin repartir…" : free === 0 ? "No queda ninguna sin repartir con estos filtros." : `Quedan ${n(free)} sin repartir con estos filtros.`}
        </p>
        {error && (
          <p role="alert" className="mt-3 rounded-[10px] bg-danger-soft px-3.5 py-2.5 text-[14px] text-danger">
            {error}
          </p>
        )}
        <div className="mt-6 flex justify-end gap-2">
          <Btn onClick={onClose}>Cancelar</Btn>
          <Btn variant="primary" type="submit" disabled={busy || !amount || amount > 500 || free === 0}>
            {busy ? "Repartiendo…" : `Repartir ${n(Math.min(amount, free ?? amount))}`}
          </Btn>
        </div>
      </form>
    </Dialog>
  );
}

/* ── Guardar segmento ───────────────────────────────────────────────────── */

export function SegmentDialog({ open, onClose, onSave }: { open: boolean; onClose: () => void; onSave: (name: string) => Promise<void> }) {
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    if (open) {
      setName("");
      setError("");
    }
  }, [open]);
  return (
    <Dialog open={open} onClose={onClose} label="Guardar segmento" width={460}>
      <form
        className="min-h-0 flex-1 overflow-y-auto p-5 pb-[max(20px,env(safe-area-inset-bottom))] md:p-6"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!name.trim()) return;
          try {
            await onSave(name.trim());
            onClose();
          } catch (err) {
            setError(err instanceof Error ? err.message : "No se pudo guardar");
          }
        }}
      >
        <h2 className={title}>Guardar segmento</h2>
        <p className={lead}>Los filtros que tienes puestos quedan guardados con un nombre, para volver a ellos o repartirlos con un toque.</p>
        <label className="mt-5 block text-[13.5px] font-semibold text-ink-2">
          Nombre
          <input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="Por ejemplo: A Coruña sin programa" className={cx(field, "mt-1.5 font-normal")} />
        </label>
        {error && (
          <p role="alert" className="mt-3 rounded-[10px] bg-danger-soft px-3.5 py-2.5 text-[14px] text-danger">
            {error}
          </p>
        )}
        <div className="mt-6 flex justify-end gap-2">
          <Btn onClick={onClose}>Cancelar</Btn>
          <Btn variant="primary" type="submit" disabled={!name.trim()}>
            Guardar
          </Btn>
        </div>
      </form>
    </Dialog>
  );
}
