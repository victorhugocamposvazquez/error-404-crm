"use client";

import React, { useState } from "react";
import { ArrowRight, Check, Clock } from "lucide-react";
import { useCrm } from "@/context/CrmContext";
import { formatCurrency } from "@/lib/format";
import { clientForLead } from "@/lib/companies";
import { CrmTemplate } from "@/types/crm";
import { ServiceTag } from "@/components/ui/CalmPrimitives";
import { Btn, Dialog, SelectMenu } from "@/components/ui/kit";

const inputCls =
  "h-10 w-full rounded-[10px] bg-hover px-3 text-[14.5px] text-ink placeholder:text-ink-4 focus:bg-surface focus:outline-none focus:ring-2 focus:ring-line-strong";

export function CatalogoView() {
  const {
    templates,
    clients,
    divisions,
    divisionId,
    currentUser,
    addClient,
    createProjectFromTemplate,
    openProjectDetail,
  } = useCrm();

  const [selectedTemplate, setSelectedTemplate] = useState<CrmTemplate | null>(
    null
  );
  const [clientId, setClientId] = useState(clients[0]?.id || "");
  const [creatingClient, setCreatingClient] = useState(false);
  const [newClientName, setNewClientName] = useState("");
  const [newClientContact, setNewClientContact] = useState("");
  const [customName, setCustomName] = useState("");

  const close = () => {
    setSelectedTemplate(null);
    setCreatingClient(false);
    setNewClientName("");
    setNewClientContact("");
    setCustomName("");
  };

  const canLaunch =
    !!selectedTemplate &&
    (creatingClient ? !!newClientName.trim() : !!clientId);

  const handleLaunch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTemplate || !canLaunch) return;

    let targetClientId = clientId;
    let clientOverride = undefined;
    if (creatingClient) {
      const trimmed = newClientName.trim();
      const targetDiv = divisionId || divisions[0]?.id || "";
      const existing = clientForLead({ divisionId: targetDiv, companyName: trimmed }, clients);
      const target =
        existing ??
        addClient({
          divisionId: targetDiv,
          companyName: trimmed,
          contactName: newClientContact.trim(),
          email: "",
          phone: "",
          sector: "",
          status: "onboarding",
          health: "excelente",
          ownerId: currentUser.id,
          notes: "",
        });
      targetClientId = target.id;
      clientOverride = target;
    }

    const created = createProjectFromTemplate(
      selectedTemplate.id,
      targetClientId,
      customName,
      clientOverride
    );
    close();
    if (created) {
      openProjectDetail(created.id);
    }
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-y-contain bg-canvas">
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
                type="button"
                onClick={() => {
                  setSelectedTemplate(tpl);
                  setClientId(clients[0]?.id || "");
                  setCreatingClient(clients.length === 0);
                  setNewClientName("");
                  setNewClientContact("");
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

      <Dialog
        open={Boolean(selectedTemplate)}
        onClose={close}
        label={selectedTemplate ? `Desplegar ${selectedTemplate.name}` : "Desplegar plantilla"}
        width={540}
      >
        {selectedTemplate && (
          <form onSubmit={handleLaunch} className="flex min-h-0 flex-1 flex-col overflow-hidden">
            <div className="shrink-0 border-b border-line-subtle px-5 py-4 sm:px-6">
              <h2 className="text-[16px] font-semibold text-ink">
                Desplegar {selectedTemplate.name}
              </h2>
              <p className="mt-1 text-[13px] text-ink-3">
                Se creará el proyecto automáticamente junto con sus tareas base.
              </p>
            </div>

            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-4 sm:px-6 sm:py-5">
              <div>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <label className="text-[12.5px] font-semibold text-ink-2">
                    Cliente *
                  </label>
                  <button
                    type="button"
                    onClick={() => setCreatingClient((v) => !v)}
                    className="text-[12.5px] font-semibold text-div-ink hover:underline"
                  >
                    {creatingClient ? "Elegir existente" : "+ Nuevo cliente"}
                  </button>
                </div>
                {creatingClient ? (
                  <div className="space-y-2.5 rounded-xl bg-canvas p-3">
                    <input
                      value={newClientName}
                      onChange={(e) => setNewClientName(e.target.value)}
                      placeholder="Nombre de la empresa *"
                      className={inputCls}
                    />
                    <input
                      value={newClientContact}
                      onChange={(e) => setNewClientContact(e.target.value)}
                      placeholder="Persona de contacto (opcional)"
                      className={inputCls}
                    />
                  </div>
                ) : (
                  <SelectMenu
                    label="Cliente"
                    value={clientId}
                    onChange={setClientId}
                    options={clients.map((c) => ({
                      value: c.id,
                      label: c.contactName ? `${c.companyName} (${c.contactName})` : c.companyName,
                    }))}
                    placeholder="Seleccionar cliente"
                    size="md"
                    fullWidth
                  />
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-[12.5px] font-semibold text-ink-2">
                  Nombre del proyecto (opcional)
                </label>
                <input
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder={`${selectedTemplate.name} · Cliente`}
                  className={inputCls}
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
            </div>

            <div className="flex shrink-0 items-center justify-between gap-2.5 border-t border-line-subtle bg-surface px-5 py-3 pb-[max(12px,env(safe-area-inset-bottom))] shadow-up sm:justify-end sm:px-6 sm:py-4 sm:shadow-none">
              <Btn variant="ghost" onClick={close}>
                Cancelar
              </Btn>
              <Btn type="submit" variant="primary" disabled={!canLaunch}>
                Crear proyecto
              </Btn>
            </div>
          </form>
        )}
      </Dialog>
    </div>
  );
}
