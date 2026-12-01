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
    <div className="flex h-full flex-col overflow-hidden bg-[#FDFDFC]">
      {/* Architectural Top Bar */}
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#EAEAE6] px-8 py-4">
        <div className="flex items-center gap-3">
          <h1 className="text-[20px] font-semibold tracking-tight text-[#18181B]">
            Captación
          </h1>
          <span className="text-[#D4D4CE]">/</span>
          <span className="text-[15px] text-[#71717A]">
            {filteredLeads.length} oportunidades
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A1A1AA]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filtrar empresa o contacto..."
              className="w-56 rounded-lg border border-[#E4E4E0] bg-white py-2 pl-9 pr-3 text-[14.5px] text-[#18181B] placeholder-[#A1A1AA] focus:border-[#18181B] focus:outline-none"
            />
          </div>

          <select
            value={ownerFilter}
            onChange={(e) => setOwnerFilter(e.target.value)}
            aria-label="Filtrar por responsable"
            className="rounded-lg border border-[#E4E4E0] bg-white px-3 py-2 text-[14px] font-medium text-[#52525B] focus:border-[#18181B] focus:outline-none"
          >
            <option value="todos">Todo el equipo</option>
            {team.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>

          <div className="inline-flex rounded-lg border border-[#E4E4E0] bg-[#F7F7F4] p-0.5">
            <button
              onClick={() => setViewMode("maestro")}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[13.5px] font-medium transition ${
                viewMode === "maestro"
                  ? "bg-white text-[#18181B] shadow-sm"
                  : "text-[#71717A] hover:text-[#18181B]"
              }`}
            >
              <LayoutList className="h-3.5 w-3.5" />
              <span>Lista</span>
            </button>
            <button
              onClick={() => setViewMode("tablero")}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[13.5px] font-medium transition ${
                viewMode === "tablero"
                  ? "bg-white text-[#18181B] shadow-sm"
                  : "text-[#71717A] hover:text-[#18181B]"
              }`}
            >
              <Columns3 className="h-3.5 w-3.5" />
              <span>Tablero</span>
            </button>
          </div>

          <button
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-[#18181B] px-4 py-2 text-[14.5px] font-medium text-white transition hover:bg-[#27272A]"
          >
            <Plus className="h-4 w-4" />
            <span>Nueva oportunidad</span>
          </button>
        </div>
      </header>

      {/* Swiss Underline Filter Tabs */}
      <div className="flex items-center gap-6 border-b border-[#EAEAE6] bg-white px-8">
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
            className={`border-b-2 py-3 text-[14.5px] font-medium transition ${
              serviceFilter === val
                ? "border-[#18181B] text-[#18181B]"
                : "border-transparent text-[#71717A] hover:text-[#18181B]"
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
          <div className="w-full shrink-0 overflow-y-auto border-b border-[#EAEAE6] bg-[#FAF9F7] lg:w-[400px] lg:border-b-0 lg:border-r">
            <div className="space-y-1 p-3">
              {filteredLeads.map((lead) => {
                const isSelected = selectedLead?.id === lead.id;
                return (
                  <button
                    key={lead.id}
                    onClick={() => setSelectedLeadId(lead.id)}
                    className={`block w-full rounded-xl px-4 py-4 text-left transition ${
                      isSelected
                        ? "bg-white shadow-[0_1px_2px_rgba(0,0,0,0.05)] ring-1 ring-black/[0.06]"
                        : "hover:bg-black/[0.03]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-[16px] font-semibold text-[#18181B]">
                        {lead.companyName}
                      </span>
                      <span className="shrink-0 text-[15px] font-semibold tabular-nums text-[#18181B]">
                        {formatCurrency(lead.estimatedValue)}
                      </span>
                    </div>
                    <p className="mt-1 line-clamp-1 text-[14.5px] text-[#52525B]">
                      {lead.title}
                    </p>
                    <div className="mt-2.5 flex items-center justify-between text-[13.5px] text-[#71717A]">
                      <StageDot stage={lead.stage} />
                      <span>Próx. {formatDateES(lead.nextFollowUp)}</span>
                    </div>
                  </button>
                );
              })}

              {filteredLeads.length === 0 && (
                <div className="px-4 py-12 text-center text-[15px] text-[#71717A]">
                  {leads.length === 0
                    ? "Aún no hay oportunidades. Crea la primera con «Nueva oportunidad»."
                    : "No hay oportunidades con este filtro."}
                </div>
              )}
            </div>
          </div>

          {/* Right Editorial Detail Pane */}
          <div className="flex-1 overflow-y-auto bg-[#FDFDFC] px-8 py-9 lg:px-14">
            {selectedLead ? (
              <div className="mx-auto max-w-2xl space-y-8">
                <div className="space-y-3 border-b border-[#EAEAE6] pb-7">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <ServiceTag type={selectedLead.serviceType} />
                      <StageDot stage={selectedLead.stage} />
                    </div>
                    <span className="font-display text-[24px] font-semibold tabular-nums text-[#18181B]">
                      {formatCurrency(selectedLead.estimatedValue)}
                    </span>
                  </div>
                  <h2 className="text-[28px] font-semibold tracking-tight text-[#18181B]">
                    {selectedLead.companyName}
                  </h2>
                  <p className="text-[16px] text-[#52525B]">
                    {selectedLead.title}
                  </p>
                </div>

                {/* Inline Stage Switcher (includes Descartado/Perdido + Delete) */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <p className="text-[13.5px] font-medium text-[#71717A]">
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
                      className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[13px] font-medium text-[#71717A] transition hover:bg-[#FEF2F2] hover:text-[#DC2626]"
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
                          className={`rounded-lg border px-3.5 py-2 text-[14px] font-medium transition ${
                            selectedLead.stage === st
                              ? st === "perdido"
                                ? "border-[#DC2626] bg-[#DC2626] text-white"
                                : "border-[#18181B] bg-[#18181B] text-white"
                              : "border-[#E4E4E0] bg-white text-[#52525B] hover:border-[#18181B] hover:text-[#18181B]"
                          }`}
                        >
                          {LEAD_STAGE_META[st].label}
                        </button>
                      )
                    )}
                  </div>
                </div>

                {/* Contact Metadata Grid */}
                <div className="grid grid-cols-1 gap-5 border-y border-[#EAEAE6] py-6 sm:grid-cols-2 text-[15px]">
                  <div>
                    <p className="text-[13px] text-[#71717A]">Contacto</p>
                    <p className="mt-0.5 font-medium text-[#18181B]">
                      {selectedLead.contactName}
                    </p>
                  </div>
                  <div>
                    <p className="text-[13px] text-[#71717A]">
                      Responsable y origen
                    </p>
                    <div className="mt-1 flex items-center gap-2">
                      <MemberAvatar
                        member={getMember(selectedLead.ownerId)}
                        size="sm"
                      />
                      <span className="text-[#18181B]">
                        {getMember(selectedLead.ownerId)?.name} ·{" "}
                        {selectedLead.source}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-[#3F3F46]">
                    <Mail className="h-4 w-4 text-[#71717A]" />
                    <span>{selectedLead.email}</span>
                  </div>
                  <div className="flex items-center gap-2 text-[#3F3F46]">
                    <Phone className="h-4 w-4 text-[#71717A]" />
                    <span>{selectedLead.phone || "Sin teléfono"}</span>
                  </div>
                </div>

                {/* Direct Inline Editing of Follow-up & Notes */}
                <div className="space-y-5">
                  <div className="flex items-center justify-between">
                    <span className="text-[14px] font-medium text-[#18181B]">
                      Seguimiento y notas
                    </span>
                    <button
                      onClick={() => completeLeadFollowUp(selectedLead.id, 3)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4E4E0] bg-white px-3 py-1.5 text-[13.5px] font-medium text-[#18181B] transition hover:border-[#18181B]"
                    >
                      <CalendarCheck2 className="h-4 w-4" />
                      <span>Marcar hecho (+3 días)</span>
                    </button>
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div className="sm:col-span-2">
                      <label className="block text-[13.5px] font-medium text-[#71717A]">
                        Próximo paso de seguimiento
                      </label>
                      <input
                        value={selectedLead.nextAction}
                        onChange={(e) =>
                          updateLead(selectedLead.id, {
                            nextAction: e.target.value,
                          })
                        }
                        className="mt-1.5 w-full rounded-lg border border-[#E4E4E0] bg-white px-3.5 py-2.5 text-[15px] text-[#18181B] focus:border-[#18181B] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[13.5px] font-medium text-[#71717A]">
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
                        className="mt-1.5 w-full rounded-lg border border-[#E4E4E0] bg-white px-3.5 py-2.5 text-[15px] text-[#18181B] focus:border-[#18181B] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[13.5px] font-medium text-[#71717A]">
                      Notas de captación
                    </label>
                    <textarea
                      rows={4}
                      value={selectedLead.notes}
                      onChange={(e) =>
                        updateLead(selectedLead.id, { notes: e.target.value })
                      }
                      className="mt-1.5 w-full rounded-lg border border-[#E4E4E0] bg-white px-3.5 py-3 text-[15.5px] leading-relaxed text-[#18181B] focus:border-[#18181B] focus:outline-none"
                    />
                  </div>
                </div>

                {/* 1-Click Conversion Strip */}
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#E4E4E0] bg-[#FAF9F7] px-6 py-5">
                  <div>
                    <p className="text-[15.5px] font-semibold text-[#18181B]">
                      ¿Listo para pasar a producción?
                    </p>
                    <p className="mt-0.5 text-[14px] text-[#71717A]">
                      Crea automáticamente el cliente, su proyecto y la primera tarea.
                    </p>
                  </div>
                  <button
                    onClick={() =>
                      convertLeadToClientAndProject(selectedLead.id)
                    }
                    className="inline-flex items-center gap-2 rounded-lg bg-[#18181B] px-4 py-2.5 text-[14.5px] font-medium text-white transition hover:bg-[#27272A]"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Convertir en cliente y proyecto</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="py-20 text-center text-[15.5px] text-[#71717A]">
                {leads.length === 0
                  ? "Aquí verás la ficha de cada oportunidad: etapa, contacto y próximo paso."
                  : "Selecciona una oportunidad a la izquierda para ver su ficha."}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="flex flex-1 gap-5 overflow-x-auto bg-[#FAF9F7] p-6">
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
                className={`flex w-[320px] shrink-0 flex-col rounded-xl border transition ${
                  isOver
                    ? "border-[#18181B] bg-white"
                    : "border-[#EAEAE6] bg-[#FDFDFC]"
                }`}
              >
                <div className="flex items-center justify-between border-b border-[#EAEAE6] px-4 py-3.5">
                  <div className="flex items-center gap-2">
                    <span className={`h-2 w-2 rounded-full ${meta.dot}`} />
                    <h3 className="text-[15px] font-semibold text-[#18181B]">
                      {meta.label}
                    </h3>
                    <span className="text-[13px] tabular-nums text-[#71717A]">
                      {stageLeads.length}
                    </span>
                  </div>
                  <span className="text-[13.5px] font-medium tabular-nums text-[#71717A]">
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
                      className={`cursor-grab rounded-lg border border-[#EAEAE6] bg-white p-4 transition hover:border-[#18181B]/40 active:cursor-grabbing ${
                        draggedLeadId === lead.id ? "opacity-50" : ""
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-[15.5px] font-semibold text-[#18181B]">
                          {lead.companyName}
                        </span>
                        <span className="shrink-0 text-[14.5px] font-semibold tabular-nums text-[#18181B]">
                          {formatCurrency(lead.estimatedValue)}
                        </span>
                      </div>
                      <p className="mt-1 text-[14px] text-[#52525B]">
                        {lead.title}
                      </p>
                      <div className="mt-3 flex items-center justify-between border-t border-[#F1F1ED] pt-2.5 text-[13px] text-[#71717A]">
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
              <label className="block text-[13.5px] font-medium text-[#52525B]">
                Empresa *
              </label>
              <input
                required
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Ej. Clínica Sol"
                className="mt-1 w-full rounded-lg border border-[#E4E4E0] bg-white px-3.5 py-2.5 text-[15px] focus:border-[#18181B] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[13.5px] font-medium text-[#52525B]">
                Contacto
              </label>
              <input
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                placeholder="Ej. Marta León"
                className="mt-1 w-full rounded-lg border border-[#E4E4E0] bg-white px-3.5 py-2.5 text-[15px] focus:border-[#18181B] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-[13.5px] font-medium text-[#52525B]">
              Necesidad / Alcance *
            </label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ej. CRM a medida para equipo comercial"
              className="mt-1 w-full rounded-lg border border-[#E4E4E0] bg-white px-3.5 py-2.5 text-[15px] focus:border-[#18181B] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-[13.5px] font-medium text-[#52525B]">
                Tipo de servicio
              </label>
              <select
                value={serviceType}
                onChange={(e) => setServiceType(e.target.value as ServiceType)}
                className="mt-1 w-full rounded-lg border border-[#E4E4E0] bg-white px-3.5 py-2.5 text-[15px] focus:border-[#18181B] focus:outline-none"
              >
                <option value="crm_medida">CRM a medida</option>
                <option value="crm_producto">CRM ya creado</option>
                <option value="proyecto_digital">Proyecto digital</option>
              </select>
            </div>
            <div>
              <label className="block text-[13.5px] font-medium text-[#52525B]">
                Valor estimado (€)
              </label>
              <input
                type="number"
                value={estimatedValue}
                onChange={(e) => setEstimatedValue(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#E4E4E0] bg-white px-3.5 py-2.5 text-[15px] focus:border-[#18181B] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-[13.5px] font-medium text-[#52525B]">
                Responsable
              </label>
              <select
                value={ownerId}
                onChange={(e) => setOwnerId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#E4E4E0] bg-white px-3.5 py-2.5 text-[15px] focus:border-[#18181B] focus:outline-none"
              >
                {team.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[13.5px] font-medium text-[#52525B]">
                Próximo seguimiento
              </label>
              <input
                type="date"
                value={nextFollowUp}
                onChange={(e) => setNextFollowUp(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#E4E4E0] bg-white px-3.5 py-2.5 text-[15px] focus:border-[#18181B] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-[13.5px] font-medium text-[#52525B]">
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#E4E4E0] bg-white px-3.5 py-2.5 text-[15px] focus:border-[#18181B] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[13.5px] font-medium text-[#52525B]">
                Origen
              </label>
              <input
                value={source}
                onChange={(e) => setSource(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#E4E4E0] bg-white px-3.5 py-2.5 text-[15px] focus:border-[#18181B] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="rounded-lg px-4 py-2 text-[14.5px] font-medium text-[#52525B] hover:bg-[#F4F4F0]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#18181B] px-5 py-2 text-[14.5px] font-medium text-white hover:bg-[#27272A]"
            >
              Guardar oportunidad
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
