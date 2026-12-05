"use client";

// Oportunidades: lista agrupada por etapa (o tablero) y ficha a página completa.

import React, { useEffect, useState } from "react";
import { Building2, CalendarClock, Columns3, FileText, LayoutList, Mail, MessageCircle, MessageSquareText, Phone, PhoneCall, Plus, Trash2, Users } from "lucide-react";
import { useCrm } from "@/context/CrmContext";
import { LEAD_STAGE_META, SERVICE_TYPE_META, formatCurrency, formatDateES, formatMessageTime } from "@/lib/format";
import { isoDay } from "@/lib/id";
import { ACTIVITY_KIND_LABEL, ActivityKind } from "@/lib/activity";
import { isMobile, telUrl, whatsappUrl } from "@/lib/prospects";
import { Lead, LeadStage } from "@/types/crm";
import {
  Area,
  Btn,
  DetailPage,
  Dot,
  Empty,
  Field,
  FilterInput,
  Group,
  GroupedList,
  Menu,
  Prop,
  PropDivider,
  Section,
  SlideOver,
  Tabs,
  ViewHeader,
  cx,
  iconBtn,
} from "@/components/ui/kit";
import {
  LEAD_STAGES,
  LeadStageIcon,
  OPEN_LEAD_STAGES,
  TRAINING_KINDS,
  divisionOptions,
  leadStageOptions,
  memberOptions,
  serviceOptions,
} from "@/components/ui/status";
import { MemberAvatar } from "@/components/ui/CalmPrimitives";
import { useScope } from "@/components/views/scope";
import { DateField, quietDate } from "@/components/ui/dates";
import { useLeadActivities, useLogActivity } from "@/components/activity/useActivities";
import { ContactActions } from "@/components/ui/ContactActions";
import { clientForLead } from "@/lib/companies";

type Tab = "activas" | "ganadas" | "descartadas" | "todas";
const VIEW_KEY = "e404.oportunidades.vista";

const TAB_STAGES: Record<Tab, LeadStage[]> = {
  activas: OPEN_LEAD_STAGES,
  ganadas: ["ganado"],
  descartadas: ["perdido"],
  todas: LEAD_STAGES,
};

/** Cambiar de etapa. Pasar a «Ganado» crea el cliente, el proyecto y la primera tarea. */
function useStageChange() {
  const { moveLeadStage, convertLeadToClientAndProject } = useCrm();
  return (lead: Lead, stage: LeadStage) =>
    stage === "ganado" && lead.stage !== "ganado"
      ? convertLeadToClientAndProject(lead.id)
      : moveLeadStage(lead.id, stage);
}

export function CaptacionView() {
  const { leads, detailId, closeDetail } = useCrm();
  const lead = leads.find((l) => l.id === detailId);
  return (
    <>
      <LeadList />
      <SlideOver
        open={Boolean(lead)}
        onClose={closeDetail}
        label={lead ? `Oportunidad · ${lead.companyName}` : "Oportunidad"}
      >
        {lead && <LeadPage lead={lead} />}
      </SlideOver>
    </>
  );
}

