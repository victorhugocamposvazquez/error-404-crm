"use client";

// Empresas: prospectos (agencias captadas), oportunidades y clientes en un solo lugar y ficha unificada.

import React, { useEffect, useState } from "react";
import {
  ArrowUpRight,
  Ban,
  ExternalLink,
  Globe,
  Loader2,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { useCrm } from "@/context/CrmContext";
import {
  CLIENT_HEALTH_META,
  CLIENT_STATUS_META,
  LEAD_STAGE_META,
  PROJECT_STATUS_META,
  formatCurrency,
  formatDateES,
} from "@/lib/format";
import {
  ProspectAgency,
  fetchProspectsPage,
  getWhatsAppLink,
  markProspectStatus,
} from "@/lib/prospects";
import { isoDay } from "@/lib/id";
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
  iconBtn,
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

type EmpresaTab = "clientes" | "oportunidades" | "prospectos";
const PROSPECTS_PAGE_SIZE = 50;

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

function EmpresaList() {
  const {
    clients,
    leads,
    projects,
    divisions,
    currentUser,
    getMember,
    openDetail,
    openCreate,
    addLead,
    showToast,
    remoteSession,
  } = useCrm();
  const { division, inScope } = useScope();
  const [tab, setTab] = useState<EmpresaTab>("clientes");
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [prospectPage, setProspectPage] = useState(1);
  const [prospectItems, setProspectItems] = useState<ProspectAgency[]>([]);
  const [prospectTotal, setProspectTotal] = useState(0);
  const [prospectLoading, setProspectLoading] = useState(false);
  const [selectedProspect, setSelectedProspect] = useState<ProspectAgency | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedQuery(query);
      setProspectPage(1);
    }, 250);
    return () => clearTimeout(t);
  }, [query]);

  useEffect(() => {
    let active = true;
    setProspectLoading(true);
    fetchProspectsPage({
      client: remoteSession?.client ?? null,
      workspaceId: remoteSession?.workspaceId ?? null,
      page: prospectPage,
      pageSize: PROSPECTS_PAGE_SIZE,
      query: debouncedQuery,
    }).then(({ items, total }) => {
      if (!active) return;
      setProspectItems(items);
      setProspectTotal(total);
      setProspectLoading(false);
    });
    return () => {
      active = false;
    };
  }, [remoteSession, prospectPage, debouncedQuery]);

  const scopedClients = inScope(clients);
  const scopedOpenLeads = inScope(leads).filter((l) => OPEN_LEAD_STAGES.includes(l.stage));
  const q = query.trim().toLowerCase();

  const shownClients = scopedClients.filter(
    (c) => !q || `${c.companyName} ${c.contactName} ${c.sector}`.toLowerCase().includes(q)
  );
  const clientGroups: Group<Client>[] = CLIENT_STATUSES.map((status) => ({
    key: status,
    label: CLIENT_STATUS_META[status].label,
    icon: <ClientStatusDot status={status} />,
    items: shownClients.filter((c) => c.status === status),
  }));

  const shownLeads = scopedOpenLeads.filter(
    (l) => !q || `${l.companyName} ${l.contactName} ${l.title}`.toLowerCase().includes(q)
  );
  const leadGroups: Group<Lead>[] = [
    {
      key: "open",
      label: "Empresas con oportunidad abierta",
      items: shownLeads,
    },
  ];

  const totalProspectPages = Math.max(1, Math.ceil(prospectTotal / PROSPECTS_PAGE_SIZE));

  const promoteProspect = async (p: ProspectAgency) => {
    const wa = getWhatsAppLink(p);
    const notesParts = [
      p.website ? `Web: ${p.website}` : "",
      p.city ? `Ciudad: ${p.city}${p.province ? ` (${p.province})` : ""}` : "",
      p.address ? `Dirección: ${p.address}` : "",
      wa ? `WhatsApp: ${wa}` : "",
      p.cif ? `CIF: ${p.cif}${p.legalName ? ` · ${p.legalName}` : ""}` : "",
      p.instagramUrl ? `Instagram: ${p.instagramUrl}` : "",
      p.linkedinUrl ? `LinkedIn: ${p.linkedinUrl}` : "",
      p.cms ? `CMS: ${p.cms}` : "",
      p.realEstateSoftware?.length ? `Software: ${p.realEstateSoftware.join(", ")}` : "",
    ].filter(Boolean);

    addLead({
      divisionId: division?.id || divisions[0]?.id || "",
      companyName: p.companyName,
      title: `Captación · ${p.sector} (${p.city})`,
      contactName: "Dirección",
      email: p.email,
      phone: p.phone,
      serviceType: "crm_producto",
      stage: "nuevo",
      estimatedValue: 4900,
      source: p.source,
      ownerId: currentUser.id,
      nextFollowUp: isoDay(1),
      nextAction: wa ? "Primer contacto por WhatsApp o llamada" : "Primera llamada de presentación",
      notes: notesParts.join("\n"),
    });

    await markProspectStatus(
      remoteSession?.client ?? null,
      remoteSession?.workspaceId ?? null,
      p.id,
      "promoted"
    );
    setProspectItems((prev) => prev.filter((item) => item.id !== p.id));
    setProspectTotal((t) => Math.max(0, t - 1));
    if (selectedProspect?.id === p.id) setSelectedProspect(null);
    showToast(`${p.companyName} pasada a Oportunidades`);
  };

  const discardProspect = async (p: ProspectAgency, status: "discarded" | "do_not_contact") => {
    await markProspectStatus(
      remoteSession?.client ?? null,
      remoteSession?.workspaceId ?? null,
      p.id,
      status
    );
    setProspectItems((prev) => prev.filter((item) => item.id !== p.id));
    setProspectTotal((t) => Math.max(0, t - 1));
    if (selectedProspect?.id === p.id) setSelectedProspect(null);
    showToast(status === "do_not_contact" ? `${p.companyName} marcada como no contactar` : `${p.companyName} descartada`);
  };

  return (
    <div className="flex h-full min-w-0 flex-col">
      <ViewHeader
        scope={division?.name ?? "Todas las divisiones"}
        title="Empresas"
        left={
          <Tabs
            value={tab}
            onChange={setTab}
            options={[
              { value: "clientes", label: "Clientes", count: scopedClients.length },
              { value: "oportunidades", label: "En oportunidad", count: scopedOpenLeads.length },
              { value: "prospectos", label: "Prospectos", count: prospectTotal },
            ]}
          />
        }
      >
        <FilterInput value={query} onChange={setQuery} placeholder="Filtrar empresa o ciudad" />
        <Btn variant="primary" kbd="C" onClick={() => openCreate("client")}>
          <Plus className="h-3.5 w-3.5" />
          Nueva empresa
        </Btn>
      </ViewHeader>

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
        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-6 md:px-8 md:pb-8">
          {prospectLoading && prospectItems.length === 0 ? (
            <div className="flex items-center justify-center gap-2 rounded-2xl bg-surface py-16 text-[14.5px] text-ink-3 shadow-card">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Cargando prospectos…</span>
            </div>
          ) : prospectItems.length === 0 ? (
            <Empty>No hay prospectos que coincidan con este filtro.</Empty>
          ) : (
            <div className="overflow-hidden rounded-2xl bg-surface shadow-card">
              <div className="flex items-center justify-between border-b border-line-subtle px-5 py-3 text-[13px] text-ink-3">
                <span>Agencias y empresas captadas · pulsa una fila para abrir su ficha lateral</span>
                <span className="tabular-nums font-medium text-ink-2">
                  {prospectTotal.toLocaleString("es-ES")} disponibles
                </span>
              </div>
              <div className="divide-y divide-line-subtle">
                {prospectItems.map((p) => {
                  const wa = getWhatsAppLink(p);
                  return (
                    <div
                      key={p.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => setSelectedProspect(p)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setSelectedProspect(p);
                        }
                      }}
                      className="flex cursor-pointer flex-wrap items-center gap-3 px-5 py-3.5 transition hover:bg-hover sm:flex-nowrap"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <p className="truncate text-[14.5px] font-semibold text-ink">
                            {p.companyName}
                          </p>
                          {typeof p.score === "number" && p.score > 0 && (
                            <span className="shrink-0 text-[12.5px] font-semibold tabular-nums text-ink-3">
                              {p.score}/100
                            </span>
                          )}
                        </div>
                        <p className="truncate text-[13px] text-ink-3">
                          {p.city}
                          {p.email ? ` · ${p.email}` : ""}
                          {p.cif ? ` · ${p.cif}` : ""}
                        </p>
                      </div>
                      <div
                        className="flex shrink-0 items-center gap-2"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {p.phone && (
                          <a
                            href={`tel:${p.phone}`}
                            className="inline-flex h-9 items-center gap-1.5 rounded-[10px] bg-hover px-3 text-[13px] font-medium tabular-nums text-ink-2 transition hover:text-ink"
                          >
                            <Phone className="h-3.5 w-3.5" />
                            <span className="hidden md:inline">{p.phone}</span>
                          </a>
                        )}
                        {wa && (
                          <a
                            href={wa}
                            target="_blank"
                            rel="noreferrer"
                            title="Abrir WhatsApp"
                            className="inline-flex h-9 items-center gap-1 rounded-[10px] bg-hover px-2.5 text-[13px] text-[#16A34A] transition hover:opacity-80"
                          >
                            <MessageCircle className="h-3.5 w-3.5" />
                          </a>
                        )}
                        {p.website && (
                          <a
                            href={p.website}
                            target="_blank"
                            rel="noreferrer"
                            title="Abrir web"
                            className="inline-flex h-9 items-center gap-1 rounded-[10px] bg-hover px-2.5 text-[13px] text-ink-3 transition hover:text-ink"
                          >
                            <Globe className="h-3.5 w-3.5" />
                          </a>
                        )}
                        <Btn variant="action" onClick={() => promoteProspect(p)}>
                          Pasar a oportunidad
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </Btn>
                      </div>
                    </div>
                  );
                })}
              </div>

              <Pagination
                page={prospectPage}
                totalPages={totalProspectPages}
                totalItems={prospectTotal}
                pageSize={PROSPECTS_PAGE_SIZE}
                loading={prospectLoading}
                onPageChange={(next) => {
                  setProspectPage(next);
                  setSelectedProspect(null);
                }}
              />
            </div>
          )}
        </div>
      )}

      {/* Ventana lateral deslizante (50% pantalla) para cada prospecto */}
      <SlideOver
        open={Boolean(selectedProspect)}
        onClose={() => setSelectedProspect(null)}
        label={selectedProspect ? `Prospecto · ${selectedProspect.companyName}` : "Prospecto"}
      >
        {selectedProspect && (
          <ProspectDrawer
            prospect={selectedProspect}
            onClose={() => setSelectedProspect(null)}
            onPromote={() => promoteProspect(selectedProspect)}
            onDiscard={(status) => discardProspect(selectedProspect, status)}
          />
        )}
      </SlideOver>
    </div>
  );
}

