"use client";

// Prospección: todas las empresas captadas a las que aún no se ha vendido nada.
// Se filtran, se guardan los filtros como segmentos, se reparten y se llaman desde su ficha,
// que se abre al lado sin salir de la lista. En «Medición», cuánto se ha llamado y con qué resultado.

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, SlidersHorizontal, Trash2, Upload, UserPlus } from "lucide-react";
import { useCrm } from "@/context/CrmContext";
import { ProspectsApi, Segment } from "@/lib/data/prospects";
import {
  PROVINCES,
  Prospect,
  ProspectFilters,
  SOFTWARE,
  WORK_STATES,
  WorkState,
  hasFilters,
  sameFilters,
  summarizeCalls,
} from "@/lib/prospects";
import { Btn, Dialog, Empty, FilterInput, Menu, Option, Pagination, Tabs, ViewHeader, cx, keysBlocked } from "@/components/ui/kit";
import { MemberAvatar } from "@/components/ui/CalmPrimitives";
import { ProspectCard } from "@/components/prospects/ProspectCard";
import { AssignDialog, ImportDialog, SegmentDialog } from "@/components/prospects/ProspectDialogs";
import { ProspectPane, ProspectRow, ScoreHelp } from "@/components/prospects/parts";
import { PAGE, useProspectList, useProspectsApi, useVerticalScope } from "@/components/prospects/useProspects";
import { useScope } from "@/components/views/scope";

const n = (value: number) => value.toLocaleString("es-ES");
const ANY = "cualquiera";
const pill = "flex h-10 max-w-[220px] items-center gap-2 rounded-[10px] px-3.5 text-[14px] transition";
const pillOff = "bg-surface font-medium text-ink-2 shadow-sm hover:text-ink hover:shadow-md";
const pillOn = "bg-div-soft font-semibold text-div-ink";

/** Un filtro de elegir uno: enseña su nombre, o lo elegido si hay algo puesto. */
function Pick({
  label,
  any,
  value,
  options,
  onChange,
  lead,
}: {
  label: string;
  /** cómo se llama «sin filtrar», p. ej. «Todas las provincias» */
  any: string;
  value: string;
  options: Option<string>[];
  onChange: (v: string) => void;
  /** algo que va dentro de la caja, a la izquierda: la «i» que explica el filtro */
  lead?: React.ReactNode;
}) {
  const current = options.find((o) => o.value === value);
  const menu = (className: string) => (
    <Menu value={current ? value : ANY} options={[{ value: ANY, label: any }, ...options]} onChange={(v) => onChange(v === ANY ? "" : v)} label={label} className={className}>
      <span className="truncate">{current ? current.label : label}</span>
      <ChevronDown className="h-3.5 w-3.5 shrink-0 opacity-60" />
    </Menu>
  );
  if (!lead) return menu(cx(pill, current ? pillOn : pillOff));
  return (
    <span className={cx("flex h-10 items-center rounded-[10px] text-[14px] transition", current ? pillOn : pillOff)}>
      {lead}
      {menu("flex h-10 max-w-[200px] items-center gap-2 rounded-r-[10px] pl-1.5 pr-3.5")}
    </span>
  );
}

function Toggle({ on, onChange, children }: { on: boolean; onChange: (v: boolean) => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-pressed={on} onClick={() => onChange(!on)} className={cx(pill, on ? pillOn : pillOff)}>
      {children}
    </button>
  );
}

const PROVINCE_OPTIONS = [...PROVINCES].sort((a, b) => a.localeCompare(b, "es")).map((p) => ({ value: p, label: p }));
const SCORE_OPTIONS = [
  { value: "80", label: "Nota de 80 o más" },
  { value: "60", label: "Nota de 60 o más" },
  { value: "40", label: "Nota de 40 o más" },
];
const SOFTWARE_OPTIONS = [
  { value: "sin", label: "Sin programa" },
  { value: "con", label: "Con algún programa" },
  ...SOFTWARE.map((s) => ({ value: s, label: `Usa ${s}` })),
];
const FRANCHISE_OPTIONS = [
  { value: "no", label: "Independientes" },
  { value: "si", label: "Franquicias" },
];

