"use client";

// Alta rápida (tecla C): formulario claro y autoexplicativo para crear
// una oportunidad, un cliente o un proyecto sin dudas sobre qué es cada campo.

import React, { useEffect, useRef, useState } from "react";
import { CreateKind, CreateState, useCrm } from "@/context/CrmContext";
import { isoDay } from "@/lib/id";
import { ClientStatus, LeadStage, ServiceType } from "@/types/crm";
import { Btn, Dialog, SelectMenu, Tabs, cx } from "@/components/ui/kit";
import {
  clientStatusOptions,
  divisionOptions,
  leadStageOptions,
  memberOptions,
  serviceOptions,
} from "@/components/ui/status";
import { DateField } from "@/components/ui/dates";
import { clientForLead, sameCompany } from "@/lib/companies";

const fieldLabel = "mb-1.5 block text-[12.5px] font-semibold text-ink-2";
const inputCls =
  "h-10 w-full rounded-[10px] bg-hover px-3 text-[14px] text-ink placeholder:text-ink-4 transition focus:bg-surface focus:outline-none focus:ring-2 focus:ring-line-strong";

const COPY: Record<
  CreateKind,
  { tab: string; hint: string; nameLabel: string; namePlaceholder: string; secondLabel: string; secondPlaceholder: string; submit: string }
> = {
  lead: {
    tab: "Oportunidad",
    hint: "Registra una empresa interesada. Aparecerá en Oportunidades y en tu vista Hoy en la fecha de seguimiento.",
    nameLabel: "Empresa *",
    namePlaceholder: "Ej. Inmobiliaria Costa Norte",
    secondLabel: "Qué necesita",
    secondPlaceholder: "Ej. CRM para 8 comerciales, web nueva, automatización…",
    submit: "Crear oportunidad",
  },
  client: {
    tab: "Cliente",
    hint: "Da de alta una empresa que ya trabaja con nosotros para gestionar sus proyectos y conversaciones.",
    nameLabel: "Empresa *",
    namePlaceholder: "Ej. Bodegas Altamira",
    secondLabel: "Persona de contacto",
    secondPlaceholder: "Ej. Fernando Gil",
    submit: "Crear cliente",
  },
  project: {
    tab: "Proyecto",
    hint: "Crea un proyecto ligado a un cliente para organizar sus tareas, entregas y chat de equipo.",
    nameLabel: "Nombre del proyecto *",
    namePlaceholder: "Ej. Implantación CRM Fase 1",
    secondLabel: "Qué se va a entregar",
    secondPlaceholder: "Ej. Configuración de embudo, migración de datos y formación",
    submit: "Crear proyecto",
  },
};

export function CreateDialog() {
  const { createState, closeCreate } = useCrm();
  return (
    <Dialog open={!!createState} onClose={closeCreate} label="Crear">
      {createState && <CreateForm initial={createState} />}
    </Dialog>
  );
}