function ProspectDrawer({
  prospect,
  onClose,
  onPromote,
  onDiscard,
}: {
  prospect: ProspectAgency;
  onClose: () => void;
  onPromote: () => void;
  onDiscard: (status: "discarded" | "do_not_contact") => void;
}) {
  const wa = getWhatsAppLink(prospect);
  const mapsUrl =
    prospect.googleMapsUrl ||
    (prospect.lat && prospect.lng
      ? `https://www.google.com/maps/search/?api=1&query=${prospect.lat},${prospect.lng}`
      : "");

  return (
    <div className="flex h-full min-w-0 flex-col bg-canvas">
      <header className="relative z-10 flex h-[60px] shrink-0 items-center gap-2 bg-surface px-4 shadow-sm">
        <button
          type="button"
          onClick={onClose}
          title="Cerrar panel (Esc)"
          aria-label="Cerrar"
          className={iconBtn}
        >
          <X className="h-4 w-4" />
        </button>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[14px] font-semibold text-ink">{prospect.companyName}</p>
          <p className="truncate text-[12.5px] text-ink-3">
            {prospect.sector} · {prospect.city}
          </p>
        </div>
        <Btn variant="action" onClick={onPromote}>
          Pasar a oportunidad
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Btn>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto p-5 md:p-6">
        <div className="space-y-5">
          {/* Identidad y puntuación */}
          <div className="rounded-2xl bg-surface p-5 shadow-card">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <h2 className="text-[21px] font-semibold leading-tight text-ink">
                  {prospect.companyName}
                </h2>
                {(prospect.legalName || prospect.cif) && (
                  <p className="mt-1 text-[14px] text-ink-3">
                    {[prospect.legalName, prospect.cif ? `CIF ${prospect.cif}` : ""]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                )}
              </div>
              {typeof prospect.score === "number" && (
                <div className="shrink-0 text-right tabular-nums">
                  <span className="text-[22px] font-bold text-ink">{prospect.score}</span>
                  <span className="text-[13px] text-ink-3">/100</span>
                </div>
              )}
            </div>

            {(prospect.address || prospect.city) && (
              <p className="mt-3 flex items-center gap-2 text-[14.5px] text-ink-2">
                <MapPin className="h-4 w-4 shrink-0 text-ink-3" />
                <span>
                  {[prospect.address, prospect.postalCode, prospect.city, prospect.province]
                    .filter(Boolean)
                    .join(", ")}
                </span>
                {mapsUrl && (
                  <a
                    href={mapsUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[13px] text-ink-3 underline hover:text-ink"
                  >
                    Mapa <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </p>
            )}

            {/* Acciones rápidas de contacto */}
            <div className="mt-4 flex flex-wrap gap-2">
              {prospect.phone && (
                <a
                  href={`tel:${prospect.phone.replace(/\s+/g, "")}`}
                  className="inline-flex h-10 items-center gap-2 rounded-[10px] bg-hover px-3.5 text-[14px] font-semibold tabular-nums text-ink transition hover:opacity-85"
                >
                  <Phone className="h-4 w-4" />
                  {prospect.phone}
                </a>
              )}
              {wa && (
                <a
                  href={wa}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-10 items-center gap-2 rounded-[10px] bg-[#16A34A]/10 px-3.5 text-[14px] font-semibold text-[#15803D] transition hover:bg-[#16A34A]/15"
                >
                  <MessageCircle className="h-4 w-4" />
                  WhatsApp
                </a>
              )}
              {prospect.email && (
                <a
                  href={`mailto:${prospect.email}`}
                  className="inline-flex h-10 items-center gap-2 rounded-[10px] bg-hover px-3.5 text-[14px] font-medium text-ink transition hover:opacity-85"
                >
                  <Mail className="h-4 w-4 text-ink-3" />
                  <span>{prospect.email}</span>
                  {prospect.emailMxValid === true && (
                    <span className="text-[11.5px] font-semibold text-[#16A34A]">MX</span>
                  )}
                </a>
              )}
            </div>
          </div>

          {/* Canales y presencia digital */}
          <div className="rounded-2xl bg-surface p-5 shadow-card">
            <h3 className="text-[13.5px] font-semibold uppercase tracking-wider text-ink-3">
              Web y redes sociales
            </h3>
            <dl className="mt-3 space-y-2.5 text-[14.5px]">
              <div className="flex items-center justify-between gap-4">
                <dt className="text-ink-3">Sitio web</dt>
                <dd className="min-w-0 truncate text-right">
                  {prospect.website ? (
                    <a
                      href={prospect.website}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-ink underline hover:opacity-80"
                    >
                      <span className="truncate">{prospect.website}</span>
                      <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                    </a>
                  ) : (
                    <span className="text-ink-4">Sin web registrada</span>
                  )}
                </dd>
              </div>
              {prospect.instagramUrl && (
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-ink-3">Instagram</dt>
                  <dd className="truncate">
                    <a href={prospect.instagramUrl} target="_blank" rel="noreferrer" className="text-ink underline">
                      Abrir perfil
                    </a>
                  </dd>
                </div>
              )}
              {prospect.linkedinUrl && (
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-ink-3">LinkedIn</dt>
                  <dd className="truncate">
                    <a href={prospect.linkedinUrl} target="_blank" rel="noreferrer" className="text-ink underline">
                      Abrir empresa
                    </a>
                  </dd>
                </div>
              )}
              {prospect.facebookUrl && (
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-ink-3">Facebook</dt>
                  <dd className="truncate">
                    <a href={prospect.facebookUrl} target="_blank" rel="noreferrer" className="text-ink underline">
                      Abrir página
                    </a>
                  </dd>
                </div>
              )}
            </dl>
          </div>

          {/* Señales técnicas y comerciales */}
          <div className="rounded-2xl bg-surface p-5 shadow-card">
            <h3 className="text-[13.5px] font-semibold uppercase tracking-wider text-ink-3">
              Diagnóstico comercial
            </h3>
            <div className="mt-3 grid grid-cols-2 gap-3 text-[14px]">
              <div>
                <p className="text-[12.5px] text-ink-3">CMS / Tecnología</p>
                <p className="font-medium text-ink">{prospect.cms || "No detectado"}</p>
              </div>
              <div>
                <p className="text-[12.5px] text-ink-3">Software inmobiliario</p>
                <p className="font-medium text-ink">
                  {prospect.realEstateSoftware?.length
                    ? prospect.realEstateSoftware.join(", ")
                    : "Ninguno detectado"}
                </p>
              </div>
              <div>
                <p className="text-[12.5px] text-ink-3">Tipo de agencia</p>
                <p className="font-medium text-ink">
                  {prospect.isFranchise
                    ? `Franquicia (${prospect.franchiseName || "Red"})`
                    : "Independiente"}
                </p>
              </div>
              {prospect.googleRating && (
                <div>
                  <p className="text-[12.5px] text-ink-3">Google Maps</p>
                  <p className="font-medium tabular-nums text-ink">
                    {prospect.googleRating} ★ ({prospect.googleReviews ?? 0} reseñas)
                  </p>
                </div>
              )}
            </div>

            {prospect.reasons && prospect.reasons.length > 0 && (
              <ul className="mt-4 space-y-1.5 border-t border-line-subtle pt-3 text-[13.5px] text-ink-2">
                {prospect.reasons.map((r, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-ink-3" />
                    <span>{r}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Acciones secundarias */}
          <div className="flex items-center justify-between pt-1">
            <button
              type="button"
              onClick={() => onDiscard("do_not_contact")}
              className="inline-flex items-center gap-1.5 text-[13.5px] font-medium text-[#DC2626] hover:underline"
            >
              <Ban className="h-3.5 w-3.5" />
              No contactar (opt-out)
            </button>
            <Btn variant="outline" onClick={() => onDiscard("discarded")}>
              Descartar
            </Btn>
          </div>
        </div>
      </div>
    </div>
  );
}

function ClientPage({ client }: { client: Client }) {
  const { updateClient, deleteClient, closeDetail, leads, projects, team, getMember, divisions, openDetail, openCreate } = useCrm();
  const set = (patch: Partial<Client>) => updateClient(client.id, patch);
  const ownProjects = projects.filter((p) => p.clientId === client.id);
  const linkedLeads = leads.filter(
    (l) => l.companyName.trim().toLowerCase() === client.companyName.trim().toLowerCase()
  );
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
          <Btn onClick={() => openCreate("lead")}>
            <Plus className="h-3.5 w-3.5" />
            Nueva oportunidad
          </Btn>
        }
      >
        {linkedLeads.length === 0 ? (
          <p className="text-[13.5px] text-ink-3">Sin oportunidades registradas con este nombre de empresa.</p>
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