function Filters({ filters, set }: { filters: ProspectFilters; set: (patch: ProspectFilters) => void }) {
  const { team } = useCrm();
  const members: Option<string>[] = [
    { value: "none", label: "Sin asignar" },
    ...team.map((m) => ({ value: m.id, label: `La lleva ${m.name.split(" ")[0]}`, icon: <MemberAvatar member={m} size="sm" /> })),
  ];
  return (
    <>
      <Pick label="Provincia" any="Todas las provincias" value={filters.province ?? ""} options={PROVINCE_OPTIONS} onChange={(province) => set({ province })} />
      <Pick
        label="Nota"
        any="Cualquier nota"
        value={filters.minScore ? String(filters.minScore) : ""}
        options={SCORE_OPTIONS}
        onChange={(v) => set({ minScore: v ? Number(v) : undefined })}
        lead={<ScoreHelp />}
      />
      <Pick label="Programa" any="Con o sin programa" value={filters.software ?? ""} options={SOFTWARE_OPTIONS} onChange={(software) => set({ software })} />
      <Pick
        label="Franquicia"
        any="Franquicias e independientes"
        value={filters.franchise ?? ""}
        options={FRANCHISE_OPTIONS}
        onChange={(v) => set({ franchise: (v || undefined) as ProspectFilters["franchise"] })}
      />
      <Pick
        label="Estado"
        any="Cualquier estado"
        value={filters.state ?? ""}
        options={WORK_STATES}
        onChange={(v) => set({ state: (v || undefined) as WorkState | undefined })}
      />
      <Pick label="Quién la lleva" any="La lleve quien la lleve" value={filters.assignedTo ?? ""} options={members} onChange={(assignedTo) => set({ assignedTo })} />
      <Toggle on={!!filters.mobile} onChange={(mobile) => set({ mobile })}>
        Con móvil
      </Toggle>
      <Toggle on={!!filters.email} onChange={(email) => set({ email })}>
        Con email
      </Toggle>
    </>
  );
}

const chip = "flex h-8 shrink-0 items-center whitespace-nowrap rounded-full px-3.5 text-[13.5px] transition";

type Tab = "empresas" | "medicion";

