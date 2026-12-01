"use client";

// Oportunidades: lista agrupada por etapa (o tablero) y ficha a página completa.

import React, { useState } from "react";
import { Columns3, FileText, LayoutList, Plus, Trash2 } from "lucide-react";
import { useCrm } from "@/context/CrmContext";
import { LEAD_STAGE_META, SERVICE_TYPE_META, formatCurrency, formatDateES } from "@/lib/format";
import { isoDay } from "@/lib/id";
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

type Tab = "activas" | "ganadas" | "descartadas" | "todas";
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
  const { leads, detailId } = useCrm();
  const lead = leads.find((l) => l.id === detailId);
  return lead ? <LeadPage lead={lead} /> : <LeadList />;
}

function LeadList() {
  const { leads, divisions, getMember, openDetail, openCreate } = useCrm();
  const { division, inScope } = useScope();
  const setStage = useStageChange();
  const [tab, setTab] = useState<Tab>("activas");
  const [query, setQuery] = useState("");
  const [board, setBoard] = useState(false);
  const today = isoDay();

  const scoped = inScope(leads);
  const q = query.trim().toLowerCase();
  const shown = scoped.filter(
    (l) =>
      TAB_STAGES[tab].includes(l.stage) &&
      (!q || `${l.companyName} ${l.contactName} ${l.title}`.toLowerCase().includes(q))
  );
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
  const isDue = (l: Lead) => !!l.nextFollowUp && l.nextFollowUp <= today && OPEN_LEAD_STAGES.includes(l.stage);

  const row = (l: Lead) => (
    <>
      <Menu value={l.stage} options={leadStageOptions} onChange={(s) => setStage(l, s)} label="Etapa" className={cx(iconBtn, "-ml-1.5")}>
        <LeadStageIcon stage={l.stage} />
      </Menu>
      <span className="max-w-[38%] shrink-0 truncate font-medium text-ink">{l.companyName}</span>
      <span className="min-w-0 flex-1 truncate text-ink-3">{l.title}</span>
      {!division && (
        <span className="hidden w-24 shrink-0 truncate text-[12px] text-ink-3 xl:block">
          {divisions.find((d) => d.id === l.divisionId)?.name}
        </span>
      )}
      <span className={cx("w-14 shrink-0 text-right text-[12px] tabular-nums", isDue(l) ? "text-warn" : "text-ink-3")}>
        {l.nextFollowUp && formatDateES(l.nextFollowUp)}
      </span>
      <span className="w-20 shrink-0 text-right tabular-nums text-ink-2">{formatCurrency(l.estimatedValue)}</span>
      <MemberAvatar member={getMember(l.ownerId)} size="sm" />
    </>
  );

  return (
    <div className="flex h-full min-w-0 flex-col">
      <ViewHeader
        scope={division?.name}
        title="Oportunidades"
        left={
          <Tabs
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
      >
        <FilterInput value={query} onChange={setQuery} placeholder="Filtrar" />
        <button
          type="button"
          className={iconBtn}
          onClick={() => setBoard((b) => !b)}
          title={board ? "Ver como lista" : "Ver como tablero"}
          aria-label={board ? "Ver como lista" : "Ver como tablero"}
        >
          {board ? <LayoutList className="h-4 w-4" /> : <Columns3 className="h-4 w-4" />}
        </button>
        <Btn variant="primary" kbd="C" onClick={() => openCreate("lead")}>
          <Plus className="h-3.5 w-3.5" />
          Nueva
        </Btn>
      </ViewHeader>

      {board ? (
        <div className="flex min-h-0 flex-1 gap-3 overflow-x-auto bg-master p-4">
          {groups.map((g) => (
            <div
              key={g.key}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                const lead = leads.find((x) => x.id === e.dataTransfer.getData("text/plain"));
                if (lead && lead.stage !== g.key) setStage(lead, g.key as LeadStage);
              }}
              className="flex w-[272px] shrink-0 flex-col rounded-md bg-surface"
            >
              <div className="flex h-9 shrink-0 items-center gap-2 px-3 text-[12.5px] font-medium text-ink">
                {g.icon}
                {g.label}
                <span className="font-normal tabular-nums text-ink-4">{g.items.length}</span>
                <span className="ml-auto font-normal tabular-nums text-ink-3">{g.meta}</span>
              </div>
              <div className="min-h-0 flex-1 space-y-1.5 overflow-y-auto px-1.5 pb-1.5">
                {g.items.map((l) => (
                  <div
                    key={l.id}
                    draggable
                    onDragStart={(e) => e.dataTransfer.setData("text/plain", l.id)}
                    onClick={() => open(l)}
                    className="cursor-default rounded-md border border-line bg-canvas px-2.5 py-2 hover:border-line-strong"
                  >
                    <p className="truncate text-[13px] font-medium text-ink">{l.companyName}</p>
                    <p className="truncate text-[12.5px] text-ink-3">{l.title}</p>
                    <div className="mt-2 flex items-center gap-2 text-[12px] tabular-nums text-ink-2">
                      <span>{formatCurrency(l.estimatedValue)}</span>
                      <span className={cx("ml-auto", isDue(l) ? "text-warn" : "text-ink-3")}>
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
            <Field label="Valor estimado" type="number" value={String(lead.estimatedValue)} onCommit={(v) => set({ estimatedValue: Number(v) || 0 })} />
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
            <span className="px-1.5 text-[13px] text-ink-3">{formatDateES(lead.createdAt)}</span>
          </Prop>
        </>
      }
    >
      <Field
        label="Empresa"
        value={lead.companyName}
        onCommit={(v) => v.trim() && set({ companyName: v.trim() })}
        className="-ml-1.5 h-9 text-[20px] font-semibold"
      />
      <Field
        label="Qué necesita"
        value={lead.title}
        placeholder="Qué necesita"
        onCommit={(v) => set({ title: v })}
        className="-ml-1.5 mt-1 text-[14px] text-ink-2"
      />

      <Section
        title="Próximo paso"
        action={isOpen && <Btn onClick={() => completeLeadFollowUp(lead.id, 3)}>Hecho, repetir en 3 días</Btn>}
      >
        <div className="flex items-center gap-2">
          <Field
            label="Próximo paso"
            value={lead.nextAction}
            placeholder="Qué toca hacer ahora"
            onCommit={(v) => set({ nextAction: v })}
            className="-ml-1.5"
          />
          <Field
            label="Fecha del próximo paso"
            type="date"
            value={lead.nextFollowUp}
            onCommit={(v) => set({ nextFollowUp: v })}
            className="w-[140px] shrink-0"
          />
        </div>
      </Section>

      <Section title="Notas">
        <Area
          label="Notas"
          value={lead.notes}
          placeholder="Contexto, necesidades y lo hablado en cada llamada"
          onCommit={(v) => set({ notes: v })}
          className="-ml-1.5"
        />
      </Section>

      {docs.length > 0 && (
        <Section title={`Formación de ${division?.name ?? "la división"}`} meta={docs.length}>
          {docs.map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => openDetail("formacion", d.id)}
              className="-ml-1.5 flex h-8 w-full items-center gap-2 rounded-md px-1.5 text-left text-[13px] text-ink-2 hover:bg-hover hover:text-ink"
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
          <div className="flex flex-wrap items-center gap-3">
            <Btn variant="primary" onClick={() => convertLeadToClientAndProject(lead.id)}>
              Convertir en cliente y proyecto
            </Btn>
            <span className="text-[12.5px] text-ink-3">Crea el cliente, el proyecto y la primera tarea.</span>
          </div>
        )}
      </Section>
    </DetailPage>
  );
}
