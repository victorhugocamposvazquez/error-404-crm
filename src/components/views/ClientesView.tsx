"use client";

// Empresas: clientes, empresas con oportunidad abierta y empresas captadas en un solo lugar.
// Las captadas son las de Prospección: misma base, misma lista por páginas y misma ficha.

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowUpRight, Plus, Trash2 } from "lucide-react";
import { useCrm } from "@/context/CrmContext";
import {
  CLIENT_HEALTH_META,
  CLIENT_STATUS_META,
  LEAD_STAGE_META,
  PROJECT_STATUS_META,
  formatCurrency,
  formatDateES,
} from "@/lib/format";
import { Prospect } from "@/lib/prospects";
import { Client, Lead } from "@/types/crm";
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
  Pagination,
  Prop,
  PropDivider,
  Section,
  SlideOver,
  Tabs,
  ViewHeader,
} from "@/components/ui/kit";
import {
  CLIENT_STATUSES,
  ClientStatusDot,
  HealthDot,
  LeadStageIcon,
  OPEN_LEAD_STAGES,
  ProjectStatusIcon,
  clientStatusOptions,
  divisionOptions,
  healthOptions,
  memberOptions,
} from "@/components/ui/status";
import { MemberAvatar } from "@/components/ui/CalmPrimitives";
import { Thread } from "@/components/ui/Thread";
import { useScope } from "@/components/views/scope";
import { ProspectCard } from "@/components/prospects/ProspectCard";
import { ProspectPane, ProspectRow } from "@/components/prospects/parts";
import { PAGE, useProspectList, useProspectsApi, useVerticalScope } from "@/components/prospects/useProspects";
import { leadsOfClient } from "@/lib/companies";
import { ContactActions } from "@/components/ui/ContactActions";

type EmpresaTab = "clientes" | "oportunidades" | "prospectos";

