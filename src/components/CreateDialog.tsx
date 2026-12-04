"use client";

// Alta rápida (tecla C): lo mínimo para crear; el resto se completa en la ficha.

import React, { useEffect, useRef, useState } from "react";
import { CreateKind, CreateState, useCrm } from "@/context/CrmContext";
import { CLIENT_STATUS_META, LEAD_STAGE_META, SERVICE_TYPE_META } from "@/lib/format";
import { isoDay } from "@/lib/id";
import { ClientStatus, LeadStage, ServiceType } from "@/types/crm";
import { Btn, Dialog, Dot, Menu, Tabs } from "@/components/ui/kit";
import { ClientStatusDot, LeadStageIcon, clientStatusOptions, divisionOptions, leadStageOptions, memberOptions, serviceOptions } from "@/components/ui/status";
import { MemberAvatar } from "@/components/ui/CalmPrimitives";
import { DateField } from "@/components/ui/dates";
import { clientForLead, sameCompany } from "@/lib/companies";

const chip =
  "flex h-8 max-w-[200px] items-center gap-2 rounded-lg bg-hover px-2.5 text-[13px] text-ink-2 transition hover:text-ink";
const chipInput =
  "h-8 rounded-lg bg-hover px-2.5 text-[13px] text-ink placeholder:text-ink-4 focus:bg-surface focus:outline-none focus:ring-2 focus:ring-line-strong";

