"use client";

// Clientes: lista agrupada por estado y ficha con sus proyectos y su conversación.

import React, { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { useCrm } from "@/context/CrmContext";
import { CLIENT_HEALTH_META, CLIENT_STATUS_META, PROJECT_STATUS_META, formatDateES } from "@/lib/format";
import { Client } from "@/types/crm";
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
  ViewHeader,
} from "@/components/ui/kit";
import {
  CLIENT_STATUSES,
  ClientStatusDot,
  HealthDot,
  ProjectStatusIcon,
  clientStatusOptions,
  divisionOptions,
  healthOptions,
  memberOptions,
} from "@/components/ui/status";
import { MemberAvatar } from "@/components/ui/CalmPrimitives";
import { Thread } from "@/components/ui/Thread";
import { useScope } from "@/components/views/scope";

export function ClientesView() {
  const { clients, detailId } = useCrm();
  const client = clients.find((c) => c.id === detailId);
  return client ? <ClientPage client={client} /> : <ClientList />;
}

function ClientList() {
  const { clients, projects, divisions, getMember, openDetail, openCreate } = useCrm();
  const { division, inScope } = useScope();
  const [query, setQuery] = useState("");
  const scoped = inScope(clients);
  const q = query.trim().toLowerCase();
  const shown = scoped.filter(
    (c) => !q || `${c.companyName} ${c.contactName} ${c.sector}`.toLowerCase().includes(q)
  );
  const groups: Group<Client>[] = CLIENT_STATUSES.map((status) => ({
    key: status,
    label: CLIENT_STATUS_META[status].label,
    icon: <ClientStatusDot status={status} />,
    items: shown.filter((c) => c.status === status),
  }));

  return (
    <div className="flex h-full min-w-0 flex-col">
      <ViewHeader scope={division?.name ?? "Todas las divisiones"} title="Clientes">
        <FilterInput value={query} onChange={setQuery} placeholder="Filtrar" />
        <Btn variant="primary" kbd="C" onClick={() => openCreate("client")}>
          <Plus className="h-3.5 w-3.5" />
          Nuevo
        </Btn>
      </ViewHeader>
      <GroupedList
        groups={groups}
        onOpen={(c) => openDetail("clientes", c.id)}
        row={(c) => {
          const count = projects.filter((p) => p.clientId === c.id).length;
          return (
            <>
              <span title={CLIENT_HEALTH_META[c.health].label} className="flex w-4 justify-center">
                <HealthDot health={c.health} />
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate font-semibold text-ink">{c.companyName}</span>
                <span className="truncate text-[13.5px] text-ink-3">{c.contactName}</span>
              </span>
              {!division && (
                <span className="hidden w-28 shrink-0 truncate text-[13px] text-ink-3 xl:block">
                  {divisions.find((d) => d.id === c.divisionId)?.name}
                </span>
              )}
              <span className="hidden w-44 shrink-0 truncate text-[13px] text-ink-3 lg:block">{c.sector}</span>
              <span className="w-24 shrink-0 text-right text-[13px] tabular-nums text-ink-3">
                {count === 1 ? "1 proyecto" : `${count} proyectos`}
              </span>
              <span className="hidden sm:block">
                <MemberAvatar member={getMember(c.ownerId)} size="sm" />
              </span>
            </>
          );
        }}
        empty={
          <Empty>
            {scoped.length === 0
              ? `Aún no hay clientes${division ? ` en ${division.name}` : ""}. Aparecen al ganar una oportunidad, o créalos pulsando C.`
              : "Ningún cliente coincide con el filtro."}
          </Empty>
        }
      />
    </div>
  );
}