export function ClientesView() {
  const { clients, detailId, closeDetail } = useCrm();
  const client = clients.find((c) => c.id === detailId);
  return (
    <>
      <EmpresaList />
      <SlideOver
        open={Boolean(client)}
        onClose={closeDetail}
        label={client ? `Empresa · ${client.companyName}` : "Empresa"}
      >
        {client && <ClientPage client={client} />}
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

type ClientSort = "nombre" | "proyectos" | "salud";

function EmpresaList() {
  const { clients, leads, projects, divisions, team, currentUser, divisionId, getMember, openDetail, openCreate, setActiveView } = useCrm();
  const { division, inScope } = useScope();
  const [tab, setTab] = useState<EmpresaTab>("clientes");
  const [query, setQuery] = useState("");
  const [ownerFilter, setOwnerFilter] = useState("todos");
  const [divFilter, setDivFilter] = useState("todas");
  const [sortBy, setSortBy] = useState<ClientSort>("nombre");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [selectedProspect, setSelectedProspect] = useState<Prospect | null>(null);
  const closeProspect = useCallback(() => setSelectedProspect(null), []);
  const list = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(query), 250);
    return () => clearTimeout(t);
  }, [query]);

  // Las empresas captadas que siguen abiertas: la misma base, lista y ficha que en Prospección.
  const api = useProspectsApi();
  const { ready, scope, divisionOf } = useVerticalScope(api);
  const prospectFilters = useMemo(() => ({ q: debouncedQuery, open: true }), [debouncedQuery]);
  const captured = useProspectList(api, prospectFilters, scope, ready);
  useEffect(() => setSelectedProspect(null), [division?.id, tab]);

  const scopedClients = inScope(clients);
  const scopedOpenLeads = inScope(leads).filter((l) => OPEN_LEAD_STAGES.includes(l.stage));
  const q = normText(query.trim());

  const projectCount = (clientId: string) => projects.filter((p) => p.clientId === clientId).length;
  const healthRank: Record<Client["health"], number> = { riesgo: 0, atencion: 1, excelente: 2 };

  const shownClients = scopedClients
    .filter(
      (c) =>
        (ownerFilter === "todos" || c.ownerId === ownerFilter) &&
        (division || divFilter === "todas" || c.divisionId === divFilter) &&
        (!q || normText(`${c.companyName} ${c.contactName} ${c.phone} ${c.email} ${c.sector}`).includes(q))
    )
    .sort((a, b) => {
      if (sortBy === "proyectos") return projectCount(b.id) - projectCount(a.id);
      if (sortBy === "salud") return healthRank[a.health] - healthRank[b.health];
      return a.companyName.localeCompare(b.companyName, "es");
    });
  const clientGroups: Group<Client>[] = CLIENT_STATUSES.map((status) => ({
    key: status,
    label: CLIENT_STATUS_META[status].label,
    icon: <ClientStatusDot status={status} />,
    items: shownClients.filter((c) => c.status === status),
  }));

  const shownLeads = scopedOpenLeads
    .filter(
      (l) =>
        (ownerFilter === "todos" || l.ownerId === ownerFilter) &&
        (division || divFilter === "todas" || l.divisionId === divFilter) &&
        (!q || normText(`${l.companyName} ${l.contactName} ${l.phone} ${l.email} ${l.title}`).includes(q))
    )
    .sort((a, b) => a.companyName.localeCompare(b.companyName, "es"));
  const leadGroups: Group<Lead>[] = [
    {
      key: "open",
      label: "Empresas con oportunidad abierta",
      items: shownLeads,
    },
  ];
  const hasFilters = ownerFilter !== "todos" || (!division && divFilter !== "todas") || !!query.trim();

  return (
    <div className="flex h-full min-w-0 flex-col">
      <ViewHeader
        scope={division?.name ?? "Todas las divisiones"}
        title="Empresas"
        left={
          <Tabs
            label="Qué empresas ver"
            value={tab}
            onChange={setTab}
            options={[
              { value: "clientes", label: "Clientes", count: scopedClients.length },
              { value: "oportunidades", label: "En oportunidad", count: scopedOpenLeads.length },
              { value: "prospectos", label: "Prospectos", count: captured.total },
            ]}
          />
        }
        search={<FilterInput value={query} onChange={setQuery} placeholder="Filtrar empresa o ciudad" />}
      >
        <Btn variant="primary" kbd="C" onClick={() => openCreate("client")}>
          <Plus className="h-3.5 w-3.5" />
          Nueva<span className="max-sm:hidden"> empresa</span>
        </Btn>
      </ViewHeader>

      {tab !== "prospectos" && (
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

          {tab === "clientes" && (
            <select
              aria-label="Ordenar clientes"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as ClientSort)}
              className="h-9 rounded-[10px] bg-surface px-3 text-[13.5px] font-medium text-ink shadow-sm outline-none transition hover:bg-hover focus:ring-2 focus:ring-div"
            >
              <option value="nombre">Ordenar: nombre A–Z</option>
              <option value="salud">Ordenar: atención primero</option>
              <option value="proyectos">Ordenar: más proyectos</option>
            </select>
          )}

          <button
            type="button"
            aria-pressed={ownerFilter === currentUser.id}
            onClick={() => setOwnerFilter((v) => (v === currentUser.id ? "todos" : currentUser.id))}
            className={
              ownerFilter === currentUser.id
                ? "inline-flex h-9 items-center rounded-[10px] bg-div-soft px-3 text-[13.5px] font-semibold text-div-ink shadow-sm transition"
                : "inline-flex h-9 items-center rounded-[10px] bg-surface px-3 text-[13.5px] font-semibold text-ink-2 shadow-sm transition hover:bg-hover hover:text-ink"
            }
          >
            Solo míos
          </button>

          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setOwnerFilter("todos");
                setDivFilter("todas");
                setQuery("");
              }}
              className="inline-flex h-9 items-center rounded-[10px] px-3 text-[13.5px] font-medium text-ink-3 transition hover:bg-hover hover:text-ink"
            >
              Limpiar
            </button>
          )}

          <span className="ml-auto text-[13px] font-medium tabular-nums text-ink-3">
            {tab === "clientes"
              ? `${shownClients.length} ${shownClients.length === 1 ? "cliente" : "clientes"}`
              : `${shownLeads.length} ${shownLeads.length === 1 ? "oportunidad" : "oportunidades"}`}
          </span>
        </div>
      )}

      {tab === "clientes" && (
        <GroupedList
          key="clientes"
          groups={clientGroups}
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
                <span className="hidden w-40 shrink-0 truncate text-[13px] text-ink-3 lg:block">{c.sector}</span>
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
            <Empty
              action={
                scopedClients.length === 0 && (
                  <Btn variant="outline" onClick={() => openCreate("client")}>
                    Nueva empresa
                  </Btn>
                )
              }
            >
              {scopedClients.length === 0
                ? `Aún no hay clientes${division ? ` en ${division.name}` : ""}. Aparecen al ganar una oportunidad o al crearlos.`
                : "Ningún cliente coincide con el filtro."}
            </Empty>
          }
        />
      )}

      {tab === "oportunidades" && (
        <GroupedList
          key="oportunidades"
          groups={leadGroups}
          onOpen={(l) => openDetail("captacion", l.id)}
          row={(l) => (
            <>
              <LeadStageIcon stage={l.stage} />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate font-semibold text-ink">{l.companyName}</span>
                <span className="truncate text-[13.5px] text-ink-3">
                  {l.contactName ? `${l.contactName} · ` : ""}
                  {l.title}
                </span>
              </span>
              <span className="hidden text-[13px] text-ink-3 md:block">{LEAD_STAGE_META[l.stage].label}</span>
              <span className="w-20 shrink-0 text-right tabular-nums text-ink-2">
                {formatCurrency(l.estimatedValue)}
              </span>
              <span className="hidden sm:block">
                <MemberAvatar member={getMember(l.ownerId)} size="sm" />
              </span>
            </>
          )}
          empty={
            <Empty>
              {scopedOpenLeads.length === 0
                ? "No hay empresas con oportunidades abiertas ahora mismo."
                : "Ninguna empresa coincide con el filtro."}
            </Empty>
          }
        />
      )}

      {tab === "prospectos" && (
        <div className="relative flex min-h-0 flex-1">
          <div ref={list} className="@container min-h-0 min-w-0 flex-1 overflow-y-auto px-4 pb-6 md:px-8 md:pb-8">
            {captured.error ? (
              <Empty>{captured.error}</Empty>
            ) : captured.total === 0 ? (
              <Empty
                action={
                  <Btn variant="outline" onClick={() => setActiveView("prospeccion", divisionId)}>
                    Ir a Prospección
                  </Btn>
                }
              >
                {captured.loading || !ready
                  ? "Cargando empresas captadas…"
                  : q
                  ? "Ninguna empresa captada coincide con el filtro."
                  : `No quedan empresas captadas por trabajar${division ? ` en ${division.name}` : ""}. Se suben desde Prospección.`}
              </Empty>
            ) : (
              <div className="overflow-hidden rounded-2xl bg-surface shadow-card">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-line-subtle px-4 py-3 text-[13.5px] text-ink-3 md:px-5">
                  <span className="min-w-0 flex-1 sm:basis-[260px]">
                    <span className="font-semibold tabular-nums text-ink">{captured.total.toLocaleString("es-ES")}</span> empresas
                    <span className="max-sm:hidden"> captadas</span> por trabajar<span className="max-sm:hidden">, de más a menos nota</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveView("prospeccion", divisionId)}
                    className="inline-flex shrink-0 items-center gap-1 font-semibold text-ink-2 hover:text-ink hover:underline"
                  >
                    <span className="max-sm:hidden">Filtrar y repartir en</span> Prospección
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className={captured.loading ? "opacity-60 transition-opacity" : "transition-opacity"}>
                  {captured.rows.map((p) => (
                    <ProspectRow
                      key={p.id}
                      prospect={p.id === selectedProspect?.id ? selectedProspect : p}
                      current={p.id === selectedProspect?.id}
                      onOpen={() => setSelectedProspect(p)}
                    />
                  ))}
                </div>
                <Pagination
                  page={captured.page}
                  totalPages={captured.pages}
                  totalItems={captured.total}
                  pageSize={PAGE}
                  loading={captured.loading}
                  onPageChange={(next) => {
                    captured.setPage(next);
                    list.current?.scrollTo({ top: 0 });
                  }}
                />
              </div>
            )}
          </div>
          <ProspectPane open={!!selectedProspect} onClose={closeProspect}>
            {selectedProspect && (
              <ProspectCard prospect={selectedProspect} api={api} divisionOf={divisionOf} onChange={setSelectedProspect} onClose={closeProspect} />
            )}
          </ProspectPane>
        </div>
      )}
    </div>
  );
}

