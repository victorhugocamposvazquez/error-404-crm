"use client";

import React, { useMemo, useState } from "react";
import {
  CalendarCheck2,
  CheckCircle2,
  Columns3,
  LayoutList,
  Mail,
  Phone,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { useCrm } from "@/context/CrmContext";
import {
  ACTIVE_PIPELINE_STAGES,
  formatCurrency,
  formatDateES,
  LEAD_STAGE_META,
} from "@/lib/format";
import { Lead, LeadStage, ServiceType } from "@/types/crm";
import {
  MemberAvatar,
  Modal,
  ServiceTag,
  StageDot,
} from "@/components/ui/CalmPrimitives";

export function CaptacionView() {
  const {
    leads,
    team,
    getMember,
    addLead,
    updateLead,
    moveLeadStage,
    completeLeadFollowUp,
    deleteLead,
    convertLeadToClientAndProject,
    currentUser,
  } = useCrm();

  const [viewMode, setViewMode] = useState<"maestro" | "tablero">("maestro");
  const [search, setSearch] = useState("");
  const [serviceFilter, setServiceFilter] = useState<ServiceType | "todos">(
    "todos"
  );
  const [ownerFilter, setOwnerFilter] = useState<string>("todos");
  const [draggedLeadId, setDraggedLeadId] = useState<string | null>(null);
  const [dragOverStage, setDragOverStage] = useState<LeadStage | null>(null);
  const [selectedLeadId, setSelectedLeadId] = useState<string>(
    leads[0]?.id || ""
  );
  const [createOpen, setCreateOpen] = useState(false);

  // Create form state
  const [companyName, setCompanyName] = useState("");
  const [contactName, setContactName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [title, setTitle] = useState("");
  const [serviceType, setServiceType] = useState<ServiceType>("crm_medida");
  const [estimatedValue, setEstimatedValue] = useState("12000");
  const [source, setSource] = useState("LinkedIn");
  const [ownerId, setOwnerId] = useState(currentUser.id);
  const [nextFollowUp, setNextFollowUp] = useState("2026-12-03");
  const [nextAction, setNextAction] = useState("Llamada de descubrimiento");
  const [notes, setNotes] = useState("");

  const filteredLeads = useMemo(() => {
    const q = search.trim().toLowerCase();
    return leads.filter((l) => {
      if (serviceFilter !== "todos" && l.serviceType !== serviceFilter)
        return false;
      if (ownerFilter !== "todos" && l.ownerId !== ownerFilter) return false;
      if (!q) return true;
      return (
        l.companyName.toLowerCase().includes(q) ||
        l.contactName.toLowerCase().includes(q) ||
        l.title.toLowerCase().includes(q)
      );
    });
  }, [leads, search, serviceFilter, ownerFilter]);

  const selectedLead: Lead | undefined =
    filteredLeads.find((l) => l.id === selectedLeadId) || filteredLeads[0];

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyName.trim() || !title.trim()) return;
    addLead({
      companyName: companyName.trim(),
      contactName: contactName.trim() || "Contacto principal",
      email: email.trim() || "contacto@empresa.es",
      phone: phone.trim(),
      title: title.trim(),
      serviceType,
      stage: "nuevo",
      estimatedValue: Number(estimatedValue) || 0,
      source,
      ownerId,
      nextFollowUp,
      nextAction: nextAction.trim(),
      notes: notes.trim(),
    });
    setCompanyName("");
    setContactName("");
    setEmail("");
    setPhone("");
    setTitle("");
    setNotes("");
    setCreateOpen(false);
  };

  return (
    <div className="flex h-full flex-col overflow-hidden bg-canvas">
      {/* Architectural Top Bar */}
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-line px-6 py-2.5">
        <div className="flex items-center gap-3">
          <h1 className="text-[16px] font-semibold tracking-tight text-ink">
            Captación
          </h1>
          <span className="text-ink-4">/</span>
          <span className="text-[13.5px] text-ink-3">
            {filteredLeads.length} oportunidades
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-4" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filtrar empresa o contacto..."
              className="w-56 rounded-md border border-line bg-surface py-1.5 pl-9 pr-3 text-[13px] text-ink placeholder-ink-4 focus:border-ink focus:outline-none"
            />
          </div>

          <select
            value={ownerFilter}
            onChange={(e) => setOwnerFilter(e.target.value)}
            aria-label="Filtrar por responsable"
            className="rounded-md border border-line bg-surface px-3 py-1.5 text-[13px] font-medium text-ink-2 focus:border-ink focus:outline-none"
          >
            <option value="todos">Todo el equipo</option>
            {team.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>

          <div className="inline-flex rounded-md border border-line bg-rail p-0.5">
            <button
              onClick={() => setViewMode("maestro")}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[12.5px] font-medium transition ${
                viewMode === "maestro"
                  ? "bg-surface text-ink shadow-sm"
                  : "text-ink-3 hover:text-ink"
              }`}
            >
              <LayoutList className="h-3.5 w-3.5" />
              <span>Lista</span>
            </button>
            <button
              onClick={() => setViewMode("tablero")}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[12.5px] font-medium transition ${
                viewMode === "tablero"
                  ? "bg-surface text-ink shadow-sm"
                  : "text-ink-3 hover:text-ink"
              }`}
            >
              <Columns3 className="h-3.5 w-3.5" />
              <span>Tablero</span>
            </button>
          </div>

          <button
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-2 rounded-md bg-btn px-3 py-1.5 text-[13px] font-medium text-btn-ink transition hover:bg-btn-hover"
          >
            <Plus className="h-4 w-4" />
            <span>Nueva oportunidad</span>
          </button>
        </div>
      </header>

      {/* Swiss Underline Filter Tabs */}
      <div className="flex items-center gap-6 border-b border-line bg-surface px-6">
        {(
          [
            ["todos", "Todos"],
            ["crm_medida", "CRM a medida"],
            ["crm_producto", "CRM ya creado"],
            ["proyecto_digital", "Proyecto digital"],
          ] as const
        ).map(([val, label]) => (
          <button
            key={val}
            onClick={() => setServiceFilter(val)}
            className={`border-b-2 py-2 text-[13px] font-medium transition ${
              serviceFilter === val
                ? "border-ink text-ink"
                : "border-transparent text-ink-3 hover:text-ink"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* BODY: Master-Detail OR Clean Kanban */}
      {viewMode === "maestro" ? (
        <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
          {/* Left Master List */}
          <div className="w-full shrink-0 overflow-y-auto border-b border-line bg-master lg:w-[400px] lg:border-b-0 lg:border-r">
            <div className="space-y-1 p-3">
              {filteredLeads.map((lead) => {
                const isSelected = selectedLead?.id === lead.id;
                return (
                  <button
                    key={lead.id}
                    onClick={() => setSelectedLeadId(lead.id)}
                    className={`block w-full rounded-lg px-3 py-2.5 text-left transition ${
                      isSelected
                        ? "bg-surface ring-1 ring-line"
                        : "hover:bg-hover"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-[14px] font-semibold text-ink">
                        {lead.companyName}
                      </span>
                      <span className="shrink-0 text-[13.5px] font-semibold tabular-nums text-ink">
                        {formatCurrency(lead.estimatedValue)}
                      </span>
                    </div>
                    <p className="mt-1 line-clamp-1 text-[13px] text-ink-2">
                      {lead.title}
                    </p>
                    <div className="mt-2.5 flex items-center justify-between text-[12.5px] text-ink-3">
                      <StageDot stage={lead.stage} />
                      <span>Próx. {formatDateES(lead.nextFollowUp)}</span>
                    </div>
                  </button>
                );
              })}

              {filteredLeads.length === 0 && (
                <div className="px-3 py-10 text-center text-[13.5px] text-ink-3">
                  {leads.length === 0
                    ? "Aún no hay oportunidades. Crea la primera con «Nueva oportunidad»."
                    : "No hay oportunidades con este filtro."}
                </div>
              )}
            </div>
          </div>

          {/* Right Editorial Detail Pane */}
          <div className="flex-1 overflow-y-auto bg-canvas px-6 py-9 lg:px-14">
            {selectedLead ? (
              <div className="mx-auto max-w-2xl space-y-8">
                <div className="space-y-3 border-b border-line pb-7">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <ServiceTag type={selectedLead.serviceType} />
                      <StageDot stage={selectedLead.stage} />
                    </div>
                    <span className="font-display text-[20px] font-semibold tabular-nums text-ink">
                      {formatCurrency(selectedLead.estimatedValue)}
                    </span>
                  </div>
                  <h2 className="text-[22px] font-semibold tracking-tight text-ink">
                    {selectedLead.companyName}
                  </h2>
                  <p className="text-[14px] text-ink-2">
                    {selectedLead.title}
                  </p>
                </div>

                {/* Inline Stage Switcher (includes Descartado/Perdido + Delete) */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <p className="text-[12.5px] font-medium text-ink-3">
                      Etapa comercial
                    </p>
                    <button
                      onClick={() => {
                        if (
                          window.confirm(
                            `¿Eliminar la oportunidad "${selectedLead.companyName}"?`
                          )
                        ) {
                          deleteLead(selectedLead.id);
                        }
                      }}
                      className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[12px] font-medium text-ink-3 transition hover:bg-danger-soft hover:text-danger"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Eliminar</span>
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {[...ACTIVE_PIPELINE_STAGES, "perdido" as LeadStage].map(
                      (st) => (
                        <button
                          key={st}
                          onClick={() => moveLeadStage(selectedLead.id, st)}
                          className={`rounded-md border px-3 py-1.5 text-[13px] font-medium transition ${
                            selectedLead.stage === st
                              ? st === "perdido"
                                ? "border-danger bg-[#DC2626] text-btn-ink"
                                : "border-ink bg-btn text-btn-ink"
                              : "border-line bg-surface text-ink-2 hover:border-ink hover:text-ink"
                          }`}
                        >
                          {LEAD_STAGE_META[st].label}
                        </button>
                      )
                    )}
                  </div>
                </div>

                {/* Contact Metadata Grid */}
                <div className="grid grid-cols-1 gap-5 border-y border-line py-5 sm:grid-cols-2 text-[13.5px]">
                  <div>
                    <p className="text-[12px] text-ink-3">Contacto</p>
                    <p className="mt-0.5 font-medium text-ink">
                      {selectedLead.contactName}
                    </p>
                  </div>
                  <div>
                    <p className="text-[12px] text-ink-3">
                      Responsable y origen
                    </p>
                    <div className="mt-1 flex items-center gap-2">
                      <MemberAvatar
                        member={getMember(selectedLead.ownerId)}
                        size="sm"
                      />
                      <span className="text-ink">
                        {getMember(selectedLead.ownerId)?.name} ·{" "}
                        {selectedLead.source}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-ink-2">
                    <Mail className="h-4 w-4 text-ink-3" />
                    <span>{selectedLead.email}</span>
                  </div>
                  <div className="flex items-center gap-2 text-ink-2">
                    <Phone className="h-4 w-4 text-ink-3" />
                    <span>{selectedLead.phone || "Sin teléfono"}</span>
                  </div>
                </div>

                {/* Direct Inline Editing of Follow-up & Notes */}
                <div className="space-y-5">
                  <div className="flex items-center justify-between">
                    <span className="text-[13px] font-medium text-ink">
                      Seguimiento y notas
                    </span>
                    <button
                      onClick={() => completeLeadFollowUp(selectedLead.id, 3)}
                      className="inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-[12.5px] font-medium text-ink transition hover:border-ink"
                    >
                      <CalendarCheck2 className="h-4 w-4" />
                      <span>Marcar hecho (+3 días)</span>
                    </button>
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div className="sm:col-span-2">
                      <label className="block text-[12.5px] font-medium text-ink-3">
                        Próximo paso de seguimiento
                      </label>
                      <input
                        value={selectedLead.nextAction}
                        onChange={(e) =>
                          updateLead(selectedLead.id, {
                            nextAction: e.target.value,
                          })
                        }
                        className="mt-1.5 w-full rounded-md border border-line bg-surface px-3 py-1.5 text-[13.5px] text-ink focus:border-ink focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[12.5px] font-medium text-ink-3">
                        Fecha
                      </label>
                      <input
                        type="date"
                        value={selectedLead.nextFollowUp}
                        onChange={(e) =>
                          updateLead(selectedLead.id, {
                            nextFollowUp: e.target.value,
                          })
                        }
                        className="mt-1.5 w-full rounded-md border border-line bg-surface px-3 py-1.5 text-[13.5px] text-ink focus:border-ink focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[12.5px] font-medium text-ink-3">
                      Notas de captación
                    </label>
                    <textarea
                      rows={4}
                      value={selectedLead.notes}
                      onChange={(e) =>
                        updateLead(selectedLead.id, { notes: e.target.value })
                      }
                      className="mt-1.5 w-full rounded-md border border-line bg-surface px-3 py-2 text-[13.5px] leading-relaxed text-ink focus:border-ink focus:outline-none"
                    />
                  </div>
                </div>

                {/* 1-Click Conversion Strip */}
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-line bg-master px-6 py-3">
                  <div>
                    <p className="text-[13.5px] font-semibold text-ink">
                      ¿Listo para pasar a producción?
                    </p>
                    <p className="mt-0.5 text-[13px] text-ink-3">
                      Crea automáticamente el cliente, su proyecto y la primera tarea.
                    </p>
                  </div>
                  <button
                    onClick={() =>
                      convertLeadToClientAndProject(selectedLead.id)
                    }
                    className="inline-flex items-center gap-2 rounded-md bg-btn px-3 py-1.5 text-[13px] font-medium text-btn-ink transition hover:bg-btn-hover"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Convertir en cliente y proyecto</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="py-16 text-center text-[13.5px] text-ink-3">
                {leads.length === 0
                  ? "Aquí verás la ficha de cada oportunidad: etapa, contacto y próximo paso."
                  : "Selecciona una oportunidad a la izquierda para ver su ficha."}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="flex flex-1 gap-5 overflow-x-auto bg-master p-5">
          {ACTIVE_PIPELINE_STAGES.map((stage) => {
            const stageLeads = filteredLeads.filter((l) => l.stage === stage);
            const stageSum = stageLeads.reduce(
              (acc, l) => acc + l.estimatedValue,
              0
            );
            const meta = LEAD_STAGE_META[stage];

            const isOver = dragOverStage === stage;

            return (
              <div
                key={stage}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOverStage(stage);
                }}
                onDragLeave={() => setDragOverStage(null)}
                onDrop={(e) => {
                  e.preventDefault();
                  const id =
                    e.dataTransfer.getData("text/plain") || draggedLeadId;
                  if (id) moveLeadStage(id, stage);
                  setDraggedLeadId(null);
                  setDragOverStage(null);
                }}
                className={`flex w-[320px] shrink-0 flex-col rounded-lg border transition ${
                  isOver
                    ? "border-ink bg-surface"
                    : "border-line bg-canvas"
                }`}
              >
                <div className="flex items-center justify-between border-b border-line px-3 py-2.5">
                  <div className="flex items-center gap-2">
                    <span className={`h-2 w-2 rounded-full ${meta.dot}`} />
                    <h3 className="text-[13.5px] font-semibold text-ink">
                      {meta.label}
                    </h3>
                    <span className="text-[12px] tabular-nums text-ink-3">
                      {stageLeads.length}
                    </span>
                  </div>
                  <span className="text-[12.5px] font-medium tabular-nums text-ink-3">
                    {formatCurrency(stageSum)}
                  </span>
                </div>

                <div className="flex-1 space-y-2.5 overflow-y-auto p-3">
                  {stageLeads.map((lead) => (
                    <div
                      key={lead.id}
                      draggable
                      onDragStart={(e) => {
                        setDraggedLeadId(lead.id);
                        e.dataTransfer.setData("text/plain", lead.id);
                      }}
                      onDragEnd={() => {
                        setDraggedLeadId(null);
                        setDragOverStage(null);
                      }}
                      onClick={() => {
                        setSelectedLeadId(lead.id);
                        setViewMode("maestro");
                      }}
                      className={`cursor-grab rounded-md border border-line bg-surface p-4 transition hover:border-ink/40 active:cursor-grabbing ${
                        draggedLeadId === lead.id ? "opacity-50" : ""
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-[13.5px] font-semibold text-ink">
                          {lead.companyName}
                        </span>
                        <span className="shrink-0 text-[13px] font-semibold tabular-nums text-ink">
                          {formatCurrency(lead.estimatedValue)}
                        </span>
                      </div>
                      <p className="mt-1 text-[13px] text-ink-2">
                        {lead.title}
                      </p>
                      <div className="mt-3 flex items-center justify-between border-t border-line-subtle pt-2.5 text-[12px] text-ink-3">
                        <span>{formatDateES(lead.nextFollowUp)}</span>
                        <MemberAvatar
                          member={getMember(lead.ownerId)}
                          size="sm"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create Lead Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Nueva oportunidad"
        subtitle="Registra un nuevo lead en captación."
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-[12.5px] font-medium text-ink-2">
                Empresa *
              </label>
              <input
                required
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Ej. Clínica Sol"
                className="mt-1 w-full rounded-md border border-line bg-surface px-3 py-1.5 text-[13.5px] focus:border-ink focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[12.5px] font-medium text-ink-2">
                Contacto
              </label>
              <input
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                placeholder="Ej. Marta León"
                className="mt-1 w-full rounded-md border border-line bg-surface px-3 py-1.5 text-[13.5px] focus:border-ink focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-[12.5px] font-medium text-ink-2">
              Necesidad / Alcance *
            </label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ej. CRM a medida para equipo comercial"
              className="mt-1 w-full rounded-md border border-line bg-surface px-3 py-1.5 text-[13.5px] focus:border-ink focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-[12.5px] font-medium text-ink-2">
                Tipo de servicio
              </label>
              <select
                value={serviceType}
                onChange={(e) => setServiceType(e.target.value as ServiceType)}
                className="mt-1 w-full rounded-md border border-line bg-surface px-3 py-1.5 text-[13.5px] focus:border-ink focus:outline-none"
              >
                <option value="crm_medida">CRM a medida</option>
                <option value="crm_producto">CRM ya creado</option>
                <option value="proyecto_digital">Proyecto digital</option>
              </select>
            </div>
            <div>
              <label className="block text-[12.5px] font-medium text-ink-2">
                Valor estimado (€)
              </label>
              <input
                type="number"
                value={estimatedValue}
                onChange={(e) => setEstimatedValue(e.target.value)}
                className="mt-1 w-full rounded-md border border-line bg-surface px-3 py-1.5 text-[13.5px] focus:border-ink focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-[12.5px] font-medium text-ink-2">
                Responsable
              </label>
              <select
                value={ownerId}
                onChange={(e) => setOwnerId(e.target.value)}
                className="mt-1 w-full rounded-md border border-line bg-surface px-3 py-1.5 text-[13.5px] focus:border-ink focus:outline-none"
              >
                {team.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[12.5px] font-medium text-ink-2">
                Próximo seguimiento
              </label>
              <input
                type="date"
                value={nextFollowUp}
                onChange={(e) => setNextFollowUp(e.target.value)}
                className="mt-1 w-full rounded-md border border-line bg-surface px-3 py-1.5 text-[13.5px] focus:border-ink focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-[12.5px] font-medium text-ink-2">
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full rounded-md border border-line bg-surface px-3 py-1.5 text-[13.5px] focus:border-ink focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[12.5px] font-medium text-ink-2">
                Origen
              </label>
              <input
                value={source}
                onChange={(e) => setSource(e.target.value)}
                className="mt-1 w-full rounded-md border border-line bg-surface px-3 py-1.5 text-[13.5px] focus:border-ink focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="rounded-md px-3 py-1.5 text-[13px] font-medium text-ink-2 hover:bg-hover"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-md bg-btn px-4 py-1.5 text-[13px] font-medium text-btn-ink hover:bg-btn-hover"
            >
              Guardar oportunidad
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