function CreateForm({ initial }: { initial: CreateState }) {
  const crm = useCrm();
  const { divisions, clients, team, currentUser } = crm;
  const presetClient = clients.find((c) => c.id === initial.clientId);
  const [kind, setKind] = useState<CreateKind>(initial.kind);
  const fromClient = initial.kind === "lead" ? presetClient : undefined;

  const [name, setName] = useState(fromClient?.companyName ?? "");
  const [second, setSecond] = useState("");
  const [contactName, setContactName] = useState(fromClient?.contactName ?? "");
  const [division, setDivision] = useState(presetClient?.divisionId || crm.divisionId || divisions[0]?.id || "");
  const [owner, setOwner] = useState(currentUser.id);
  const [stage, setStage] = useState<LeadStage>("nuevo");
  const [clientStatus, setClientStatus] = useState<ClientStatus>("onboarding");
  const [service, setService] = useState<ServiceType>("crm_producto");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(initial.kind === "lead" ? isoDay(1) : "");
  const [nextAction, setNextAction] = useState("");
  const [email, setEmail] = useState(fromClient?.email ?? "");
  const [phone, setPhone] = useState(fromClient?.phone ?? "");
  const [sector, setSector] = useState("");
  const [notes, setNotes] = useState("");
  const [clientId, setClientId] = useState(initial.clientId ?? "");
  const [creatingClient, setCreatingClient] = useState(false);
  const [newClientName, setNewClientName] = useState("");
  const [newClientContact, setNewClientContact] = useState("");
  const [newClientPhone, setNewClientPhone] = useState("");
  const [more, setMore] = useState(false);

  const nameRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    // Solo enfocar automáticamente en escritorio para no abrir el teclado en móvil al abrir el diálogo.
    if (typeof window !== "undefined" && window.matchMedia("(pointer: fine)").matches) {
      nameRef.current?.focus();
    }
  }, [kind]);

  const copy = COPY[kind];
  const clientOptions = clients
    .filter((c) => !division || c.divisionId === division)
    .map((c) => ({ value: c.id, label: c.companyName }));
  const client = clients.find((c) => c.id === clientId);
  const existingInlineClient =
    kind === "project" && creatingClient && newClientName.trim()
      ? clientForLead({ divisionId: division || divisions[0]?.id || "", companyName: newClientName }, clients)
      : undefined;
  const canCreateInlineClient = creatingClient && !!newClientName.trim();
  const ready = !!name.trim() && (kind !== "project" || !!client || canCreateInlineClient);

  const buildInlineClient = () => {
    const trimmed = newClientName.trim();
    if (!trimmed) return null;
    if (existingInlineClient) return existingInlineClient;
    return crm.addClient({
      divisionId: division || divisions[0]?.id || "",
      companyName: trimmed,
      contactName: newClientContact.trim(),
      email: "",
      phone: newClientPhone.trim(),
      sector: "",
      status: "onboarding",
      health: "excelente",
      ownerId: owner,
      notes: "",
    });
  };

  const createInlineClient = () => {
    const created = buildInlineClient();
    if (!created) return;
    setClientId(created.id);
    setNewClientName("");
    setNewClientContact("");
    setNewClientPhone("");
    setCreatingClient(false);
  };

  const known =
    kind === "project" || !name.trim()
      ? undefined
      : fromClient && sameCompany(name, fromClient.companyName)
      ? fromClient
      : clientForLead({ divisionId: division, companyName: name }, clients);

  const submit = () => {
    if (!ready) return;
    if (kind === "lead") {
      crm.addLead({
        divisionId: division,
        clientId: known?.id,
        companyName: name.trim(),
        title: second.trim(),
        contactName: contactName.trim() || known?.contactName || "",
        email: email.trim(),
        phone: phone.trim(),
        serviceType: service,
        stage,
        estimatedValue: Number(amount) || 0,
        source: "",
        ownerId: owner,
        nextFollowUp: date,
        nextAction: nextAction.trim(),
        notes: notes.trim(),
      });
    } else if (kind === "client") {
      const created = crm.addClient({
        divisionId: division,
        companyName: name.trim(),
        contactName: second.trim(),
        email: email.trim(),
        phone: phone.trim(),
        sector: sector.trim(),
        status: clientStatus,
        health: "excelente",
        ownerId: owner,
        notes: notes.trim(),
      });
      if (!more) crm.openDetail("clientes", created.id, created.divisionId || null);
    } else {
      const targetClient = creatingClient ? buildInlineClient() : client;
      if (!targetClient) return;
      const project = crm.addProject({
        divisionId: targetClient.divisionId,
        clientId: targetClient.id,
        name: name.trim(),
        summary: second.trim(),
        serviceType: service,
        status: "planificacion",
        budget: Number(amount) || 0,
        startDate: isoDay(),
        targetDate: date,
        ownerId: owner,
      });
      if (more) {
        setClientId(targetClient.id);
        setCreatingClient(false);
        setNewClientName("");
        setNewClientContact("");
        setNewClientPhone("");
      } else {
        crm.openDetail("proyectos", project.id, project.divisionId || null);
      }
    }

    if (more) {
      setName("");
      setSecond("");
      setContactName("");
      setNextAction("");
      setAmount("");
      setEmail("");
      setPhone("");
      setSector("");
      setNotes("");
      if (typeof window !== "undefined" && window.matchMedia("(pointer: fine)").matches) {
        nameRef.current?.focus();
      }
    } else {
      crm.closeCreate();
    }
  };

  return (
    <form
      className="flex min-h-0 flex-1 flex-col overflow-hidden"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
          e.preventDefault();
          submit();
        }
      }}
    >
      <div className="shrink-0 border-b border-line-subtle px-5 pb-3.5 pt-4 sm:px-6 sm:pt-5">
        <Tabs
          collapse={false}
          value={kind}
          onChange={setKind}
          options={(Object.keys(COPY) as CreateKind[]).map((k) => ({ value: k, label: COPY[k].tab }))}
        />
        <p className="mt-2 text-[13px] leading-relaxed text-ink-3">{copy.hint}</p>
      </div>

      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-4 sm:px-6 sm:py-5">
        {/* Identificación principal */}
        <div className="grid gap-3.5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className={fieldLabel}>{copy.nameLabel}</label>
            <input
              ref={nameRef}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={copy.namePlaceholder}
              className={inputCls}
            />
          </div>

          <div className="sm:col-span-2">
            <label className={fieldLabel}>{copy.secondLabel}</label>
            <input
              value={second}
              onChange={(e) => setSecond(e.target.value)}
              placeholder={copy.secondPlaceholder}
              className={inputCls}
            />
          </div>
        </div>

        {known && (
          <p
            className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-[10px] bg-info-soft px-3.5 py-2.5 text-[13.5px] text-info"
            role="status"
          >
            {kind === "lead"
              ? `${known.companyName} ya es cliente: la oportunidad quedará vinculada a su ficha.`
              : `Ya existe una empresa llamada ${known.companyName}.`}
            {kind === "client" && (
              <button
                type="button"
                className="font-semibold underline"
                onClick={() => {
                  crm.closeCreate();
                  crm.openDetail("clientes", known.id, known.divisionId || null);
                }}
              >
                Abrir su ficha
              </button>
            )}
          </p>
        )}

        {/* Datos de contacto (Oportunidad y Cliente) */}
        {kind === "lead" && (
          <div className="grid gap-3.5 sm:grid-cols-2">
            <div>
              <label className={fieldLabel}>Persona de contacto</label>
              <input
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                placeholder="Ej. Laura Pardo"
                className={inputCls}
              />
            </div>
            <div>
              <label className={fieldLabel}>Teléfono</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Ej. 600 123 456"
                className={inputCls}
              />
            </div>
          </div>
        )}

        {kind === "client" && (
          <div className="grid gap-3.5 sm:grid-cols-3">
            <div>
              <label className={fieldLabel}>Teléfono</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="600 123 456"
                className={inputCls}
              />
            </div>
            <div>
              <label className={fieldLabel}>Correo</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="correo@empresa.com"
                className={inputCls}
              />
            </div>
            <div>
              <label className={fieldLabel}>Sector</label>
              <input
                value={sector}
                onChange={(e) => setSector(e.target.value)}
                placeholder="Ej. Inmobiliaria"
                className={inputCls}
              />
            </div>
          </div>
        )}

        {/* Clasificación y responsable */}
        <div className="grid gap-3.5 sm:grid-cols-2">
          {divisions.length > 0 && kind !== "project" && (
            <div>
              <label className={fieldLabel}>División</label>
              <SelectMenu
                label="División"
                value={division}
                options={divisionOptions(divisions)}
                onChange={setDivision}
                size="md"
                fullWidth
              />
            </div>
          )}

          {kind === "project" && (
            <div className="sm:col-span-2">
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <label className="text-[12.5px] font-semibold text-ink-2">Cliente *</label>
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
                  {existingInlineClient && (
                    <p
                      className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-[10px] bg-info-soft px-3 py-2 text-[13px] text-info"
                      role="status"
                    >
                      <span>Ya existe {existingInlineClient.companyName}.</span>
                      <button
                        type="button"
                        className="font-semibold underline"
                        onClick={() => {
                          setClientId(existingInlineClient.id);
                          setNewClientName("");
                          setNewClientContact("");
                          setNewClientPhone("");
                          setCreatingClient(false);
                        }}
                      >
                        Usar ese cliente
                      </button>
                    </p>
                  )}
                  <div className="grid gap-2 sm:grid-cols-2">
                    <input
                      value={newClientContact}
                      onChange={(e) => setNewClientContact(e.target.value)}
                      placeholder="Persona de contacto (opcional)"
                      className={inputCls}
                    />
                    <input
                      type="tel"
                      value={newClientPhone}
                      onChange={(e) => setNewClientPhone(e.target.value)}
                      placeholder="Teléfono (opcional)"
                      className={inputCls}
                    />
                  </div>
                  {divisions.length > 1 && (
                    <SelectMenu
                      label="División del cliente"
                      value={division}
                      options={divisionOptions(divisions)}
                      onChange={setDivision}
                      size="md"
                      fullWidth
                    />
                  )}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                    <span className="text-[12.5px] text-ink-3">
                      {existingInlineClient
                        ? "Se vinculará a ese cliente al crear el proyecto."
                        : "Se creará el cliente al guardar el proyecto."}
                    </span>
                    <Btn
                      variant="outline"
                      disabled={!newClientName.trim()}
                      onClick={createInlineClient}
                      className="h-9 px-3 text-[13px]"
                    >
                      {existingInlineClient ? "Seleccionar" : "Crear ahora"}
                    </Btn>
                  </div>
                </div>
              ) : (
                <SelectMenu
                  label="Cliente"
                  value={clientId}
                  options={clientOptions}
                  onChange={setClientId}
                  placeholder={clientOptions.length === 0 ? "Sin clientes — pulsa «+ Nuevo cliente»" : "Elegir cliente"}
                  size="md"
                  fullWidth
                />
              )}
            </div>
          )}

          {kind === "lead" && (
            <div>
              <label className={fieldLabel}>Etapa inicial</label>
              <SelectMenu
                label="Etapa"
                value={stage}
                options={leadStageOptions}
                onChange={setStage}
                size="md"
                fullWidth
              />
            </div>
          )}

          {kind === "client" && (
            <div>
              <label className={fieldLabel}>Estado</label>
              <SelectMenu
                label="Estado"
                value={clientStatus}
                options={clientStatusOptions}
                onChange={setClientStatus}
                size="md"
                fullWidth
              />
            </div>
          )}

          {kind !== "client" && (
            <div>
              <label className={fieldLabel}>Tipo de servicio</label>
              <SelectMenu
                label="Servicio"
                value={service}
                options={serviceOptions}
                onChange={setService}
                size="md"
                fullWidth
              />
            </div>
          )}

          <div>
            <label className={fieldLabel}>Responsable</label>
            <SelectMenu
              label="Responsable"
              value={owner}
              options={memberOptions(team)}
              onChange={setOwner}
              size="md"
              fullWidth
            />
          </div>
        </div>

        {/* Seguimiento / Entrega e importe */}
        {kind === "lead" && (
          <div className="rounded-xl bg-canvas p-4 space-y-3.5">
            <div>
              <p className="text-[13px] font-semibold text-ink">Seguimiento comercial</p>
              <p className="text-[12.5px] text-ink-3">
                Indica cuándo volver a contactar y qué toca hacer. Ese día te saldrá en tu pestaña Hoy.
              </p>
            </div>
            <div className="grid gap-3.5 sm:grid-cols-2">
              <div>
                <label className={fieldLabel}>Cuándo contactar</label>
                <DateField
                  value={date}
                  onChange={setDate}
                  label="Fecha de seguimiento"
                  placeholder="Elegir fecha"
                  className={inputCls}
                />
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {(
                    [
                      [0, "Hoy"],
                      [1, "Mañana"],
                      [3, "+3 días"],
                      [7, "Próx. sem."],
                    ] as const
                  ).map(([days, lbl]) => {
                    const target = isoDay(days);
                    return (
                      <button
                        key={lbl}
                        type="button"
                        onClick={() => setDate(target)}
                        className={cx(
                          "h-7 rounded-lg px-2 text-[12px] font-semibold transition",
                          date === target ? "bg-div-soft text-div-ink" : "bg-surface text-ink-3 hover:text-ink"
                        )}
                      >
                        {lbl}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div>
                <label className={fieldLabel}>Importe estimado (€)</label>
                <input
                  type="number"
                  min="0"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="Ej. 4500"
                  className={inputCls}
                />
              </div>
              <div className="sm:col-span-2">
                <label className={fieldLabel}>Qué hacer en ese seguimiento</label>
                <input
                  value={nextAction}
                  onChange={(e) => setNextAction(e.target.value)}
                  placeholder="Ej. Llamar para agendar demo, enviar propuesta económica…"
                  className={inputCls}
                />
              </div>
            </div>
          </div>
        )}

        {kind === "project" && (
          <div className="grid gap-3.5 sm:grid-cols-2">
            <div>
              <label className={fieldLabel}>Presupuesto (€)</label>
              <input
                type="number"
                min="0"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="Ej. 8000"
                className={inputCls}
              />
            </div>
            <div>
              <label className={fieldLabel}>Fecha prevista de entrega</label>
              <DateField
                value={date}
                onChange={setDate}
                label="Fecha de entrega"
                placeholder="Elegir fecha"
                className={inputCls}
              />
            </div>
          </div>
        )}

        {kind === "client" && (
          <div>
            <label className={fieldLabel}>Notas iniciales (opcional)</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Contexto del cliente, preferencias o acuerdos clave…"
              className="w-full resize-none rounded-[10px] bg-hover p-3 text-[14px] leading-relaxed text-ink placeholder:text-ink-4 transition focus:bg-surface focus:outline-none focus:ring-2 focus:ring-line-strong"
            />
          </div>
        )}
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-2.5 border-t border-line-subtle bg-surface px-5 py-3 pb-[max(12px,env(safe-area-inset-bottom))] shadow-up sm:px-6 sm:py-4 sm:shadow-none">
        <Btn variant="ghost" onClick={crm.closeCreate} className="sm:hidden">
          Cancelar
        </Btn>
        <label className="hidden items-center gap-1.5 text-[13px] text-ink-3 sm:ml-auto sm:flex">
          <input type="checkbox" checked={more} onChange={(e) => setMore(e.target.checked)} />
          Crear otra después
        </label>
        <Btn type="submit" variant="primary" kbd="⌘↵" disabled={!ready} className="ml-auto sm:ml-0">
          {copy.submit}
        </Btn>
      </div>
    </form>
  );
}