function ClientPage({ client }: { client: Client }) {
  const { updateClient, deleteClient, closeDetail, projects, team, getMember, divisions, openDetail, openCreate } = useCrm();
  const set = (patch: Partial<Client>) => updateClient(client.id, patch);
  const own = projects.filter((p) => p.clientId === client.id);
  const owner = getMember(client.ownerId);
  const division = divisions.find((d) => d.id === client.divisionId);

  return (
    <DetailPage
      crumbs={[division ? `${division.name}: clientes` : "Clientes", client.companyName]}
      onBack={closeDetail}
      actions={
        <Btn
          variant="danger"
          onClick={() => {
            if (window.confirm(`¿Eliminar a ${client.companyName} y sus proyectos?`)) {
              deleteClient(client.id);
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
          <Prop label="Estado">
            <Menu value={client.status} options={clientStatusOptions} onChange={(v) => set({ status: v })} label="Estado">
              <ClientStatusDot status={client.status} />
              <span className="truncate">{CLIENT_STATUS_META[client.status].label}</span>
            </Menu>
          </Prop>
          <Prop label="Relación">
            <Menu value={client.health} options={healthOptions} onChange={(v) => set({ health: v })} label="Relación">
              <HealthDot health={client.health} />
              <span className="truncate">{CLIENT_HEALTH_META[client.health].label}</span>
            </Menu>
          </Prop>
          <Prop label="Responsable">
            <Menu value={client.ownerId} options={memberOptions(team)} onChange={(v) => set({ ownerId: v })} label="Responsable">
              <MemberAvatar member={owner} size="sm" />
              <span className="truncate">{owner?.name ?? "Sin asignar"}</span>
            </Menu>
          </Prop>
          <Prop label="División">
            <Menu value={client.divisionId} options={divisionOptions(divisions)} onChange={(v) => set({ divisionId: v })} label="División">
              {division && <Dot tone={division.tone} />}
              <span className="truncate">{division?.name ?? "Sin división"}</span>
            </Menu>
          </Prop>
          <Prop label="Sector">
            <Field label="Sector" value={client.sector} placeholder="Sector" onCommit={(v) => set({ sector: v })} />
          </Prop>
          <PropDivider />
          <Prop label="Contacto">
            <Field label="Persona de contacto" value={client.contactName} placeholder="Nombre" onCommit={(v) => set({ contactName: v })} />
          </Prop>
          <Prop label="Correo">
            <Field label="Correo" type="email" value={client.email} placeholder="correo@empresa.com" onCommit={(v) => set({ email: v })} />
          </Prop>
          <Prop label="Teléfono">
            <Field label="Teléfono" type="tel" value={client.phone} placeholder="Teléfono" onCommit={(v) => set({ phone: v })} />
          </Prop>
          <PropDivider />
          <Prop label="Cliente desde">
            <span className="px-2 text-[13.5px] text-ink-3">{formatDateES(client.createdAt)}</span>
          </Prop>
        </>
      }
    >
      <Area
        oneLine
        label="Empresa"
        value={client.companyName}
        onCommit={(v) => v.trim() && set({ companyName: v.trim() })}
        className="-ml-2 !py-1 !text-[22px] font-semibold !leading-tight !text-ink md:!text-[26px]"
      />
      <Area
        label="Notas del cliente"
        value={client.notes}
        placeholder="Notas sobre el cliente"
        onCommit={(v) => set({ notes: v })}
        className="-ml-2 mt-3"
      />

      <Section
        title="Proyectos"
        meta={own.length}
        action={
          <Btn onClick={() => openCreate("project", { clientId: client.id })}>
            <Plus className="h-3.5 w-3.5" />
            Nuevo proyecto
          </Btn>
        }
      >
        {own.length === 0 && <p className="text-[13px] text-ink-3">Este cliente aún no tiene proyectos.</p>}
        {own.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => openDetail("proyectos", p.id)}
            className="-ml-2 flex h-12 w-full items-center gap-3 rounded-md px-2 text-left text-[14px] hover:bg-hover"
          >
            <ProjectStatusIcon status={p.status} />
            <span className="min-w-0 flex-1 truncate font-medium text-ink">{p.name}</span>
            <span className="shrink-0 text-[12px] text-ink-3">{PROJECT_STATUS_META[p.status].label}</span>
            <span className="w-14 shrink-0 text-right text-[12px] tabular-nums text-ink-3">
              {p.targetDate && formatDateES(p.targetDate)}
            </span>
          </button>
        ))}
      </Section>

      <Section title="Conversación">
        <Thread entityType="client" entityId={client.id} />
      </Section>
    </DetailPage>
  );
}
