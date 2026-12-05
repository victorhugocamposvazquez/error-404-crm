"use client";

// Ficha de una empresa por contactar: cómo llamarla, por qué tiene esa nota,
// un botón por cada cosa que puede pasar en la llamada y todo lo hablado hasta hoy.

import React, { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Check, Globe, Mail, MapPin, MessageCircle, Pencil, Phone, RotateCcw, SkipForward, Undo2, X } from "lucide-react";
import { useCrm } from "@/context/CrmContext";
import { lookupSoftwarePricing } from "@/lib/software-pricing";
import { ProspectsApi } from "@/lib/data/prospects";
import { dayOf, timeOf, withTime } from "@/lib/calendar";
import { formatMessageTime } from "@/lib/format";
import { isoDay } from "@/lib/id";
import {
  OUTCOMES,
  OUTCOME_LABEL,
  undoCallPatch,
  undoableCall,
  Outcome,
  Prospect,
  ProspectEvent,
  applyOutcome,
  callbackOptions,
  isMobile,
  leadFromProspect,
  safeUrl,
  talkingPoints,
  telUrl,
  whatsappUrl,
  whenLabel,
  workState,
} from "@/lib/prospects";
import { Area, Btn, Field, Menu, Option, cx, iconBtn } from "@/components/ui/kit";
import { Calendar, TimeChips } from "@/components/ui/dates";
import { MemberAvatar } from "@/components/ui/CalmPrimitives";
import { ScoreBreakdown, ScoreButton, StateTag, field } from "@/components/prospects/parts";

const NOBODY = "nadie";
const when = "h-9 rounded-full px-3.5 text-[13.5px] transition";
const whenOn = "bg-btn font-semibold text-btn-ink";
const whenOff = "bg-surface font-medium text-ink-2 shadow-sm hover:text-ink";
const REASONS = ["Ya tienen programa y están contentos", "No es el momento", "Les parece caro", "No llevan ellos esa decisión"];

/** La oportunidad se guarda un instante después que la llamada: se reintenta enlazarla hasta que existe. */
async function linkLead(api: ProspectsApi, prospectId: string, leadId: string) {
  for (let i = 0; i < 6; i++) {
    try {
      await api.update(prospectId, { promotedLeadId: leadId });
      return;
    } catch {
      await new Promise((r) => setTimeout(r, 1500));
    }
  }
}

function ContactLink({ href, icon, children }: { href: string; icon: React.ReactNode; children: React.ReactNode }) {
  if (!href) return null;
  return (
    <a
      href={href}
      target={href.startsWith("http") ? "_blank" : undefined}
      rel="noreferrer"
      className="flex h-[58px] min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-[12px] bg-surface px-1 text-[13px] font-semibold text-ink shadow-sm transition hover:bg-hover hover:shadow-md @lg:h-11 @lg:flex-none @lg:flex-row @lg:gap-2 @lg:rounded-[10px] @lg:px-3.5 @lg:text-[14px]"
    >
      {icon}
      <span className="max-w-full truncate">{children}</span>
    </a>
  );
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-line-subtle px-5 py-5">
      <h3 className="mb-3 text-[14px] font-semibold text-ink">{title}</h3>
      {children}
    </section>
  );
}

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-3 py-1.5 text-[14.5px]">
      <dt className="w-[108px] shrink-0 text-ink-3">{label}</dt>
      <dd className="min-w-0 flex-1 break-words text-ink">{children}</dd>
    </div>
  );
}

