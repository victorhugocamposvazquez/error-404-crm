"use client";

import React, { useState } from "react";
import { ArrowRight, Check, Clock } from "lucide-react";
import { useCrm } from "@/context/CrmContext";
import { formatCurrency } from "@/lib/format";
import { CrmTemplate } from "@/types/crm";
import { Modal, ServiceTag } from "@/components/ui/CalmPrimitives";
import { SelectMenu } from "@/components/ui/kit";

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
    <div className="flex h-full flex-col overflow-y-auto bg-canvas">
      <header className="px-4 pb-4 pt-4 md:px-8 md:pb-5 md:pt-8">
        <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.02em] text-ink md:text-[30px]">
          Catálogo<span className="max-sm:hidden"> de CRMs y plantillas</span>
        </h1>
        <p className="mt-0.5 text-[13.5px] text-ink-3">
          Tus CRMs ya creados listos para desplegar y tus bases a medida con tareas preconfiguradas.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-4 px-4 pb-8 md:px-8 lg:grid-cols-2">
        {templates.map((tpl) => (
          <div
            key={tpl.id}
            className="flex flex-col justify-between rounded-2xl bg-surface p-6 shadow-card transition hover:shadow-raised lg:p-8"
          >
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <ServiceTag type={tpl.serviceType} />
                <span className="inline-flex items-center gap-1.5 text-[13px] text-ink-3">
                  <Clock className="h-4 w-4" />
                  <span>~{tpl.setupDays} días de entrega</span>
                </span>
              </div>

              <h2 className="mt-4 text-[16px] font-semibold tracking-tight text-ink">
                {tpl.name}
              </h2>
              <p className="mt-1 text-[13px] font-medium text-ink-2">
                {tpl.tagline}
              </p>
              <p className="mt-3 text-[13.5px] leading-relaxed text-ink-2">
                {tpl.description}
              </p>

              <ul className="mt-6 space-y-2.5">
                {tpl.features.map((feat) => (
                  <li
                    key={feat}
                    className="flex items-start gap-3 text-[13.5px] text-ink-2"
                  >
                    <Check className="mt-1 h-4 w-4 shrink-0 text-ink" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-8 flex items-center justify-between gap-4 border-t border-line-subtle pt-6">
              <div>
                <p className="text-[12px] text-ink-3">Precio base</p>
                <p className="font-display text-[16px] font-semibold tabular-nums text-ink">
                  {formatCurrency(tpl.basePrice)}
                </p>
              </div>
              <button
                onClick={() => {
                  setSelectedTemplate(tpl);
                  setClientId(clients[0]?.id || "");
                  setCustomName("");
                }}
                className="inline-flex items-center gap-2 rounded-md bg-btn px-3 py-1.5 text-[13px] font-medium text-btn-ink transition hover:bg-btn-hover"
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
              <label className="block text-[12.5px] font-medium text-ink-2">
                Cliente *
              </label>
              <div className="mt-1">
                <SelectMenu
                  label="Cliente"
                  value={clientId}
                  onChange={setClientId}
                  options={clients.map((c) => ({
                    value: c.id,
                    label: `${c.companyName} (${c.contactName})`,
                  }))}
                  placeholder="Seleccionar cliente"
                  size="md"
                  fullWidth
                />
              </div>
            </div>

            <div>
              <label className="block text-[12.5px] font-medium text-ink-2">
                Nombre del proyecto (opcional)
              </label>
              <input
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder={`${selectedTemplate.name} · Cliente`}
                className="mt-1 h-10 w-full rounded-[10px] bg-hover px-3 text-[14.5px] focus:bg-surface focus:outline-none focus:ring-2 focus:ring-line-strong"
              />
            </div>

            <div className="rounded-xl bg-hover p-4">
              <p className="text-[12.5px] font-medium text-ink-2">
                Tareas que se crearán ({selectedTemplate.defaultTasks.length}):
              </p>
              <ul className="mt-2 space-y-1 text-[13px] text-ink-2">
                {selectedTemplate.defaultTasks.map((t) => (
                  <li key={t}>• {t}</li>
                ))}
              </ul>
            </div>

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setSelectedTemplate(null)}
                className="rounded-md px-3 py-1.5 text-[13px] font-medium text-ink-2 hover:bg-hover"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="rounded-md bg-btn px-4 py-1.5 text-[13px] font-medium text-btn-ink hover:bg-btn-hover"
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
