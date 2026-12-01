"use client";

import React, { useState } from "react";
import { ArrowRight, Check, Clock } from "lucide-react";
import { useCrm } from "@/context/CrmContext";
import { formatCurrency } from "@/lib/format";
import { CrmTemplate } from "@/types/crm";
import { Modal, ServiceTag } from "@/components/ui/CalmPrimitives";

export function CatalogoView() {
  const {
    templates,
    clients,
    createProjectFromTemplate,
    openProjectDetail,
  } = useCrm();

  const [selectedTemplate, setSelectedTemplate] = useState<CrmTemplate | null>(
    null
  );
  const [clientId, setClientId] = useState(clients[0]?.id || "");
  const [customName, setCustomName] = useState("");

  const handleLaunch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTemplate || !clientId) return;
    const created = createProjectFromTemplate(
      selectedTemplate.id,
      clientId,
      customName
    );
    setSelectedTemplate(null);
    setCustomName("");
    if (created) {
      openProjectDetail(created.id);
    }
  };

  return (
    <div className="flex h-full flex-col overflow-y-auto bg-[#FDFDFC]">
      <header className="border-b border-[#EAEAE6] bg-white px-8 py-5">
        <h1 className="text-[22px] font-semibold tracking-tight text-[#18181B]">
          Catálogo de CRMs y Plantillas
        </h1>
        <p className="mt-0.5 text-[15px] text-[#71717A]">
          Tus CRMs ya creados listos para desplegar y tus bases a medida con tareas preconfiguradas.
        </p>
      </header>

      <div className="grid flex-1 grid-cols-1 divide-y divide-[#EAEAE6] lg:grid-cols-2 lg:divide-x">
        {templates.map((tpl) => (
          <div
            key={tpl.id}
            className="flex flex-col justify-between bg-[#FDFDFC] p-8 transition hover:bg-white lg:p-10"
          >
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <ServiceTag type={tpl.serviceType} />
                <span className="inline-flex items-center gap-1.5 text-[14px] text-[#71717A]">
                  <Clock className="h-4 w-4" />
                  <span>~{tpl.setupDays} días de entrega</span>
                </span>
              </div>

              <h2 className="mt-4 text-[22px] font-semibold tracking-tight text-[#18181B]">
                {tpl.name}
              </h2>
              <p className="mt-1 text-[14.5px] font-medium text-[#52525B]">
                {tpl.tagline}
              </p>
              <p className="mt-3 text-[15.5px] leading-relaxed text-[#52525B]">
                {tpl.description}
              </p>

              <ul className="mt-6 space-y-2.5">
                {tpl.features.map((feat) => (
                  <li
                    key={feat}
                    className="flex items-start gap-3 text-[15px] text-[#3F3F46]"
                  >
                    <Check className="mt-1 h-4 w-4 shrink-0 text-[#18181B]" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-8 flex items-center justify-between gap-4 border-t border-[#EAEAE6] pt-6">
              <div>
                <p className="text-[13px] text-[#71717A]">Precio base</p>
                <p className="font-display text-[22px] font-semibold tabular-nums text-[#18181B]">
                  {formatCurrency(tpl.basePrice)}
                </p>
              </div>
              <button
                onClick={() => {
                  setSelectedTemplate(tpl);
                  setClientId(clients[0]?.id || "");
                  setCustomName("");
                }}
                className="inline-flex items-center gap-2 rounded-lg bg-[#18181B] px-4 py-2.5 text-[14.5px] font-medium text-white transition hover:bg-[#27272A]"
              >
                <span>Usar plantilla</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Launch Modal */}
      <Modal
        open={Boolean(selectedTemplate)}
        onClose={() => setSelectedTemplate(null)}
        title={selectedTemplate ? `Desplegar ${selectedTemplate.name}` : ""}
        subtitle="Se creará el proyecto automáticamente junto con sus tareas base."
      >
        {selectedTemplate && (
          <form onSubmit={handleLaunch} className="space-y-4">
            <div>
              <label className="block text-[13.5px] font-medium text-[#52525B]">
                Cliente *
              </label>
              <select
                value={clientId}
                onChange={(e) => setClientId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#E4E4E0] bg-white px-3.5 py-2.5 text-[15px] focus:border-[#18181B] focus:outline-none"
              >
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.companyName} ({c.contactName})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[13.5px] font-medium text-[#52525B]">
                Nombre del proyecto (opcional)
              </label>
              <input
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder={`${selectedTemplate.name} · Cliente`}
                className="mt-1 w-full rounded-lg border border-[#E4E4E0] bg-white px-3.5 py-2.5 text-[15px] focus:border-[#18181B] focus:outline-none"
              />
            </div>

            <div className="rounded-lg border border-[#EAEAE6] bg-[#FAF9F7] p-4">
              <p className="text-[13.5px] font-medium text-[#52525B]">
                Tareas que se crearán ({selectedTemplate.defaultTasks.length}):
              </p>
              <ul className="mt-2 space-y-1 text-[14.5px] text-[#3F3F46]">
                {selectedTemplate.defaultTasks.map((t) => (
                  <li key={t}>• {t}</li>
                ))}
              </ul>
            </div>

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setSelectedTemplate(null)}
                className="rounded-lg px-4 py-2 text-[14.5px] font-medium text-[#52525B] hover:bg-[#F4F4F0]"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#18181B] px-5 py-2 text-[14.5px] font-medium text-white hover:bg-[#27272A]"
              >
                Crear proyecto
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