export function ProspectCard({
  prospect: p,
  api,
  divisionOf,
  onChange,
  onClose,
  onLogged,
  queue,
}: {
  prospect: Prospect;
  api: ProspectsApi;
  /** división a la que va la oportunidad que nazca de aquí */
  divisionOf: (verticalId: string) => string;
  /** la ficha cambió: una llamada, una nota, un reparto */
  onChange: (p: Prospect) => void;
  onClose: () => void;
  /** tras apuntar una llamada; la cola del día lo usa para pasar a la siguiente */
  onLogged?: (p: Prospect, outcome: Outcome) => void;
  /** posición en la cola del día y cómo saltarse esta empresa sin apuntar nada */
  queue?: { index: number; total: number; onSkip: () => void };
}) {
  const { currentUser, team, getMember, addLead, deleteLead, leads, openDetail, showToast } = useCrm();
  const [pending, setPending] = useState<Outcome | null>(null);
  const [note, setNote] = useState("");
  const [contact, setContact] = useState("");
  /** cuándo volver a llamar, como instante ISO */
  const [callbackAt, setCallbackAt] = useState("");
  /** se ha elegido «otro día y hora» y se ve el calendario */
  const [custom, setCustom] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [events, setEvents] = useState<ProspectEvent[]>([]);

  const form = useRef<HTMLFormElement>(null);
  // Al elegir un resultado que pide algo más, se trae a la vista lo que hay que rellenar.
  useEffect(() => {
    if (pending) form.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [pending]);

  // Al cambiar de empresa se empieza de cero.
  useEffect(() => {
    setPending(null);
    setNote("");
    setContact("");
    setCallbackAt("");
    setCustom(false);
    setError("");
  }, [p.id]);

  useEffect(() => {
    let alive = true;
    const load = () =>
      api
        .events(p.id)
        .then((list) => alive && setEvents(list))
        .catch(() => alive && setEvents([]));
    setEvents([]);
    load();
    const off = api.onChange(load);
    return () => {
      alive = false;
      off();
    };
  }, [api, p.id]);

  const now = new Date();
  const state = workState(p);
  const open = state === "sin_llamar" || state === "seguimiento";
  const tel = telUrl(p.phone);
  const web = safeUrl(p.website);
  const maps = safeUrl(p.googleMapsUrl);
  const whatsapp = whatsappUrl(p.whatsapp);
  const quick = useMemo(() => callbackOptions(new Date()), []);
  const assignee = p.assignedTo ? getMember(p.assignedTo) : undefined;
  const place = [p.address, [p.postalCode, p.city].filter(Boolean).join(" "), p.province && p.province !== p.city ? p.province : ""]
    .filter(Boolean)
    .join(", ");

  const save = async (patch: Partial<Prospect>) => {
    try {
      await api.update(p.id, patch);
      onChange({ ...p, ...patch });
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo guardar");
    }
  };

  const assign = async (value: string) => {
    const to = value === NOBODY ? null : value;
    await save({ assignedTo: to });
    api
      .addEvent({
        prospectId: p.id,
        memberId: currentUser.id,
        memberName: currentUser.name,
        kind: "assign",
        outcome: "",
        note: to ? `Asignada a ${getMember(to)?.name ?? "otra persona"}` : "Queda sin asignar",
        createdAt: new Date().toISOString(),
      })
      .catch(() => undefined);
  };

  const log = async (outcome: Outcome) => {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const at = new Date();
      const { patch, event } = applyOutcome(p, outcome, {
        now: at,
        memberId: currentUser.id,
        memberName: currentUser.name,
        callbackAt: callbackAt || undefined,
        note: outcome === "interested" && contact.trim() ? [`Contacto: ${contact.trim()}`, note.trim()].filter(Boolean).join(". ") : note,
      });
      await api.update(p.id, patch);
      await api.addEvent(event);
      let updated: Prospect = { ...p, ...patch };
      if (outcome === "interested") {
        const lead = addLead({
          ...leadFromProspect({ ...updated, notes: [p.notes, note.trim()].filter(Boolean).join("\n") }, {
            ownerId: currentUser.id,
            divisionId: divisionOf(p.verticalId),
            today: isoDay(),
          }),
          contactName: contact.trim(),
        });
        updated = { ...updated, promotedLeadId: lead.id };
        void linkLead(api, p.id, lead.id);
      } else {
        showToast(
          patch.nextActionAt
            ? `${OUTCOME_LABEL[outcome]}: se la vuelve a llamar ${whenLabel(patch.nextActionAt, at)}`
            : `${OUTCOME_LABEL[outcome]}: sale de la cola`
        );
      }
      setPending(null);
      setNote("");
      setContact("");
      setCallbackAt("");
      setCustom(false);
      onChange(updated);
      onLogged?.(updated, outcome);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo apuntar la llamada");
    } finally {
      setBusy(false);
    }
  };

  // Solo la última llamada que sigue en pie se puede deshacer: la empresa vuelve a como estaba antes de ella.
  const lastCall = undoableCall(events);
  const undo = async (e: ProspectEvent) => {
    if (busy) return;
    const lead = e.outcome === "interested" && p.promotedLeadId ? leads.find((l) => l.id === p.promotedLeadId) : undefined;
    const dropLead =
      !!lead && window.confirm(`Al marcarla como interesada se creó la oportunidad de ${lead.companyName}. ¿La borro también? Si no, sigue en Oportunidades.`);
    setBusy(true);
    setError("");
    try {
      const patch = undoCallPatch(e, p, events, new Date());
      await api.update(p.id, patch);
      await api.undoEvent(e.id, { id: currentUser.id, name: currentUser.name });
      if (dropLead && lead) deleteLead(lead.id);
      setPending(null);
      onChange({ ...p, ...patch });
      showToast(`Deshecho «${OUTCOME_LABEL[e.outcome as Outcome]}»: la empresa vuelve a como estaba`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo deshacer");
    } finally {
      setBusy(false);
    }
  };

  const pick = (outcome: Outcome) => {
    setError("");
    // «No contesta» es lo que más pasa: se apunta con un solo toque.
    if (outcome === "no_answer") void log(outcome);
    else setPending((current) => (current === outcome ? null : outcome));
  };

  const memberMenu: Option<string>[] = [
    { value: NOBODY, label: "Sin asignar" },
    ...team.map((m) => ({ value: m.id, label: m.name, icon: <MemberAvatar member={m} size="sm" /> })),
  ];

  return (
    <div className="@container flex h-full min-h-0 flex-col">
      <header className="flex shrink-0 items-center gap-2 px-3 pt-3">
        {queue ? (
          <>
            <span className="pl-2 text-[13.5px] font-semibold tabular-nums text-ink-2">
              Llamada {queue.index + 1} de {queue.total}
            </span>
            <Btn className="ml-auto" onClick={queue.onSkip} disabled={queue.total < 2} title="Dejarla para luego y pasar a la siguiente">
              <SkipForward className="h-4 w-4" />
              Saltar
            </Btn>
          </>
        ) : (
          <span className="pl-2">
            <StateTag prospect={p} />
          </span>
        )}
        <button type="button" onClick={onClose} aria-label="Cerrar la ficha" title="Cerrar (Esc)" className={cx(iconBtn, !queue && "ml-auto")}>
          <X className="h-[18px] w-[18px]" />
        </button>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="px-5 pb-5 pt-2">
          <div className="flex items-start gap-4">
            <ScoreButton prospect={p} size="lg" hint />
            <div className="min-w-0 flex-1">
              <h2 className="text-[21px] font-semibold leading-snug tracking-[-0.01em] text-ink">{p.companyName}</h2>
              <p className="mt-0.5 text-[14.5px] text-ink-3">
                {[p.city, p.software ? `usa ${p.software}` : "", p.franchise].filter(Boolean).join(" · ") || "Sin más datos"}
              </p>
            </div>
          </div>

          {/* En una ficha ancha, llamar y el resto de contactos van en una sola fila; en el móvil, llamar ocupa todo el ancho y debajo los demás. */}
          <div className="mt-5 @lg:flex @lg:items-center @lg:gap-2">
          {tel ? (
            <a
              href={tel}
              className="flex h-[52px] items-center justify-center gap-2.5 rounded-[14px] bg-action text-[17px] font-semibold tabular-nums text-action-ink shadow-sm transition hover:bg-action-hover @lg:h-11 @lg:min-w-0 @lg:flex-1 @lg:rounded-[10px] @lg:text-[15px]"
            >
              <Phone className="h-[18px] w-[18px] shrink-0" />
              <span className="truncate">Llamar al {p.phone}</span>
            </a>
          ) : (
            <p className="rounded-[14px] bg-hover px-4 py-3.5 text-center text-[14.5px] text-ink-3 @lg:flex-1 @lg:rounded-[10px] @lg:py-2.5">No hay teléfono de esta empresa.</p>
          )}
          <div className="mt-2.5 flex gap-2.5 @lg:mt-0 @lg:gap-2">
            <ContactLink href={whatsapp} icon={<MessageCircle className="h-4 w-4 shrink-0" />}>
              WhatsApp
            </ContactLink>
            <ContactLink href={p.email ? `mailto:${p.email}` : ""} icon={<Mail className="h-4 w-4 shrink-0" />}>
              Email
            </ContactLink>
            <ContactLink href={web} icon={<Globe className="h-4 w-4 shrink-0" />}>
              Web
            </ContactLink>
            <ContactLink href={maps} icon={<MapPin className="h-4 w-4 shrink-0" />}>
              Mapa
            </ContactLink>
          </div>
          </div>
        </div>

        {open ? (
          <Block title="¿Qué ha pasado en la llamada?">
            {/* en una ficha ancha, los seis resultados en dos filas de tres y más bajos */}
            <div className="grid grid-cols-2 gap-2.5 @lg:grid-cols-3 @lg:gap-2">
              {OUTCOMES.map((o) => (
                <button
                  key={o.value}
                  type="button"
                  disabled={busy}
                  onClick={() => pick(o.value)}
                  aria-pressed={pending === o.value}
                  title={o.hint}
                  className={cx(
                    "flex min-h-[52px] flex-col justify-center rounded-[12px] px-3.5 py-2 text-left text-[14.5px] font-semibold transition disabled:opacity-50 @lg:min-h-[48px] @lg:rounded-[10px] @lg:px-3 @lg:py-1.5",
                    pending === o.value
                      ? "bg-btn text-btn-ink shadow-sm"
                      : o.value === "interested"
                      ? "bg-ok-soft text-ok hover:shadow-md"
                      : o.value === "do_not_contact"
                      ? "bg-surface text-danger shadow-sm hover:bg-danger-soft"
                      : "bg-surface text-ink shadow-sm hover:bg-hover hover:shadow-md"
                  )}
                >
                  {o.label}
                  <span className={cx("text-[12.5px] font-normal @lg:truncate", pending === o.value ? "opacity-80" : o.value === "interested" ? "text-ok" : "text-ink-3")}>
                    {o.hint}
                  </span>
                </button>
              ))}
            </div>

            {pending && (
              <form
                ref={form}
                className="mt-4 scroll-mb-4 rounded-[14px] bg-hover p-4"
                onSubmit={(e) => {
                  e.preventDefault();
                  void log(pending);
                }}
              >
                {pending === "callback" && (
                  <>
                    <p className="text-[13.5px] font-semibold text-ink-2">¿Cuándo?</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {quick.map((q) => {
                        const on = !custom && callbackAt === q.at;
                        return (
                          <button
                            key={q.label}
                            type="button"
                            aria-pressed={on}
                            onClick={() => {
                              setCustom(false);
                              setCallbackAt(q.at);
                            }}
                            className={cx(when, on ? whenOn : whenOff)}
                          >
                            {q.label}
                          </button>
                        );
                      })}
                      <button
                        type="button"
                        aria-pressed={custom}
                        onClick={() => {
                          setCustom(true);
                          setCallbackAt((at) => at || quick[quick.length - 3].at);
                        }}
                        className={cx(when, custom ? whenOn : whenOff)}
                      >
                        Otro día y hora
                      </button>
                    </div>
                    {custom && callbackAt && (
                      <div className="mt-3 rounded-[14px] bg-surface shadow-sm">
                        <Calendar
                          value={dayOf(new Date(callbackAt))}
                          min={isoDay()}
                          onPick={(day) => setCallbackAt(withTime(day, timeOf(new Date(callbackAt))).toISOString())}
                        />
                        <TimeChips
                          value={timeOf(new Date(callbackAt))}
                          onChange={(time) => setCallbackAt(withTime(dayOf(new Date(callbackAt)), time).toISOString())}
                        />
                      </div>
                    )}
                    {callbackAt && (
                      <p className="mt-3 text-[14px] text-ink-2" role="status">
                        Se la volverá a llamar <span className="font-semibold text-ink">{whenLabel(callbackAt, now)}</span>.
                      </p>
                    )}
                  </>
                )}
                {pending === "interested" && (
                  <label className="block text-[13.5px] font-semibold text-ink-2">
                    ¿Con quién has hablado?
                    <input
                      autoFocus
                      value={contact}
                      onChange={(e) => setContact(e.target.value)}
                      placeholder="Nombre de la persona"
                      className={cx(field, "mt-1.5 bg-surface font-normal")}
                    />
                  </label>
                )}
                {pending === "not_interested" && (
                  <>
                    <p className="text-[13.5px] font-semibold text-ink-2">¿Por qué?</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {REASONS.map((r) => (
                        <button
                          key={r}
                          type="button"
                          aria-pressed={note === r}
                          onClick={() => setNote(r)}
                          className={cx(
                            "min-h-9 rounded-full px-3.5 py-1.5 text-left text-[13.5px] transition",
                            note === r ? "bg-btn font-semibold text-btn-ink" : "bg-surface font-medium text-ink-2 shadow-sm hover:text-ink"
                          )}
                        >
                          {r}
                        </button>
                      ))}
                    </div>
                  </>
                )}
                {pending === "do_not_contact" && (
                  <p className="text-[14px] leading-relaxed text-ink-2">
                    La empresa deja de aparecer en las colas y nadie del equipo volverá a llamarla ni a escribirle.
                  </p>
                )}
                <label className={cx("block text-[13.5px] font-semibold text-ink-2", pending !== "wrong_number" && "mt-3")}>
                  {pending === "not_interested" ? "O con tus palabras" : "Nota de la llamada"}
                  <input
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Opcional"
                    className={cx(field, "mt-1.5 bg-surface font-normal")}
                  />
                </label>
                <div className="mt-4 flex justify-end gap-2">
                  <Btn onClick={() => setPending(null)}>Cancelar</Btn>
                  <Btn
                    type="submit"
                    variant={pending === "interested" ? "action" : "primary"}
                    disabled={busy || (pending === "callback" && !callbackAt)}
                  >
                    <Check className="h-4 w-4" />
                    {pending === "interested" ? "Crear la oportunidad" : pending === "callback" ? "Apuntar la rellamada" : `Apuntar «${OUTCOME_LABEL[pending].toLowerCase()}»`}
                  </Btn>
                </div>
              </form>
            )}
            {p.nextActionAt && state === "seguimiento" && !pending && (
              <p className="mt-3 text-[13.5px] text-ink-3">
                Toca volver a llamarla {whenLabel(p.nextActionAt, now)}. Van {p.attempts === 1 ? "1 intento" : `${p.attempts} intentos`}.
              </p>
            )}
          </Block>
        ) : (
          <Block title="Cómo quedó">
            {state === "interesada" ? (
              <div className="flex flex-wrap items-center gap-3 rounded-[14px] bg-ok-soft p-4">
                <p className="min-w-0 flex-1 basis-[180px] text-[14.5px] font-semibold text-ok">Le interesa. Sigue en Oportunidades.</p>
                {p.promotedLeadId && (
                  <Btn variant="outline" onClick={() => openDetail("captacion", p.promotedLeadId!)}>
                    Ver la oportunidad
                    <ArrowRight className="h-4 w-4" />
                  </Btn>
                )}
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-3 rounded-[14px] bg-hover p-4">
                <p className="min-w-0 flex-1 basis-[180px] text-[14.5px] text-ink-2">
                  {state === "no_contactar"
                    ? "Pidieron que no se les contacte más."
                    : p.discardReason
                    ? `Descartada: ${p.discardReason}`
                    : "Descartada."}
                </p>
                {state === "descartada" && (
                  <Btn variant="outline" onClick={() => save({ status: "qualified", discardReason: "", nextActionAt: null })}>
                    <RotateCcw className="h-4 w-4" />
                    Reabrir
                  </Btn>
                )}
              </div>
            )}
          </Block>
        )}
        {error && (
          <p role="alert" className="mx-5 mb-4 rounded-[10px] bg-danger-soft px-3.5 py-2.5 text-[14px] text-danger">
            {error}
          </p>
        )}

        <Block title="Historial">
          {events.length === 0 ? (
            <p className="text-[14.5px] text-ink-3">Todavía no se la ha llamado.</p>
          ) : (
            <ol className="space-y-3">
              {events.map((e) => {
                const undone = !!e.undoneAt;
                return (
                  <li key={e.id} className="flex items-start gap-3 text-[14.5px] leading-snug">
                    <div className="min-w-0 flex-1">
                      <p className="text-ink">
                        <span className={cx("font-semibold", undone && "text-ink-3 line-through")}>
                          {e.kind === "call" && e.outcome ? OUTCOME_LABEL[e.outcome] : e.note || "Nota"}
                        </span>
                        <span className="text-ink-3">
                          {" · "}
                          {e.memberName || "Alguien del equipo"}
                          {" · "}
                          {formatMessageTime(e.createdAt)}
                        </span>
                      </p>
                      {e.kind === "call" && e.note && <p className={cx("mt-0.5", undone ? "text-ink-3 line-through" : "text-ink-2")}>{e.note}</p>}
                      {undone && (
                        <p className="mt-0.5 text-[13.5px] text-ink-3">
                          Deshecha{e.undoneBy ? ` por ${e.undoneBy}` : ""} · {formatMessageTime(e.undoneAt!)}
                        </p>
                      )}
                    </div>
                    {e.id === lastCall?.id && (
                      <Btn onClick={() => void undo(e)} disabled={busy} title="Deja la empresa como estaba antes de esta llamada" className="-my-1 !h-9 !px-3">
                        <Undo2 className="h-4 w-4" />
                        Deshacer
                      </Btn>
                    )}
                  </li>
                );
              })}
            </ol>
          )}
        </Block>

        {open && (
          <Block title="Para abrir la llamada">
            <ul className="space-y-2 text-[14.5px] leading-relaxed text-ink-2">
              {talkingPoints(p).map((t) => (
                <li key={t} className="flex gap-2.5">
                  <span aria-hidden className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-div" />
                  {t}
                </li>
              ))}
            </ul>
          </Block>
        )}

        {lookupSoftwarePricing(p.software).length > 0 && (
          <Block title="Software actual · planes y cuota inicial">
            <div className="space-y-3">
              {lookupSoftwarePricing(p.software).map((sw) => (
                <div key={sw.name} className="rounded-[12px] bg-ok-soft/60 p-4 text-[14px]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[15.5px] font-bold text-ok">{sw.name}</span>
                    <span className="rounded-full bg-ok-soft px-2.5 py-0.5 text-[12.5px] font-bold text-ok">
                      {sw.hasSetupFee === "no"
                        ? "Sin cuota inicial"
                        : sw.hasSetupFee === "si"
                        ? "Cuota inicial habitual"
                        : "Cuota inicial variable"}
                    </span>
                  </div>
                  <dl className="mt-2.5 space-y-1.5 text-[14px] leading-relaxed">
                    <div>
                      <dt className="inline font-semibold text-ink-2">Planes posibles: </dt>
                      <dd className="inline font-bold text-ok">{sw.plans}</dd>
                    </div>
                    <div>
                      <dt className="inline font-semibold text-ink-2">Cuota inicial / alta: </dt>
                      <dd className="inline font-bold text-ok">{sw.setupFee}</dd>
                    </div>
                    <div>
                      <dt className="inline font-medium text-ink-3">Modelo: </dt>
                      <dd className="inline text-ink-2">{sw.model}</dd>
                    </div>
                  </dl>
                </div>
              ))}
            </div>
          </Block>
        )}

        <Block title={`Por qué tiene un ${p.score}`}>
          <ScoreBreakdown prospect={p} />
        </Block>

        <Block title="Datos">
          <p className="mb-2.5 flex items-center gap-1.5 text-[12.5px] text-ink-3">
            <Pencil className="h-3 w-3 shrink-0" />
            Toca cualquier campo para editarlo (se guarda al salir)
          </p>
          <dl className="space-y-1.5">
            <div className="flex items-center gap-3 text-[14.5px]">
              <dt className="w-[104px] shrink-0 text-ink-3">La lleva</dt>
              <dd className="min-w-0 flex-1">
                <Menu value={p.assignedTo ?? NOBODY} options={memberMenu} onChange={assign} label="Quién la lleva" className="flex h-9 w-full items-center gap-2 rounded-lg bg-hover/55 px-2.5 text-left text-[14.5px] text-ink transition hover:bg-hover">
                  <MemberAvatar member={assignee} size="sm" />
                  <span className="truncate">{assignee?.name ?? "Sin asignar"}</span>
                </Menu>
              </dd>
            </div>

            <div className="flex items-center gap-3 text-[14.5px]">
              <dt className="w-[104px] shrink-0 text-ink-3">Teléfono</dt>
              <dd className="min-w-0 flex-1">
                <Field
                  label="Teléfono"
                  type="tel"
                  value={p.phone}
                  placeholder="Añadir teléfono"
                  className="bg-hover/55 px-2.5 tabular-nums hover:bg-hover"
                  onCommit={(v) => {
                    const nextPhone = v.trim();
                    const mobile = isMobile(nextPhone);
                    void save({
                      phone: nextPhone,
                      hasMobile: mobile || p.whatsapp !== "",
                      ...(mobile && !p.whatsapp ? { whatsapp: nextPhone } : {}),
                    });
                  }}
                />
              </dd>
            </div>

            <div className="flex items-center gap-3 text-[14.5px]">
              <dt className="w-[104px] shrink-0 text-ink-3">Email</dt>
              <dd className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2">
                <Field
                  label="Email"
                  type="email"
                  value={p.email}
                  placeholder="Añadir email"
                  className="flex-1 bg-hover/55 px-2.5 hover:bg-hover"
                  onCommit={(v) => void save({ email: v.trim() })}
                />
                {p.email && p.emailMxValid === false && (
                  <span className="text-[13px] text-ink-3">(puede que no exista)</span>
                )}
              </dd>
            </div>

            <div className="flex items-center gap-3 text-[14.5px]">
              <dt className="w-[104px] shrink-0 text-ink-3">Web</dt>
              <dd className="min-w-0 flex-1">
                <Field
                  label="Web"
                  value={p.website}
                  placeholder="https://…"
                  className="bg-hover/55 px-2.5 hover:bg-hover"
                  onCommit={(v) => void save({ website: v.trim() })}
                />
              </dd>
            </div>

            <div className="flex items-start gap-3 text-[14.5px]">
              <dt className="w-[104px] shrink-0 pt-2 text-ink-3">Dirección</dt>
              <dd className="min-w-0 flex-1">
                <Field
                  label="Dirección"
                  value={p.address || place}
                  placeholder="Añadir dirección"
                  className="bg-hover/55 px-2.5 hover:bg-hover"
                  onCommit={(v) => void save({ address: v.trim() })}
                />
              </dd>
            </div>

            <div className="flex items-center gap-3 text-[14.5px]">
              <dt className="w-[104px] shrink-0 text-ink-3">Programa</dt>
              <dd className="min-w-0 flex-1">
                <Field
                  label="Programa o CRM actual"
                  value={p.software}
                  placeholder="No se le ve ninguno"
                  className="bg-hover/55 px-2.5 hover:bg-hover"
                  onCommit={(v) => void save({ software: v.trim() })}
                />
              </dd>
            </div>

            <div className="flex items-center gap-3 text-[14.5px]">
              <dt className="w-[104px] shrink-0 text-ink-3">Franquicia</dt>
              <dd className="min-w-0 flex-1">
                <Field
                  label="Franquicia"
                  value={p.franchise}
                  placeholder="Independiente"
                  className="bg-hover/55 px-2.5 hover:bg-hover"
                  onCommit={(v) => void save({ franchise: v.trim() })}
                />
              </dd>
            </div>

            {p.cms && <Fact label="Su web">Hecha con {p.cms}</Fact>}
            {p.googleRating !== null && (
              <Fact label="En Google">
                {p.googleRating.toLocaleString("es-ES", { maximumFractionDigits: 1 })} de 5
                {p.googleReviews ? ` · ${p.googleReviews.toLocaleString("es-ES")} reseñas` : ""}
              </Fact>
            )}

            <div className="flex items-center gap-3 text-[14.5px]">
              <dt className="w-[104px] shrink-0 text-ink-3">Razón social</dt>
              <dd className="min-w-0 flex-1">
                <Field
                  label="Razón social"
                  value={p.legalName}
                  placeholder="Añadir razón social"
                  className="bg-hover/55 px-2.5 hover:bg-hover"
                  onCommit={(v) => void save({ legalName: v.trim() })}
                />
              </dd>
            </div>

            <div className="flex items-center gap-3 text-[14.5px]">
              <dt className="w-[104px] shrink-0 text-ink-3">CIF</dt>
              <dd className="min-w-0 flex-1">
                <Field
                  label="CIF"
                  value={p.cif}
                  placeholder="Añadir CIF"
                  className="bg-hover/55 px-2.5 tabular-nums hover:bg-hover"
                  onCommit={(v) => void save({ cif: v.trim().toUpperCase() })}
                />
              </dd>
            </div>
          </dl>
        </Block>

        <Block title="Notas">
          <Area
            value={p.notes}
            onCommit={(notes) => save({ notes })}
            label="Notas de la empresa"
            placeholder="Lo que convenga recordar: con quién hablar, a qué hora pillarles…"
            className="-mx-2 !w-[calc(100%+1rem)]"
          />
        </Block>

      </div>
    </div>
  );
}