const COPY: Record<CreateKind, { tab: string; name: string; second: string; submit: string }> = {
  lead: { tab: "Oportunidad", name: "Empresa", second: "Qué necesita", submit: "Crear oportunidad" },
  client: { tab: "Cliente", name: "Empresa", second: "Persona de contacto", submit: "Crear cliente" },
  project: { tab: "Proyecto", name: "Nombre del proyecto", second: "Qué se va a entregar", submit: "Crear proyecto" },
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
  // Una oportunidad abierta desde la ficha de una empresa nace con sus datos y enlazada a ella.
  const fromClient = initial.kind === "lead" ? presetClient : undefined;
  const [name, setName] = useState(fromClient?.companyName ?? "");
  const [second, setSecond] = useState("");
  const [division, setDivision] = useState(presetClient?.divisionId || crm.divisionId || divisions[0]?.id || "");
  const [owner, setOwner] = useState(currentUser.id);
  const [stage, setStage] = useState<LeadStage>("nuevo");
  const [clientStatus, setClientStatus] = useState<ClientStatus>("onboarding");
  const [service, setService] = useState<ServiceType>("crm_producto");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState("");
  const [email, setEmail] = useState(fromClient?.email ?? "");
  const [phone, setPhone] = useState(fromClient?.phone ?? "");
  const [sector, setSector] = useState("");
  const [notes, setNotes] = useState("");
  const [clientId, setClientId] = useState(initial.clientId ?? "");
  const [more, setMore] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);
  useEffect(() => nameRef.current?.focus(), [kind]);

  const copy = COPY[kind];
  const currentDivision = divisions.find((d) => d.id === division);
  const ownerMember = team.find((m) => m.id === owner);
  const clientOptions = clients
    .filter((c) => !division || c.divisionId === division)
    .map((c) => ({ value: c.id, label: c.companyName }));
  const client = clients.find((c) => c.id === clientId);
  const ready = !!name.trim() && (kind !== "project" || !!client);
  // La empresa que ya tiene ficha con ese nombre: la oportunidad se enlaza a ella y no se da de alta dos veces.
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
        contactName: known?.contactName ?? "",
        email: email.trim(),
        phone: phone.trim(),
        serviceType: service,
        stage,
        estimatedValue: Number(amount) || 0,
        source: "",
        ownerId: owner,
        nextFollowUp: date,
        nextAction: "",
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
    } else if (client) {
      const project = crm.addProject({
        divisionId: client.divisionId,
        clientId: client.id,
        name: name.trim(),
        summary: second.trim(),
        serviceType: service,
        status: "planificacion",
        budget: Number(amount) || 0,
        startDate: isoDay(),
        targetDate: date,
        ownerId: owner,
      });
      if (!more) crm.openDetail("proyectos", project.id, project.divisionId || null);
    }
    if (more) {
      setName("");
      setSecond("");
      setEmail("");
      setPhone("");
      setSector("");
      setNotes("");
      nameRef.current?.focus();
    } else {
      crm.closeCreate();
    }
  };

  return (
    <form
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
      <div className="flex items-center px-5 pt-5">
        <Tabs
          collapse={false}
          value={kind}
          onChange={setKind}
          options={(Object.keys(COPY) as CreateKind[]).map((k) => ({ value: k, label: COPY[k].tab }))}
        />
      </div>
      <div className="px-6 pb-4 pt-5">
        <input
          ref={nameRef}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={copy.name}
          aria-label={copy.name}
          className="w-full bg-transparent text-[19px] font-medium text-ink placeholder:text-ink-4 focus:outline-none"
        />
        <input
          value={second}
          onChange={(e) => setSecond(e.target.value)}
          placeholder={copy.second}
          aria-label={copy.second}
          className="mt-3 w-full bg-transparent text-[14.5px] text-ink-2 placeholder:text-ink-4 focus:outline-none"
        />
        {known && (
          <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-[10px] bg-info-soft px-3 py-2 text-[13.5px] text-info" role="status">
            {kind === "lead" ? `${known.companyName} ya es cliente: la oportunidad queda en su ficha.` : `Ya hay una empresa que se llama ${known.companyName}.`}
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
        {kind === "client" && (
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Notas iniciales sobre el cliente (opcional)"
            aria-label="Notas iniciales"
            className="mt-3 w-full resize-none bg-transparent text-[13.5px] leading-relaxed text-ink-2 placeholder:text-ink-4 focus:outline-none"
          />
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2.5 px-6 pb-6 pt-3">
        {divisions.length > 0 && kind !== "project" && (
          <Menu value={division} options={divisionOptions(divisions)} onChange={setDivision} label="División" className={chip}>
            {currentDivision && <Dot tone={currentDivision.tone} />}
            <span className="truncate">{currentDivision?.name ?? "División"}</span>
          </Menu>
        )}
        {kind === "project" && (
          <Menu value={clientId} options={clientOptions} onChange={setClientId} label="Cliente" className={chip}>
            <span className="truncate">{client?.companyName ?? "Elegir cliente"}</span>
          </Menu>
        )}
        {kind === "lead" && (
          <Menu value={stage} options={leadStageOptions} onChange={setStage} label="Etapa" className={chip}>
            <LeadStageIcon stage={stage} />
            <span className="truncate">{LEAD_STAGE_META[stage].label}</span>
          </Menu>
        )}
        {kind === "client" && (
          <>
            <Menu value={clientStatus} options={clientStatusOptions} onChange={setClientStatus} label="Estado" className={chip}>
              <ClientStatusDot status={clientStatus} />
              <span className="truncate">{CLIENT_STATUS_META[clientStatus].label}</span>
            </Menu>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="correo@empresa.com"
              aria-label="Correo"
              className={`${chipInput} w-[180px]`}
            />
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Teléfono"
              aria-label="Teléfono"
              className={`${chipInput} w-[136px]`}
            />
            <input
              value={sector}
              onChange={(e) => setSector(e.target.value)}
              placeholder="Sector"
              aria-label="Sector"
              className={`${chipInput} w-[140px]`}
            />
          </>
        )}
        {kind !== "client" && (
          <Menu value={service} options={serviceOptions} onChange={setService} label="Servicio" className={chip}>
            <span className="truncate">{SERVICE_TYPE_META[service].label}</span>
          </Menu>
        )}
        <Menu value={owner} options={memberOptions(team)} onChange={setOwner} label="Responsable" className={chip}>
          <MemberAvatar member={ownerMember} size="sm" />
          <span className="truncate">{ownerMember?.name.split(" ")[0] ?? "Responsable"}</span>
        </Menu>
        {kind !== "client" && (
          <>
            <input
              type="number"
              min="0"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder={kind === "lead" ? "Valor €" : "Presupuesto €"}
              aria-label={kind === "lead" ? "Valor estimado" : "Presupuesto"}
              className={`${chipInput} w-[128px]`}
            />
            <DateField
              value={date}
              onChange={setDate}
              label={kind === "lead" ? "Fecha del próximo paso" : "Fecha de entrega"}
              placeholder={kind === "lead" ? "Próximo paso" : "Entrega"}
              className={`${chipInput} w-[146px]`}
            />
          </>
        )}
      </div>

      <div className="flex items-center gap-4 border-t border-line-subtle px-6 py-4">
        {kind === "project" && clientOptions.length === 0 && (
          <span className="text-[12.5px] text-ink-3">Crea antes un cliente en esta división.</span>
        )}
        <label className="ml-auto flex items-center gap-1.5 text-[12.5px] text-ink-3">
          <input type="checkbox" checked={more} onChange={(e) => setMore(e.target.checked)} />
          Crear otra después
        </label>
        <Btn type="submit" variant="primary" kbd="⌘↵" disabled={!ready}>
          {copy.submit}
        </Btn>
      </div>
    </form>
  );
}