export function ProspeccionView() {
  const { currentUser, showToast } = useCrm();
  const { division } = useScope();
  const api = useProspectsApi();
  const { ready, scope, divisionOf } = useVerticalScope(api);
  const [tab, setTab] = useState<Tab>("empresas");
  const [filters, setFilters] = useState<ProspectFilters>({});
  const [selected, setSelected] = useState<Prospect | null>(null);
  const [dialog, setDialog] = useState<"import" | "assign" | "segment" | "filters" | null>(null);
  const [segments, setSegments] = useState<Segment[]>([]);
  const { rows, total, loading, error, page, pages, setPage } = useProspectList(api, filters, scope, ready);

  useEffect(() => {
    let alive = true;
    const load = () =>
      api
        .segments()
        .then((list) => alive && setSegments(list))
        .catch(() => alive && setSegments([]));
    load();
    const off = api.onChange(load, "segments");
    return () => {
      alive = false;
      off();
    };
  }, [api]);

  // Al cambiar de división, la ficha abierta deja de tener sentido.
  useEffect(() => setSelected(null), [division?.id]);

  // J y K (o las flechas) recorren la lista con la ficha abierta al lado.
  useEffect(() => {
    if (tab !== "empresas") return;
    const onKey = (e: KeyboardEvent) => {
      if (keysBlocked(e) || !rows.length) return;
      const down = e.key === "j" || e.key === "ArrowDown";
      const up = e.key === "k" || e.key === "ArrowUp";
      if (!down && !up) return;
      e.preventDefault();
      const i = rows.findIndex((r) => r.id === selected?.id);
      const next = rows[Math.max(0, Math.min(rows.length - 1, i + (down ? 1 : -1)))];
      setSelected(next);
      document.getElementById(`prospect-${next.id}`)?.scrollIntoView({ block: "nearest" });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [tab, rows, selected?.id]);

  const list = useRef<HTMLDivElement>(null);
  const goToPage = (next: number) => {
    setPage(next);
    list.current?.scrollTo({ top: 0 });
  };
  const set = useCallback((patch: ProspectFilters) => setFilters((f) => ({ ...f, ...patch })), []);
  const closePane = useCallback(() => setSelected(null), []);
  const filtering = hasFilters(filters);
  const activeCount = Object.entries(filters).filter(([k, v]) => k !== "q" && v !== undefined && v !== "" && v !== false).length;
  const activeSegment = segments.find((s) => sameFilters(s.filters, filters));
  const missingTables = /schema cache|does not exist|no existe/i.test(error);

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col max-md:overflow-y-auto max-md:overscroll-y-contain md:overflow-hidden">
      <ViewHeader
        scope={division?.name ?? "Todas las divisiones"}
        title="Prospección"
        leftBelow
        left={
          <Tabs
            collapse={false}
            value={tab}
            onChange={setTab}
            options={[
              { value: "empresas", label: "Empresas" },
              { value: "medicion", label: "Medición" },
            ]}
          />
        }
      >
        {/* en el móvil los dos botones caben en la línea del título con su texto, sin el icono */}
        <Btn variant="outline" aria-label="Subir empresas" onClick={() => setDialog("import")}>
          <Upload className="h-4 w-4 max-sm:hidden" />
          Subir<span className="max-sm:hidden"> empresas</span>
        </Btn>
        <Btn variant="primary" onClick={() => setDialog("assign")}>
          <UserPlus className="h-4 w-4 max-sm:hidden" />
          Repartir
        </Btn>
      </ViewHeader>

      {tab === "medicion" ? (
        <Medicion api={api} />
      ) : (
        <div className="relative flex md:min-h-0 md:flex-1">
          <div className="flex min-w-0 flex-1 flex-col md:min-h-0">
            <div className="shrink-0 px-4 pb-2 md:px-8 md:pb-4">
              <div className="flex flex-wrap items-center gap-2">
                <div className="min-w-0 flex-1 sm:flex-none">
                  <FilterInput value={filters.q ?? ""} onChange={(q) => set({ q })} placeholder="Nombre o ciudad" />
                </div>
                <button type="button" onClick={() => setDialog("filters")} className={cx(pill, "md:hidden", activeCount ? pillOn : pillOff)}>
                  <SlidersHorizontal className="h-4 w-4" />
                  Filtros
                  {activeCount > 0 && <span className="tabular-nums">{activeCount}</span>}
                </button>
                <div className="hidden flex-wrap items-center gap-2 md:contents">
                  <Filters filters={filters} set={set} />
                </div>
              </div>
              {(segments.length > 0 || filtering) && (
                <div role="group" aria-label="Segmentos guardados" className="-mx-4 mt-2.5 flex items-center gap-2 overflow-x-auto px-4 [scrollbar-width:none] md:mx-0 md:mt-3 md:flex-wrap md:px-0">
                  {segments.map((s) => {
                    const on = s.id === activeSegment?.id;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        aria-pressed={on}
                        onClick={() => setFilters(on ? {} : s.filters)}
                        className={cx(chip, on ? "bg-btn font-semibold text-btn-ink" : "bg-hover font-medium text-ink-2 hover:text-ink")}
                      >
                        {s.name}
                      </button>
                    );
                  })}
                  {activeSegment ? (
                    <button
                      type="button"
                      onClick={() =>
                        api
                          .deleteSegment(activeSegment.id)
                          .then(() => showToast(`Segmento «${activeSegment.name}» borrado`))
                          .catch(() => showToast("No se pudo borrar el segmento"))
                      }
                      className={cx(chip, "gap-1.5 font-medium text-ink-3 hover:bg-danger-soft hover:text-danger")}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Borrar este segmento
                    </button>
                  ) : (
                    filtering && (
                      <button type="button" onClick={() => setDialog("segment")} className={cx(chip, "font-semibold text-ink-2 hover:bg-hover hover:text-ink")}>
                        + Guardar como segmento
                      </button>
                    )
                  )}
                </div>
              )}
            </div>

              <div ref={list} className="@container min-w-0 px-4 pb-8 md:min-h-0 md:flex-1 md:overflow-y-auto md:px-8">
                {error ? (
                  <Empty>
                    {missingTables
                      ? "La base de datos todavía no tiene las tablas de prospección. Hay que aplicar las migraciones de supabase/migrations y volver a entrar."
                      : error}
                  </Empty>
                ) : total === 0 && (loading || !ready) ? (
                  <p className="px-1 py-10 text-[15px] text-ink-3">Cargando empresas…</p>
                ) : total === 0 ? (
                  <Empty
                    action={
                      filtering ? (
                        <Btn variant="outline" onClick={() => setFilters({})}>
                          Quitar filtros
                        </Btn>
                      ) : (
                        <Btn variant="primary" onClick={() => setDialog("import")}>
                          <Upload className="h-4 w-4" />
                          Subir empresas
                        </Btn>
                      )
                    }
                  >
                    {filtering
                      ? "Ninguna empresa coincide con estos filtros."
                      : `Todavía no hay empresas captadas${division ? ` para ${division.name}` : ""}. Sube el fichero de la captura y aparecerán aquí, de más a menos nota.`}
                  </Empty>
                ) : (
                  <>
                    <div className="mb-1.5 flex min-h-7 items-center gap-3 px-1 md:mb-2 md:min-h-9">
                      <p className="min-w-0 flex-1 text-[14px] text-ink-3" role="status">
                        <span className="font-semibold tabular-nums text-ink">{n(total)}</span> {total === 1 ? "empresa" : "empresas"}
                        {filtering ? " con estos filtros" : ""}, de más a menos nota
                      </p>
                      {filtering && (
                        <button type="button" onClick={() => setFilters({})} className="shrink-0 text-[14px] font-semibold text-ink-2 hover:text-ink hover:underline">
                          Quitar filtros
                        </button>
                      )}
                    </div>
                    <div className="overflow-hidden rounded-2xl bg-surface shadow-card">
                      <div className={cx("transition-opacity", loading && "opacity-60")}>
                        {rows.map((p) => (
                          <ProspectRow
                            key={p.id}
                            id={`prospect-${p.id}`}
                            prospect={p.id === selected?.id ? selected : p}
                            current={p.id === selected?.id}
                            onOpen={() => setSelected(p)}
                          />
                        ))}
                      </div>
                      <Pagination page={page} totalPages={pages} totalItems={total} pageSize={PAGE} onPageChange={goToPage} loading={loading} />
                    </div>
                  </>
                )}
              </div>
          </div>
          <ProspectPane open={!!selected} onClose={closePane}>
            {selected && <ProspectCard prospect={selected} api={api} divisionOf={divisionOf} onChange={setSelected} onClose={closePane} />}
          </ProspectPane>
        </div>
      )}

      <ImportDialog open={dialog === "import"} onClose={() => setDialog(null)} api={api} />
      <AssignDialog open={dialog === "assign"} onClose={() => setDialog(null)} api={api} filters={filters} scope={scope} />
      <SegmentDialog open={dialog === "segment"} onClose={() => setDialog(null)} onSave={(name) => api.saveSegment(name, filters, currentUser.id)} />
      <Dialog open={dialog === "filters"} onClose={() => setDialog(null)} label="Filtros" width={460}>
        <div className="p-5">
          <h2 className="text-[18px] font-semibold text-ink">Filtros</h2>
          <div className="mt-4 flex flex-wrap gap-2">
            <Filters filters={filters} set={set} />
          </div>
          <div className="mt-6 flex justify-between gap-2">
            <Btn onClick={() => setFilters({ q: filters.q })} disabled={!activeCount}>
              Quitar todos
            </Btn>
            <Btn variant="primary" onClick={() => setDialog(null)}>
              Ver {n(total)} {total === 1 ? "empresa" : "empresas"}
            </Btn>
          </div>
        </div>
      </Dialog>
    </div>
  );
}