function normText(s: string | undefined | null): string {
  return (s ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

type LeadSort = "urgencia" | "importe" | "reciente";

function LeadList() {
  const { leads, divisions, team, currentUser, getMember, openDetail, openCreate } = useCrm();
  const { division, inScope } = useScope();
  const setStage = useStageChange();
  const [tab, setTab] = useState<Tab>("activas");
  const [query, setQuery] = useState("");
  const [ownerFilter, setOwnerFilter] = useState("todos");
  const [divFilter, setDivFilter] = useState("todas");
  const [onlyDue, setOnlyDue] = useState(false);
  const [onlyNoFollowUp, setOnlyNoFollowUp] = useState(false);
  const [sortBy, setSortBy] = useState<LeadSort>("urgencia");
  // El tablero es la vista de partida: se entiende sin explicar nada (cada columna, una etapa).
  // Se recuerda la última que eligió cada uno.
  const [board, setBoardState] = useState(true);
  useEffect(() => {
    try {
      if (window.localStorage.getItem(VIEW_KEY) === "lista") setBoardState(false);
    } catch {
      /* sin almacenamiento, tablero */
    }
  }, []);
  const setBoard = (next: boolean) => {
    setBoardState(next);
    try {
      window.localStorage.setItem(VIEW_KEY, next ? "tablero" : "lista");
    } catch {
      /* da igual */
    }
  };
  const [dragOverStage, setDragOverStage] = useState<string | null>(null);
  const today = isoDay();

  const scoped = inScope(leads);
  const q = normText(query.trim());
  const isDue = (l: Lead) => !!l.nextFollowUp && l.nextFollowUp <= today && OPEN_LEAD_STAGES.includes(l.stage);
  const filtered = scoped.filter(
    (l) =>
      TAB_STAGES[tab].includes(l.stage) &&
      (ownerFilter === "todos" || l.ownerId === ownerFilter) &&
      (division || divFilter === "todas" || l.divisionId === divFilter) &&
      (!onlyDue || isDue(l)) &&
      (!onlyNoFollowUp || !l.nextFollowUp) &&
      (!q || normText(`${l.companyName} ${l.contactName} ${l.phone} ${l.email} ${l.title} ${l.nextAction}`).includes(q))
  );
  const shown = [...filtered].sort((a, b) => {
    if (sortBy === "importe") return b.estimatedValue - a.estimatedValue;
    if (sortBy === "reciente") return (b.createdAt || "").localeCompare(a.createdAt || "");
    // urgencia: con fecha más temprana primero, sin fecha al final, empate por mayor importe
    const fa = a.nextFollowUp || "9999-12-31";
    const fb = b.nextFollowUp || "9999-12-31";
    if (fa !== fb) return fa.localeCompare(fb);
    return b.estimatedValue - a.estimatedValue;
  });
  const totalShownValue = shown.reduce((sum, l) => sum + l.estimatedValue, 0);
  const groups: Group<Lead>[] = TAB_STAGES[tab].map((stage) => {
    const items = shown.filter((l) => l.stage === stage);
    return {
      key: stage,
      label: LEAD_STAGE_META[stage].label,
      icon: <LeadStageIcon stage={stage} />,
      meta: items.length ? formatCurrency(items.reduce((sum, l) => sum + l.estimatedValue, 0)) : undefined,
      items,
    };
  });
  const open = (l: Lead) => openDetail("captacion", l.id);
  const onlyMine = ownerFilter === currentUser.id;
  const hasFilters = ownerFilter !== "todos" || (!division && divFilter !== "todas") || onlyDue || onlyNoFollowUp || !!query.trim();

  const row = (l: Lead) => (
    <>
      <Menu value={l.stage} options={leadStageOptions} onChange={(s) => setStage(l, s)} label="Etapa" className={cx(iconBtn, "-ml-2")}>
        <LeadStageIcon stage={l.stage} />
      </Menu>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate font-semibold text-ink">{l.companyName}</span>
        <span className="truncate text-[13.5px] text-ink-3">{l.title}</span>
      </span>
      {!division && (
        <span className="hidden w-28 shrink-0 truncate text-[13px] text-ink-3 xl:block">
          {divisions.find((d) => d.id === l.divisionId)?.name}
        </span>
      )}
      {/* en el móvil el importe y la fecha se apilan a la derecha y el nombre gana sitio */}
      <span className="flex shrink-0 flex-col-reverse items-end sm:contents">
        <span className={cx("shrink-0 text-right text-[13px] tabular-nums sm:w-14", isDue(l) ? "font-semibold text-warn" : "text-ink-3")}>
          {l.nextFollowUp && formatDateES(l.nextFollowUp)}
        </span>
        <span className="shrink-0 text-right tabular-nums text-ink-2 sm:w-20">{formatCurrency(l.estimatedValue)}</span>
      </span>
      <span className="hidden sm:block">
        <MemberAvatar member={getMember(l.ownerId)} size="sm" />
      </span>
    </>
  );

  return (
    <div className="flex h-full min-w-0 flex-col">
      <ViewHeader
        scope={division?.name ?? "Todas las divisiones"}
        title="Oportunidades"
        left={
          <Tabs
            label="Qué oportunidades ver"
            value={tab}
            onChange={setTab}
            options={[
              { value: "activas", label: "Activas", count: scoped.filter((l) => OPEN_LEAD_STAGES.includes(l.stage)).length },
              { value: "ganadas", label: "Ganadas" },
              { value: "descartadas", label: "Descartadas" },
              { value: "todas", label: "Todas" },
            ]}
          />
        }
        search={<FilterInput value={query} onChange={setQuery} placeholder="Filtrar" />}
      >
        {/* Las dos vistas a la vista y la elegida marcada. En el móvil solo los iconos (con su nombre al pasar y para lectores). */}
        <div role="group" aria-label="Vista" className="flex h-10 shrink-0 items-center gap-0.5 rounded-[10px] bg-surface p-1 shadow-sm">
          {([
            [true, "Tablero", Columns3],
            [false, "Lista", LayoutList],
          ] as const).map(([value, label, Icon]) => (
            <button
              key={label}
              type="button"
              aria-pressed={board === value}
              aria-label={label}
              title={label}
              onClick={() => setBoard(value)}
              className={cx(
                "flex h-8 items-center gap-2 rounded-[7px] px-2 text-[14px] font-semibold transition sm:px-3",
                board === value ? "bg-hover text-ink" : "text-ink-3 hover:text-ink"
              )}
            >
              <Icon className="h-4 w-4" />
              <span className="max-sm:hidden">{label}</span>
            </button>
          ))}
        </div>
        <Btn variant="primary" kbd="C" onClick={() => openCreate("lead")}>
          <Plus className="h-3.5 w-3.5" />
          Nueva
        </Btn>
      </ViewHeader>

      <div className="flex flex-wrap items-center gap-2 px-4 pb-3 md:px-8">
        <select
          aria-label="Filtrar por responsable"
          value={ownerFilter}
          onChange={(e) => setOwnerFilter(e.target.value)}
          className="h-9 rounded-[10px] bg-surface px-3 text-[13.5px] font-medium text-ink shadow-sm outline-none transition hover:bg-hover focus:ring-2 focus:ring-div"
        >
          <option value="todos">Todos los responsables</option>
          {team.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </select>

        {!division && divisions.length > 1 && (
          <select
            aria-label="Filtrar por división"
            value={divFilter}
            onChange={(e) => setDivFilter(e.target.value)}
            className="h-9 rounded-[10px] bg-surface px-3 text-[13.5px] font-medium text-ink shadow-sm outline-none transition hover:bg-hover focus:ring-2 focus:ring-div"
          >
            <option value="todas">Todas las divisiones</option>
            {divisions.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        )}

        <select
          aria-label="Ordenar oportunidades"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as LeadSort)}
          className="h-9 rounded-[10px] bg-surface px-3 text-[13.5px] font-medium text-ink shadow-sm outline-none transition hover:bg-hover focus:ring-2 focus:ring-div"
        >
          <option value="urgencia">Ordenar: más urgente</option>
          <option value="importe">Ordenar: mayor importe</option>
          <option value="reciente">Ordenar: más reciente</option>
        </select>

        <button
          type="button"
          aria-pressed={onlyMine}
          onClick={() => setOwnerFilter((v) => (v === currentUser.id ? "todos" : currentUser.id))}
          className={cx(
            "inline-flex h-9 items-center gap-1.5 rounded-[10px] px-3 text-[13.5px] font-semibold transition",
            onlyMine
              ? "bg-div-soft text-div-ink shadow-sm"
              : "bg-surface text-ink-2 shadow-sm hover:bg-hover hover:text-ink"
          )}
        >
          Solo míos
        </button>

        <button
          type="button"
          aria-pressed={onlyDue}
          onClick={() => {
            setOnlyDue((v) => !v);
            setOnlyNoFollowUp(false);
          }}
          className={cx(
            "inline-flex h-9 items-center gap-1.5 rounded-[10px] px-3 text-[13.5px] font-semibold transition",
            onlyDue
              ? "bg-div-soft text-div-ink shadow-sm"
              : "bg-surface text-ink-2 shadow-sm hover:bg-hover hover:text-ink"
          )}
        >
          Vencidos hoy
        </button>

        <button
          type="button"
          aria-pressed={onlyNoFollowUp}
          onClick={() => {
            setOnlyNoFollowUp((v) => !v);
            setOnlyDue(false);
          }}
          className={cx(
            "inline-flex h-9 items-center gap-1.5 rounded-[10px] px-3 text-[13.5px] font-semibold transition",
            onlyNoFollowUp
              ? "bg-div-soft text-div-ink shadow-sm"
              : "bg-surface text-ink-2 shadow-sm hover:bg-hover hover:text-ink"
          )}
        >
          Sin seguimiento
        </button>

        {hasFilters && (
          <button
            type="button"
            onClick={() => {
              setOwnerFilter("todos");
              setDivFilter("todas");
              setOnlyDue(false);
              setOnlyNoFollowUp(false);
              setQuery("");
            }}
            className="inline-flex h-9 items-center rounded-[10px] px-3 text-[13.5px] font-medium text-ink-3 transition hover:bg-hover hover:text-ink"
          >
            Limpiar
          </button>
        )}

        <span className="ml-auto text-[13px] font-medium tabular-nums text-ink-3">
          {shown.length} {shown.length === 1 ? "oportunidad" : "oportunidades"} ·{" "}
          <span className="font-semibold text-ink-2">{formatCurrency(totalShownValue)}</span>
        </span>
      </div>

      {board ? (
        <div className="flex min-h-0 flex-1 snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-4 px-4 pb-6 md:snap-none md:gap-4 md:px-8 md:pb-8">
          {groups.map((g) => (
            <div
              key={g.key}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOverStage(g.key);
              }}
              onDragLeave={() => setDragOverStage((prev) => (prev === g.key ? null : prev))}
              onDrop={(e) => {
                const lead = leads.find((x) => x.id === e.dataTransfer.getData("text/plain"));
                if (lead && lead.stage !== g.key) setStage(lead, g.key as LeadStage);
                setDragOverStage(null);
              }}
              className={cx(
                "flex w-[85%] max-w-[300px] shrink-0 snap-start flex-col rounded-2xl bg-line/50 transition md:w-[300px]",
                dragOverStage === g.key && "ring-2 ring-div-line"
              )}
            >
              <div className="flex h-12 shrink-0 items-center gap-2.5 px-4 text-[13.5px] font-semibold text-ink">
                {g.icon}
                {g.label}
                <span className="font-normal tabular-nums text-ink-4">{g.items.length}</span>
                <span className="ml-auto font-normal tabular-nums text-ink-3">{g.meta}</span>
              </div>
              <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto px-2.5 pb-2.5">
                {g.items.map((l) => (
                  <div
                    key={l.id}
                    draggable
                    onDragStart={(e) => e.dataTransfer.setData("text/plain", l.id)}
                    onDragEnd={() => setDragOverStage(null)}
                    onClick={() => open(l)}
                    className="cursor-pointer rounded-xl bg-surface px-4 py-3.5 shadow-sm transition hover:shadow-raised"
                  >
                    <p className="truncate text-[14.5px] font-semibold text-ink">{l.companyName}</p>
                    <p className="mt-0.5 truncate text-[13px] text-ink-3">{l.title}</p>
                    {l.nextAction && (
                      <div className="mt-2.5 flex items-start gap-2 rounded-lg bg-hover px-2.5 py-2 text-[12.5px] text-ink-2">
                        <CalendarClock className={cx("mt-0.5 h-3.5 w-3.5 shrink-0", isDue(l) ? "text-warn" : "text-ink-3")} />
                        <span className="line-clamp-2 leading-snug">{l.nextAction}</span>
                      </div>
                    )}
                    <div className="mt-3 flex items-center gap-2 text-[12.5px] tabular-nums text-ink-2">
                      <span className="font-medium">{formatCurrency(l.estimatedValue)}</span>
                      <span className={cx("ml-auto", isDue(l) ? "font-semibold text-warn" : "text-ink-3")}>
                        {l.nextFollowUp && formatDateES(l.nextFollowUp)}
                      </span>
                      <MemberAvatar member={getMember(l.ownerId)} size="sm" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <GroupedList
          groups={groups}
          row={row}
          onOpen={open}
          empty={
            <Empty
              action={
                scoped.length === 0 && (
                  <Btn variant="outline" onClick={() => openCreate("lead")}>
                    Nueva oportunidad
                  </Btn>
                )
              }
            >
              {scoped.length === 0
                ? `Aún no hay oportunidades${division ? ` en ${division.name}` : ""}. Créala con el botón o pulsando C.`
                : "Ninguna oportunidad coincide con el filtro."}
            </Empty>
          }
        />
      )}
    </div>
  );
}

function LeadPage({ lead }: { lead: Lead }) {
  const {
    updateLead,
    deleteLead,
    closeDetail,
    completeLeadFollowUp,
    convertLeadToClientAndProject,
    team,
    getMember,
    divisions,
    trainingDocs,
    openDetail,
  } = useCrm();
  const { clients } = useCrm();
  const company = clientForLead(lead, clients);
  const setStage = useStageChange();
  const set = (patch: Partial<Lead>) => updateLead(lead.id, patch);
  const division = divisions.find((d) => d.id === lead.divisionId);
  const docs = trainingDocs.filter((d) => d.divisionId === lead.divisionId);
  const owner = getMember(lead.ownerId);
  const isOpen = OPEN_LEAD_STAGES.includes(lead.stage);

  return (
    <DetailPage
      crumbs={[division ? `${division.name}: oportunidades` : "Oportunidades", lead.companyName]}
      onBack={closeDetail}
      actions={
        <Btn
          variant="danger"
          onClick={() => {
            if (window.confirm(`¿Eliminar la oportunidad de ${lead.companyName}?`)) {
              deleteLead(lead.id);
              closeDetail();
            }
          }}
        >
          <Trash2 className="h-3.5 w-3.5" />
          Eliminar
        </Btn>
      }
      aside={
        <>
          <Prop label="Etapa">
            <Menu value={lead.stage} options={leadStageOptions} onChange={(s) => setStage(lead, s)} label="Etapa">
              <LeadStageIcon stage={lead.stage} />
              <span className="truncate">{LEAD_STAGE_META[lead.stage].label}</span>
            </Menu>
          </Prop>
          <Prop label="Valor">
            <Field label="Valor estimado" type="number" value={String(lead.estimatedValue)} display={(v) => formatCurrency(Number(v) || 0)} onCommit={(v) => set({ estimatedValue: Number(v) || 0 })} />
          </Prop>
          <Prop label="Servicio">
            <Menu value={lead.serviceType} options={serviceOptions} onChange={(v) => set({ serviceType: v })} label="Servicio">
              <span className="truncate">{SERVICE_TYPE_META[lead.serviceType].label}</span>
            </Menu>
          </Prop>
          <Prop label="Responsable">
            <Menu value={lead.ownerId} options={memberOptions(team)} onChange={(v) => set({ ownerId: v })} label="Responsable">
              <MemberAvatar member={owner} size="sm" />
              <span className="truncate">{owner?.name ?? "Sin asignar"}</span>
            </Menu>
          </Prop>
          <Prop label="División">
            <Menu value={lead.divisionId} options={divisionOptions(divisions)} onChange={(v) => set({ divisionId: v })} label="División">
              {division && <Dot tone={division.tone} />}
              <span className="truncate">{division?.name ?? "Sin división"}</span>
            </Menu>
          </Prop>
          <Prop label="Origen">
            <Field label="Origen" value={lead.source} placeholder="Web, referido…" onCommit={(v) => set({ source: v })} />
          </Prop>
          <PropDivider />
          <Prop label="Contacto">
            <Field label="Persona de contacto" value={lead.contactName} placeholder="Nombre" onCommit={(v) => set({ contactName: v })} />
          </Prop>
          <Prop label="Correo">
            <Field label="Correo" type="email" value={lead.email} placeholder="correo@empresa.com" onCommit={(v) => set({ email: v })} />
          </Prop>
          <Prop label="Teléfono">
            <Field label="Teléfono" type="tel" value={lead.phone} placeholder="Teléfono" onCommit={(v) => set({ phone: v })} />
          </Prop>
          <PropDivider />
          <Prop label="Alta">
            <span className="px-2 text-[13.5px] text-ink-3">{formatDateES(lead.createdAt)}</span>
          </Prop>
        </>
      }
    >
      <Area
        oneLine
        label="Empresa"
        value={lead.companyName}
        onCommit={(v) => v.trim() && set({ companyName: v.trim() })}
        className="-ml-2 !py-1 !text-[22px] font-semibold !leading-tight !text-ink md:!text-[26px]"
      />
      <Area
        oneLine
        label="Qué necesita"
        value={lead.title}
        placeholder="Qué necesita"
        onCommit={(v) => set({ title: v })}
        className="-ml-2 mt-1"
      />
      <ContactActions name={lead.contactName} phone={lead.phone} email={lead.email} />

      {/* Cambio de etapa en 1 clic sin abrir menú lateral */}
      <div className="mt-4 flex flex-wrap items-center gap-1.5" role="group" aria-label="Etapa rápida">
        {OPEN_LEAD_STAGES.map((st) => {
          const active = lead.stage === st;
          return (
            <button
              key={st}
              type="button"
              aria-pressed={active}
              onClick={() => setStage(lead, st)}
              className={cx(
                "inline-flex h-9 items-center gap-1.5 rounded-[10px] px-3 text-[13px] font-semibold transition",
                active
                  ? "bg-div-soft text-div-ink shadow-sm"
                  : "bg-surface text-ink-3 shadow-sm hover:bg-hover hover:text-ink"
              )}
            >
              <LeadStageIcon stage={st} />
              {LEAD_STAGE_META[st].label}
            </button>
          );
        })}
      </div>

      {company && (
        <button
          type="button"
          onClick={() => openDetail("clientes", company.id)}
          className="mt-3 inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-ink-2 hover:text-ink hover:underline"
        >
          <Building2 className="h-3.5 w-3.5" />
          Ya es cliente: abrir la ficha de {company.companyName}
        </button>
      )}

      <Section
        title="Próximo paso"
        action={isOpen && <Btn onClick={() => completeLeadFollowUp(lead.id, 3)}>Hecho, repetir en 3 días</Btn>}
      >
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Field
            label="Próximo paso"
            value={lead.nextAction}
            placeholder="Qué toca hacer ahora"
            onCommit={(v) => set({ nextAction: v })}
            className="-ml-2"
          />
          <DateField
            label="Fecha del próximo paso"
            value={lead.nextFollowUp}
            onChange={(v) => set({ nextFollowUp: v })}
            className={`${quietDate} !w-[160px] shrink-0`}
          />
        </div>
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          {(
            [
              [0, "Hoy"],
              [1, "Mañana"],
              [3, "+3 días"],
              [7, "Próx. semana"],
            ] as const
          ).map(([days, label]) => {
            const target = isoDay(days);
            const active = lead.nextFollowUp === target;
            return (
              <button
                key={label}
                type="button"
                onClick={() => set({ nextFollowUp: target })}
                className={cx(
                  "inline-flex h-8 items-center rounded-lg px-2.5 text-[12.5px] font-semibold transition",
                  active
                    ? "bg-div-soft text-div-ink"
                    : "bg-hover text-ink-2 hover:text-ink"
                )}
              >
                {label}
              </button>
            );
          })}
        </div>
      </Section>

      <Section title="Notas">
        <Area
          label="Notas"
          value={lead.notes}
          placeholder="Contexto, necesidades y lo hablado en cada llamada"
          onCommit={(v) => set({ notes: v })}
          className="-ml-2"
        />
      </Section>

      <LeadActivitySection leadId={lead.id} />

      {docs.length > 0 && (
        <Section title={`Formación de ${division?.name ?? "la división"}`} meta={docs.length}>
          {docs.map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => openDetail("formacion", d.id)}
              className="-ml-2 flex h-11 w-full items-center gap-3 rounded-md px-2 text-left text-[14px] text-ink-2 hover:bg-hover hover:text-ink"
            >
              <FileText className="h-3.5 w-3.5 shrink-0 text-ink-3" />
              <span className="truncate">{d.title || "Sin título"}</span>
              <span className="ml-auto shrink-0 text-[12px] text-ink-4">
                {TRAINING_KINDS.find((k) => k.value === d.kind)?.label}
              </span>
            </button>
          ))}
        </Section>
      )}

      <Section title="Cierre">
        {lead.stage === "ganado" ? (
          <p className="text-[13px] text-ink-3">Ganada. El cliente y el proyecto ya están creados.</p>
        ) : (
          <div className="flex flex-wrap items-center gap-4">
            <Btn variant="primary" onClick={() => convertLeadToClientAndProject(lead.id)}>
              Convertir en cliente y proyecto
            </Btn>
            <span className="text-[12.5px] text-ink-3">Crea el cliente, el proyecto y la primera tarea.</span>
          </div>
        )}
      </Section>

      {/* Barra fija inferior en móvil para actuar con el pulgar sobre la marcha */}
      {(() => {
        const tel = telUrl(lead.phone);
        const wa = isMobile(lead.phone) ? whatsappUrl(lead.phone) : "";
        return (
          <div className="sticky bottom-0 -mx-5 mt-6 flex items-center gap-2 border-t border-line-subtle bg-surface px-4 py-3 pb-[max(12px,env(safe-area-inset-bottom))] shadow-up md:hidden">
            {tel && (
              <a
                href={tel}
                className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-[10px] bg-action px-3 text-[14px] font-semibold text-action-ink shadow-sm"
              >
                <Phone className="h-4 w-4" />
                Llamar
              </a>
            )}
            {wa && (
              <a
                href={wa}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-[10px] bg-hover px-3 text-[14px] font-semibold text-ink"
              >
                <MessageCircle className="h-4 w-4" />
                WhatsApp
              </a>
            )}
            {isOpen && (
              <button
                type="button"
                onClick={() => set({ nextFollowUp: isoDay(1) })}
                className="inline-flex h-11 flex-1 items-center justify-center rounded-[10px] bg-hover px-3 text-[14px] font-semibold text-ink"
              >
                Mañana
              </button>
            )}
          </div>
        );
      })()}
    </DetailPage>
  );
}

const ACTIVITY_ICON: Record<ActivityKind, React.ComponentType<{ className?: string }>> = {
  llamada: PhoneCall,
  email: Mail,
  reunion: Users,
  nota: MessageSquareText,
};

const ACTIVITY_KINDS: ActivityKind[] = ["llamada", "email", "reunion", "nota"];
const ACTIVITY_PROMPT: Record<ActivityKind, string> = {
  llamada: "Qué se habló en la llamada",
  email: "Qué decía el correo",
  reunion: "Qué se acordó en la reunión",
  nota: "Escribe la nota",
};

/** Lo hablado con la empresa de esta oportunidad. Se guarda en la base: lo ve todo el equipo. */
function LeadActivitySection({ leadId }: { leadId: string }) {
  const { showToast } = useCrm();
  const { items, loading, error } = useLeadActivities(leadId);
  const log = useLogActivity();
  const [kind, setKind] = useState<ActivityKind>("llamada");
  const [summary, setSummary] = useState("");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!summary.trim() || busy) return;
    setBusy(true);
    setFailed("");
    try {
      await log({ leadId, kind, summary });
      setSummary("");
      showToast("Actividad registrada");
    } catch (err) {
      setFailed(err instanceof Error ? err.message : "No se pudo apuntar la actividad");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Section title="Actividad" meta={items.length || undefined}>
      <form onSubmit={submit} className="mb-5">
        <div role="group" aria-label="Tipo de actividad" className="mb-2 flex gap-1.5 sm:flex-wrap">
          {ACTIVITY_KINDS.map((k) => {
            const Icon = ACTIVITY_ICON[k];
            return (
              <button
                key={k}
                type="button"
                aria-pressed={kind === k}
                onClick={() => setKind(k)}
                className={cx(
                  "flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[13.5px] transition max-sm:min-w-0 max-sm:flex-1 max-sm:justify-center max-sm:px-1",
                  kind === k ? "bg-btn font-semibold text-btn-ink" : "bg-hover font-medium text-ink-2 hover:text-ink"
                )}
              >
                <Icon className="h-3.5 w-3.5 max-sm:hidden" />
                {ACTIVITY_KIND_LABEL[k]}
              </button>
            );
          })}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder={ACTIVITY_PROMPT[kind]}
            aria-label="Resumen de actividad"
            className="h-10 min-w-0 flex-1 rounded-[10px] bg-hover px-3.5 text-[14px] text-ink placeholder:text-ink-4 focus:bg-surface focus:outline-none focus:ring-2 focus:ring-line-strong sm:min-w-[200px]"
          />
          <Btn type="submit" variant="primary" disabled={!summary.trim() || busy}>
            {busy ? "Guardando…" : "Registrar"}
          </Btn>
        </div>
        {(failed || error) && (
          <p role="alert" className="mt-2 rounded-[10px] bg-danger-soft px-3.5 py-2.5 text-[13.5px] text-danger">
            {failed || error}
          </p>
        )}
      </form>

      {items.length === 0 ? (
        <p className="text-[13.5px] text-ink-3">{loading ? "Cargando la actividad…" : "Sin actividad registrada todavía."}</p>
      ) : (
        <div className="divide-y divide-line-subtle">
          {items.map((act) => {
            const Icon = ACTIVITY_ICON[act.kind];
            return (
              <div key={act.id} className="flex items-start gap-3 py-3.5">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-hover text-ink-3">
                  <Icon className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 text-[13.5px]">
                    <span className="font-semibold text-ink">
                      {ACTIVITY_KIND_LABEL[act.kind]} · {act.authorName}
                    </span>
                    <span className="text-[12.5px] text-ink-4">{formatMessageTime(act.createdAt)}</span>
                  </div>
                  <p className="mt-1 text-[14px] leading-relaxed text-ink-2">{act.summary}</p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Section>
  );
}