function ClientPage({ client }: { client: Client }) {
  const { updateClient, deleteClient, closeDetail, leads, projects, team, getMember, divisions, openDetail, openCreate } = useCrm();
  const set = (patch: Partial<Client>) => updateClient(client.id, patch);
  const ownProjects = projects.filter((p) => p.clientId === client.id);
  const linkedLeads = leadsOfClient(client, leads);
  const owner = getMember(client.ownerId);
  const division = divisions.find((d) => d.id === client.divisionId);

  return (
    <DetailPage
      crumbs={[division ? `${division.name}: empresas` : "Empresas", client.companyName]}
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
          <Prop label="Empresa desde">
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
      <ContactActions name={client.contactName} phone={client.phone} email={client.email} />
      <Area
        label="Notas de la empresa"
        value={client.notes}
        placeholder="Notas sobre la empresa, contexto comercial y preferencias"
        onCommit={(v) => set({ notes: v })}
        className="-ml-2 mt-3"
      />

      <Section
        title="Oportunidades"
        meta={linkedLeads.length}
        action={
          <Btn onClick={() => openCreate("lead", { clientId: client.id })}>
            <Plus className="h-3.5 w-3.5" />
            Nueva oportunidad
          </Btn>
        }
      >
        {linkedLeads.length === 0 ? (
          <p className="text-[13.5px] text-ink-3">Esta empresa aún no tiene oportunidades.</p>
        ) : (
          linkedLeads.map((l) => (
            <button
              key={l.id}
              type="button"
              onClick={() => openDetail("captacion", l.id)}
              className="-ml-2 flex h-12 w-full items-center gap-3 rounded-md px-2 text-left text-[14px] hover:bg-hover"
            >
              <LeadStageIcon stage={l.stage} />
              <span className="min-w-0 flex-1 truncate font-medium text-ink">{l.title || l.companyName}</span>
              <span className="shrink-0 text-[12.5px] text-ink-3">{LEAD_STAGE_META[l.stage].label}</span>
              <span className="w-20 shrink-0 text-right text-[13px] tabular-nums text-ink-2">
                {formatCurrency(l.estimatedValue)}
              </span>
            </button>
          ))
        )}
      </Section>

      <Section
        title="Proyectos"
        meta={ownProjects.length}
        action={
          <Btn onClick={() => openCreate("project", { clientId: client.id })}>
            <Plus className="h-3.5 w-3.5" />
            Nuevo proyecto
          </Btn>
        }
      >
        {ownProjects.length === 0 && <p className="text-[13.5px] text-ink-3">Esta empresa aún no tiene proyectos.</p>}
        {ownProjects.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => openDetail("proyectos", p.id)}
            className="-ml-2 flex h-12 w-full items-center gap-3 rounded-md px-2 text-left text-[14px] hover:bg-hover"
          >
            <ProjectStatusIcon status={p.status} />
            <span className="min-w-0 flex-1 truncate font-medium text-ink">{p.name}</span>
            <span className="shrink-0 text-[12.5px] text-ink-3">{PROJECT_STATUS_META[p.status].label}</span>
            <span className="w-14 shrink-0 text-right text-[12.5px] tabular-nums text-ink-3">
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