/* ── Medición ───────────────────────────────────────────────────────────── */

type Period = "hoy" | "semana" | "mes";
const PERIODS: { value: Period; label: string; days: number; text: string }[] = [
  { value: "hoy", label: "Hoy", days: 0, text: "hoy" },
  { value: "semana", label: "7 días", days: 6, text: "en los últimos 7 días" },
  { value: "mes", label: "30 días", days: 29, text: "en los últimos 30 días" },
];
const COLUMNS = ["Llamadas", "Hablaron", "Interesadas", "Rellamadas", "Descartadas"];

function Medicion({ api }: { api: ProspectsApi }) {
  const { getMember } = useCrm();
  const [period, setPeriod] = useState<Period>("semana");
  const [stats, setStats] = useState<Awaited<ReturnType<ProspectsApi["stats"]>> | null>(null);
  const [error, setError] = useState("");
  const current = PERIODS.find((p) => p.value === period)!;

  useEffect(() => {
    let alive = true;
    const load = () => {
      const from = new Date();
      from.setHours(0, 0, 0, 0);
      from.setDate(from.getDate() - current.days);
      api
        .stats(from)
        .then((list) => {
          if (!alive) return;
          setStats(list);
          setError("");
        })
        .catch((e) => alive && setError(e instanceof Error ? e.message : "No se pudo leer la medición"));
    };
    load();
    const off = api.onChange(load);
    return () => {
      alive = false;
      off();
    };
  }, [api, current.days]);

  const rows = useMemo(() => summarizeCalls(stats ?? []), [stats]);
  const sum = (key: "calls" | "talked" | "interested" | "callbacks" | "discarded") => rows.reduce((acc, r) => acc + r[key], 0);
  const cells = (r: { calls: number; talked: number; interested: number; callbacks: number; discarded: number }) => [
    n(r.calls),
    r.calls ? `${n(r.talked)} · ${Math.round((r.talked / r.calls) * 100)} %` : "0",
    n(r.interested),
    n(r.callbacks),
    n(r.discarded),
  ];
  const grid = "md:grid md:grid-cols-[minmax(0,1fr)_repeat(5,112px)] md:items-center md:gap-4";

  return (
    <div className="px-4 pb-8 md:min-h-0 md:flex-1 md:overflow-y-auto md:px-8">
      <Tabs collapse={false} value={period} onChange={setPeriod} options={PERIODS.map((p) => ({ value: p.value, label: p.label }))} />
      {error ? (
        <Empty>{error}</Empty>
      ) : stats === null ? (
        <p className="px-1 py-10 text-[15px] text-ink-3">Contando llamadas…</p>
      ) : rows.length === 0 ? (
        <Empty>No hay llamadas apuntadas {current.text}. Cada resultado que se apunta en la ficha de una empresa cuenta aquí.</Empty>
      ) : (
        <div className="mt-4 overflow-hidden rounded-2xl bg-surface shadow-card">
          <div className={cx("hidden border-b border-line-subtle px-5 py-3 text-[13px] font-semibold text-ink-3", grid)}>
            <span>Persona</span>
            {COLUMNS.map((c) => (
              <span key={c} className="text-right">
                {c}
              </span>
            ))}
          </div>
          {[...rows.map((r) => ({ key: r.memberId ?? r.memberName, name: r.memberName || "Sin nombre", member: r.memberId ? getMember(r.memberId) : undefined, values: cells(r), total: false })),
            ...(rows.length > 1
              ? [{ key: "total", name: "Todo el equipo", member: undefined, values: cells({ calls: sum("calls"), talked: sum("talked"), interested: sum("interested"), callbacks: sum("callbacks"), discarded: sum("discarded") }), total: true }]
              : []),
          ].map((row) => (
            <div key={row.key} className={cx("border-b border-line-subtle px-4 py-4 last:border-b-0 md:px-5", grid, row.total && "bg-hover")}>
              <span className="flex items-center gap-2.5 text-[15px] font-semibold text-ink">
                {!row.total && <MemberAvatar member={row.member} size="md" />}
                <span className="truncate">{row.name}</span>
              </span>
              <dl className="mt-3 grid grid-cols-3 gap-x-3 gap-y-3 md:contents">
                {row.values.map((v, i) => (
                  <div key={COLUMNS[i]} className="flex flex-col-reverse md:block md:text-right">
                    <dt className="text-[12.5px] text-ink-3 md:hidden">{COLUMNS[i]}</dt>
                    <dd className={cx("text-[16px] tabular-nums text-ink", i === 2 && "font-semibold text-ok")}>{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
        </div>
      )}
      <p className="mt-4 max-w-[640px] px-1 text-[13.5px] leading-relaxed text-ink-3">
        «Hablaron» son las llamadas en las que alguien cogió el teléfono: todo menos «no contesta» y «teléfono erróneo».
      </p>
    </div>
  );
}
