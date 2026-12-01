"use client";

// Alta rápida (tecla C): lo mínimo para crear; el resto se completa en la ficha.

import React, { useEffect, useRef, useState } from "react";
import { CreateKind, CreateState, useCrm } from "@/context/CrmContext";
import { LEAD_STAGE_META, SERVICE_TYPE_META } from "@/lib/format";
import { isoDay } from "@/lib/id";
import { LeadStage, ServiceType } from "@/types/crm";
import { Btn, Dialog, Dot, Menu, Tabs } from "@/components/ui/kit";
import { LeadStageIcon, divisionOptions, leadStageOptions, memberOptions, serviceOptions } from "@/components/ui/status";
import { MemberAvatar } from "@/components/ui/CalmPrimitives";

const chip =
  "flex h-7 max-w-[190px] items-center gap-1.5 rounded-md border border-line px-2 text-[12.5px] text-ink-2 transition hover:bg-hover hover:text-ink";
const chipInput =
  "h-7 rounded-md border border-line bg-transparent px-2 text-[12.5px] text-ink placeholder:text-ink-4 focus:border-line-strong focus:outline-none";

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
  const [name, setName] = useState("");
  const [second, setSecond] = useState("");
  const [division, setDivision] = useState(presetClient?.divisionId || crm.divisionId || divisions[0]?.id || "");
  const [owner, setOwner] = useState(currentUser.id);
  const [stage, setStage] = useState<LeadStage>("nuevo");
  const [service, setService] = useState<ServiceType>("crm_producto");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState("");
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

  const submit = () => {
    if (!ready) return;
    if (kind === "lead") {
      crm.addLead({
        divisionId: division,
        companyName: name.trim(),
        title: second.trim(),
        contactName: "",
        email: "",
        phone: "",
        serviceType: service,
        stage,
        estimatedValue: Number(amount) || 0,
        source: "",
        ownerId: owner,
        nextFollowUp: date,
        nextAction: "",
        notes: "",
      });
    } else if (kind === "client") {
      crm.addClient({
        divisionId: division,
        companyName: name.trim(),
        contactName: second.trim(),
        email: "",
        phone: "",
        sector: "",
        status: "onboarding",
        health: "excelente",
        ownerId: owner,
        notes: "",
      });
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
      <div className="flex items-center px-3 pt-3">
        <Tabs
          value={kind}
          onChange={setKind}
          options={(Object.keys(COPY) as CreateKind[]).map((k) => ({ value: k, label: COPY[k].tab }))}
        />
      </div>
      <div className="px-4 pb-2 pt-3">
        <input
          ref={nameRef}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={copy.name}
          aria-label={copy.name}
          className="w-full bg-transparent text-[17px] font-medium text-ink placeholder:text-ink-4 focus:outline-none"
        />
        <input
          value={second}
          onChange={(e) => setSecond(e.target.value)}
          placeholder={copy.second}
          aria-label={copy.second}
          className="mt-2 w-full bg-transparent text-[13.5px] text-ink-2 placeholder:text-ink-4 focus:outline-none"
        />
      </div>

      <div className="flex flex-wrap items-center gap-1.5 px-4 pb-4 pt-2">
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
              className={`${chipInput} w-[118px]`}
            />
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              aria-label={kind === "lead" ? "Fecha del próximo paso" : "Fecha de entrega"}
              title={kind === "lead" ? "Fecha del próximo paso" : "Fecha de entrega"}
              className={`${chipInput} w-[136px]`}
            />
          </>
        )}
      </div>

      <div className="flex items-center gap-3 border-t border-line px-4 py-2.5">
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
