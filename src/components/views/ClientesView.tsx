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
    <div className="flex h-full flex-col overflow-hidden bg-[#FDFDFC] lg:flex-row">
      {/* Left Master Pane */}
      <section className="flex w-full shrink-0 flex-col border-b border-[#EAEAE6] bg-[#FAF9F7] lg:w-[350px] lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between px-5 py-5">
          <div>
            <h1 className="text-[20px] font-semibold tracking-tight text-[#18181B]">
              Clientes
            </h1>
            <p className="text-[13.5px] text-[#71717A]">
              {clients.length} cuentas activas
            </p>
          </div>
          <button
            onClick={() => setCreateOpen(true)}
            title="Nuevo cliente"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E4E4E0] bg-white text-[#18181B] transition hover:border-[#18181B]"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>

        <div className="px-4 pb-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A1A1AA]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar cliente o sector..."
              className="w-full rounded-lg border border-[#E4E4E0] bg-white py-2 pl-9 pr-3 text-[14.5px] text-[#18181B] placeholder-[#A1A1AA] focus:border-[#18181B] focus:outline-none"
            />
          </div>
        </div>

        <div className="flex-1 space-y-1 overflow-y-auto px-3 pb-6">
          {filteredClients.length === 0 && (
            <p className="px-4 py-12 text-center text-[15px] text-[#71717A]">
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
                className={`block w-full rounded-xl px-4 py-4 text-left transition ${
                  isSelected
                    ? "bg-white shadow-[0_1px_2px_rgba(0,0,0,0.05)] ring-1 ring-black/[0.06]"
                    : "hover:bg-black/[0.03]"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-[16px] font-semibold text-[#18181B]">
                    {client.companyName}
                  </span>
                  <span className="shrink-0 text-[13px] tabular-nums text-[#71717A]">
                    {projCount} {projCount === 1 ? "proy." : "proy."}
                  </span>
                </div>
                <p className="mt-1 text-[14.5px] text-[#52525B]">
                  {client.contactName}
                </p>
                <div className="mt-2 flex items-center justify-between text-[13px] text-[#71717A]">
                  <span>{client.sector}</span>
                  <ClientStatusText status={client.status} />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Right Editorial Client Document */}
      <main className="flex-1 overflow-y-auto px-8 py-10 lg:px-14">
        {selectedClient ? (
          <div className="mx-auto max-w-3xl space-y-10">
            {/* Header */}
            <header className="space-y-3 border-b border-[#EAEAE6] pb-7">
              <div className="flex flex-wrap items-center gap-4 text-[14.5px] text-[#71717A]">
                <ClientStatusText status={selectedClient.status} />
                <span>·</span>
                <HealthIndicator health={selectedClient.health} />
                <span>·</span>
                <span>{selectedClient.sector}</span>
              </div>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h2 className="text-[30px] font-semibold tracking-tight text-[#18181B]">
                    {selectedClient.companyName}
                  </h2>
                  <p className="mt-1 text-[16px] text-[#52525B]">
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
                    className="rounded-lg border border-[#E4E4E0] bg-white p-2 text-[#71717A] transition hover:border-[#DC2626] hover:text-[#DC2626]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-6 pt-2 text-[14.5px] text-[#52525B]">
                <span className="flex items-center gap-2">
                  <Mail className="h-4 w-4 text-[#71717A]" />
                  {selectedClient.email}
                </span>
                <span className="flex items-center gap-2">
                  <Phone className="h-4 w-4 text-[#71717A]" />
                  {selectedClient.phone || "Sin teléfono"}
                </span>
              </div>
            </header>

            {/* Editorial Notes */}
            <section className="space-y-2.5">
              <label className="block text-[14px] font-medium text-[#71717A]">
                Contexto y notas de la cuenta
              </label>
              <textarea
                rows={3}
                value={selectedClient.notes}
                onChange={(e) =>
                  updateClient(selectedClient.id, { notes: e.target.value })
                }
                placeholder="Añade contexto clave, objetivos o preferencias del cliente..."
                className="w-full rounded-lg border border-[#EAEAE6] bg-white px-4 py-3 text-[15.5px] leading-relaxed text-[#18181B] focus:border-[#18181B] focus:outline-none"
              />
            </section>

            {/* Linked Projects */}
            <section className="space-y-3">
              <h3 className="text-[17px] font-semibold text-[#18181B]">
                Proyectos asociados ({clientProjects.length})
              </h3>
              <div className="divide-y divide-[#F0F0EC] border-y border-[#EAEAE6]">
                {clientProjects.map((project) => (
                  <button
                    key={project.id}
                    onClick={() => openProjectDetail(project.id)}
                    className="flex w-full items-center justify-between gap-4 py-4.5 text-left transition hover:bg-[#FAF9F7] px-2 -mx-2 rounded-lg"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="text-[16px] font-semibold text-[#18181B]">
                          {project.name}
                        </span>
                        <ServiceTag type={project.serviceType} />
                      </div>
                      <p className="text-[14.5px] text-[#71717A]">
                        {project.summary}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-5">
                      <ProjectStatusDot status={project.status} />
                      <span className="font-semibold tabular-nums text-[#18181B]">
                        {formatCurrency(project.budget)}
                      </span>
                      <ArrowUpRight className="h-4 w-4 text-[#71717A]" />
                    </div>
                  </button>
                ))}
                {clientProjects.length === 0 && (
                  <p className="py-6 text-[15px] text-[#71717A]">
                    Aún no hay proyectos vinculados a este cliente.
                  </p>
                )}
              </div>
            </section>

            {/* Quiet Embedded Conversation */}
            <section className="space-y-5 pt-2">
              <div className="flex items-center justify-between border-b border-[#EAEAE6] pb-3">
                <h3 className="text-[17px] font-semibold text-[#18181B]">
                  Conversación de cuenta
                </h3>
                <div className="flex gap-5 text-[14.5px]">
                  <button
                    onClick={() => setChatChannel("cliente")}
                    className={`pb-1 font-medium transition ${
                      chatChannel === "cliente"
                        ? "border-b-2 border-[#18181B] text-[#18181B]"
                        : "text-[#71717A] hover:text-[#18181B]"
                    }`}
                  >
                    Con cliente
                  </button>
                  <button
                    onClick={() => setChatChannel("interno")}
                    className={`pb-1 font-medium transition ${
                      chatChannel === "interno"
                        ? "border-b-2 border-[#18181B] text-[#18181B]"
                        : "text-[#71717A] hover:text-[#18181B]"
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
                      <span className="text-[15px] font-semibold text-[#18181B]">
                        {msg.senderName}
                      </span>
                      <span className="text-[13px] text-[#71717A]">
                        {formatMessageTime(msg.createdAt)}
                      </span>
                    </div>
                    <p className="text-[15.5px] leading-relaxed text-[#3F3F46]">
                      {msg.content}
                    </p>
                  </div>
                ))}
                {clientMessages.length === 0 && (
                  <p className="py-4 text-[15px] text-[#A1A1AA]">
                    Sin mensajes en este canal todavía.
                  </p>
                )}
              </div>

              <form
                onSubmit={handleSend}
                className="flex items-center gap-3 border-t border-[#F0F0EC] pt-4"
              >
                <input
                  value={chatDraft}
                  onChange={(e) => setChatDraft(e.target.value)}
                  placeholder={
                    chatChannel === "cliente"
                      ? `Escribir a ${selectedClient.contactName}...`
                      : "Añadir nota interna del equipo..."
                  }
                  className="flex-1 bg-transparent py-2 text-[15.5px] text-[#18181B] placeholder-[#A1A1AA] focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-[#18181B] px-4 py-2 text-[14.5px] font-medium text-white transition hover:bg-[#27272A]"
                >
                  Enviar
                </button>
              </form>
            </section>
          </div>
        ) : (
          <div className="py-20 text-center text-[15.5px] text-[#71717A]">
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
              <label className="block text-[13.5px] font-medium text-[#52525B]">
                Empresa *
              </label>
              <input
                required
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Ej. Estudio Brisa"
                className="mt-1 w-full rounded-lg border border-[#E4E4E0] bg-white px-3.5 py-2.5 text-[15px] focus:border-[#18181B] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[13.5px] font-medium text-[#52525B]">
                Contacto principal
              </label>
              <input
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                placeholder="Ej. Lucía Ortega"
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
                Teléfono
              </label>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#E4E4E0] bg-white px-3.5 py-2.5 text-[15px] focus:border-[#18181B] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-[13.5px] font-medium text-[#52525B]">
                Sector
              </label>
              <input
                value={sector}
                onChange={(e) => setSector(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#E4E4E0] bg-white px-3.5 py-2.5 text-[15px] focus:border-[#18181B] focus:outline-none"
              />
            </div>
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
              Crear cliente
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
