"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowUpRight,
  Mail,
  Phone,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { useCrm } from "@/context/CrmContext";
import { formatCurrency, formatMessageTime } from "@/lib/format";
import { ChatChannel, Client } from "@/types/crm";
import {
  ClientStatusText,
  HealthIndicator,
  MemberAvatar,
  Modal,
  ProjectStatusDot,
  ServiceTag,
} from "@/components/ui/CalmPrimitives";

export function ClientesView() {
  const {
    clients,
    projects,
    messages,
    team,
    getMember,
    addClient,
    updateClient,
    deleteClient,
    openProjectDetail,
    sendMessage,
    currentUser,
  } = useCrm();

  const [search, setSearch] = useState("");
  const [selectedClientId, setSelectedClientId] = useState<string>(
    clients[0]?.id || ""
  );
  const [chatChannel, setChatChannel] = useState<ChatChannel>("cliente");
  const [chatDraft, setChatDraft] = useState("");
  const [createOpen, setCreateOpen] = useState(false);

  // New client form
  const [companyName, setCompanyName] = useState("");
  const [contactName, setContactName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [sector, setSector] = useState("");
  const [ownerId, setOwnerId] = useState(currentUser.id);

  const filteredClients = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return clients;
    return clients.filter(
      (c) =>
        c.companyName.toLowerCase().includes(q) ||
        c.contactName.toLowerCase().includes(q) ||
        c.sector.toLowerCase().includes(q)
    );
  }, [clients, search]);

  const selectedClient: Client | undefined =
    filteredClients.find((c) => c.id === selectedClientId) ||
    filteredClients[0];

  const clientProjects = selectedClient
    ? projects.filter((p) => p.clientId === selectedClient.id)
    : [];

  const clientMessages = selectedClient
    ? messages.filter(
        (m) =>
          m.entityType === "client" &&
          m.entityId === selectedClient.id &&
          m.channel === chatChannel
      )
    : [];

  const handleCreateClient = (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyName.trim()) return;
    const created = addClient({
      companyName: companyName.trim(),
      contactName: contactName.trim() || "Contacto principal",
      email: email.trim() || "hola@cliente.es",
      phone: phone.trim(),
      sector: sector.trim() || "Digital",
      status: "onboarding",
      health: "excelente",
      ownerId,
      notes: "",
    });
    setSelectedClientId(created.id);
    setCompanyName("");
    setContactName("");
    setEmail("");
    setPhone("");
    setSector("");
    setCreateOpen(false);
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClient || !chatDraft.trim()) return;
    sendMessage({
      entityType: "client",
      entityId: selectedClient.id,
      channel: chatChannel,
      content: chatDraft,
    });
    setChatDraft("");
  };

  return (
    <div className="flex h-full flex-col overflow-hidden bg-canvas lg:flex-row">
      {/* Left Master Pane */}
      <section className="flex w-full shrink-0 flex-col border-b border-line bg-master lg:w-[350px] lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between px-4 py-3">
          <div>
            <h1 className="text-[16px] font-semibold tracking-tight text-ink">
              Clientes
            </h1>
            <p className="text-[12.5px] text-ink-3">
              {clients.length} cuentas activas
            </p>
          </div>
          <button
            onClick={() => setCreateOpen(true)}
            title="Nuevo cliente"
            className="flex h-8 w-8 items-center justify-center rounded-md border border-line bg-surface text-ink transition hover:border-ink"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>

        <div className="px-3 pb-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-4" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar cliente o sector..."
              className="w-full rounded-md border border-line bg-surface py-1.5 pl-9 pr-3 text-[13px] text-ink placeholder-ink-4 focus:border-ink focus:outline-none"
            />
          </div>
        </div>

        <div className="flex-1 space-y-1 overflow-y-auto px-3 pb-6">
          {filteredClients.length === 0 && (
            <p className="px-3 py-10 text-center text-[13.5px] text-ink-3">
              {clients.length === 0
                ? "Aún no hay clientes. Aparecen al ganar una oportunidad o al crearlos aquí."
                : "Ningún cliente coincide con el filtro."}
            </p>
          )}
          {filteredClients.map((client) => {
            const isSelected = selectedClient?.id === client.id;
            const projCount = projects.filter(
              (p) => p.clientId === client.id
            ).length;
            return (
              <button
                key={client.id}
                onClick={() => setSelectedClientId(client.id)}
                className={`block w-full rounded-lg px-3 py-2.5 text-left transition ${
                  isSelected
                    ? "bg-surface ring-1 ring-line"
                    : "hover:bg-hover"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-[14px] font-semibold text-ink">
                    {client.companyName}
                  </span>
                  <span className="shrink-0 text-[12px] tabular-nums text-ink-3">
                    {projCount} {projCount === 1 ? "proy." : "proy."}
                  </span>
                </div>
                <p className="mt-1 text-[13px] text-ink-2">
                  {client.contactName}
                </p>
                <div className="mt-2 flex items-center justify-between text-[12px] text-ink-3">
                  <span>{client.sector}</span>
                  <ClientStatusText status={client.status} />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Right Editorial Client Document */}
      <main className="flex-1 overflow-y-auto px-6 py-10 lg:px-14">
        {selectedClient ? (
          <div className="mx-auto max-w-3xl space-y-10">
            {/* Header */}
            <header className="space-y-3 border-b border-line pb-7">
              <div className="flex flex-wrap items-center gap-4 text-[13px] text-ink-3">
                <ClientStatusText status={selectedClient.status} />
                <span>·</span>
                <HealthIndicator health={selectedClient.health} />
                <span>·</span>
                <span>{selectedClient.sector}</span>
              </div>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h2 className="text-[24px] font-semibold tracking-tight text-ink">
                    {selectedClient.companyName}
                  </h2>
                  <p className="mt-1 text-[14px] text-ink-2">
                    {selectedClient.contactName}
                  </p>
                </div>
                <div className="flex items-center gap-2.5">
                  <MemberAvatar
                    member={getMember(selectedClient.ownerId)}
                    size="md"
                  />
                  <button
                    onClick={() => {
                      if (
                        window.confirm(
                          `¿Eliminar a ${selectedClient.companyName} y sus proyectos asociados?`
                        )
                      ) {
                        deleteClient(selectedClient.id);
                      }
                    }}
                    title="Eliminar cliente"
                    className="rounded-md border border-line bg-surface p-2 text-ink-3 transition hover:border-danger hover:text-danger"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-6 pt-2 text-[13px] text-ink-2">
                <span className="flex items-center gap-2">
                  <Mail className="h-4 w-4 text-ink-3" />
                  {selectedClient.email}
                </span>
                <span className="flex items-center gap-2">
                  <Phone className="h-4 w-4 text-ink-3" />
                  {selectedClient.phone || "Sin teléfono"}
                </span>
              </div>
            </header>

            {/* Editorial Notes */}
            <section className="space-y-2.5">
              <label className="block text-[13px] font-medium text-ink-3">
                Contexto y notas de la cuenta
              </label>
              <textarea
                rows={3}
                value={selectedClient.notes}
                onChange={(e) =>
                  updateClient(selectedClient.id, { notes: e.target.value })
                }
                placeholder="Añade contexto clave, objetivos o preferencias del cliente..."
                className="w-full rounded-md border border-line bg-surface px-3 py-2 text-[13.5px] leading-relaxed text-ink focus:border-ink focus:outline-none"
              />
            </section>

            {/* Linked Projects */}
            <section className="space-y-3">
              <h3 className="text-[14.5px] font-semibold text-ink">
                Proyectos asociados ({clientProjects.length})
              </h3>
              <div className="divide-y divide-line-subtle border-y border-line">
                {clientProjects.map((project) => (
                  <button
                    key={project.id}
                    onClick={() => openProjectDetail(project.id)}
                    className="flex w-full items-center justify-between gap-4 py-4.5 text-left transition hover:bg-master px-2 -mx-2 rounded-md"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="text-[14px] font-semibold text-ink">
                          {project.name}
                        </span>
                        <ServiceTag type={project.serviceType} />
                      </div>
                      <p className="text-[13px] text-ink-3">
                        {project.summary}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-5">
                      <ProjectStatusDot status={project.status} />
                      <span className="font-semibold tabular-nums text-ink">
                        {formatCurrency(project.budget)}
                      </span>
                      <ArrowUpRight className="h-4 w-4 text-ink-3" />
                    </div>
                  </button>
                ))}
                {clientProjects.length === 0 && (
                  <p className="py-5 text-[13.5px] text-ink-3">
                    Aún no hay proyectos vinculados a este cliente.
                  </p>
                )}
              </div>
            </section>

            {/* Quiet Embedded Conversation */}
            <section className="space-y-5 pt-2">
              <div className="flex items-center justify-between border-b border-line pb-3">
                <h3 className="text-[14.5px] font-semibold text-ink">
                  Conversación de cuenta
                </h3>
                <div className="flex gap-5 text-[13px]">
                  <button
                    onClick={() => setChatChannel("cliente")}
                    className={`pb-1 font-medium transition ${
                      chatChannel === "cliente"
                        ? "border-b-2 border-ink text-ink"
                        : "text-ink-3 hover:text-ink"
                    }`}
                  >
                    Con cliente
                  </button>
                  <button
                    onClick={() => setChatChannel("interno")}
                    className={`pb-1 font-medium transition ${
                      chatChannel === "interno"
                        ? "border-b-2 border-ink text-ink"
                        : "text-ink-3 hover:text-ink"
                    }`}
                  >
                    Notas internas
                  </button>
                </div>
              </div>

              <div className="space-y-5">
                {clientMessages.map((msg) => (
                  <div key={msg.id} className="space-y-1">
                    <div className="flex items-baseline gap-2.5">
                      <span className="text-[13.5px] font-semibold text-ink">
                        {msg.senderName}
                      </span>
                      <span className="text-[12px] text-ink-3">
                        {formatMessageTime(msg.createdAt)}
                      </span>
                    </div>
                    <p className="text-[13.5px] leading-relaxed text-ink-2">
                      {msg.content}
                    </p>
                  </div>
                ))}
                {clientMessages.length === 0 && (
                  <p className="py-2.5 text-[13.5px] text-ink-4">
                    Sin mensajes en este canal todavía.
                  </p>
                )}
              </div>

              <form
                onSubmit={handleSend}
                className="flex items-center gap-3 border-t border-line-subtle pt-4"
              >
                <input
                  value={chatDraft}
                  onChange={(e) => setChatDraft(e.target.value)}
                  placeholder={
                    chatChannel === "cliente"
                      ? `Escribir a ${selectedClient.contactName}...`
                      : "Añadir nota interna del equipo..."
                  }
                  className="flex-1 bg-transparent py-1.5 text-[13.5px] text-ink placeholder-ink-4 focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded-md bg-btn px-3 py-1.5 text-[13px] font-medium text-btn-ink transition hover:bg-btn-hover"
                >
                  Enviar
                </button>
              </form>
            </section>
          </div>
        ) : (
          <div className="py-16 text-center text-[13.5px] text-ink-3">
            {clients.length === 0
              ? "Aquí verás la ficha de cada cliente, sus proyectos y sus conversaciones."
              : "Selecciona un cliente a la izquierda."}
          </div>
        )}
      </main>

      {/* New Client Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Nuevo cliente"
        subtitle="Añade una cuenta al directorio."
      >
        <form onSubmit={handleCreateClient} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-[12.5px] font-medium text-ink-2">
                Empresa *
              </label>
              <input
                required
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Ej. Estudio Brisa"
                className="mt-1 w-full rounded-md border border-line bg-surface px-3 py-1.5 text-[13.5px] focus:border-ink focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[12.5px] font-medium text-ink-2">
                Contacto principal
              </label>
              <input
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                placeholder="Ej. Lucía Ortega"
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
                Teléfono
              </label>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="mt-1 w-full rounded-md border border-line bg-surface px-3 py-1.5 text-[13.5px] focus:border-ink focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-[12.5px] font-medium text-ink-2">
                Sector
              </label>
              <input
                value={sector}
                onChange={(e) => setSector(e.target.value)}
                className="mt-1 w-full rounded-md border border-line bg-surface px-3 py-1.5 text-[13.5px] focus:border-ink focus:outline-none"
              />
            </div>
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
              Crear cliente
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
