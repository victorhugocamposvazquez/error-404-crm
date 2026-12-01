"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Building2,
  Check,
  CheckCircle2,
  Circle,
  Compass,
  FolderKanban,
  Layers,
  Lock,
  MessageSquare,
  Plus,
  Search,
  Send,
  SlidersHorizontal,
  Sun,
  Users,
} from "lucide-react";

type ProposalId = "swiss" | "editorial" | "workspace";

const DEMO_LEADS = [
  {
    id: "1",
    company: "Energía Verde Levante",
    contact: "Raúl Espinosa",
    title: "CRM a medida para equipo de 14 comerciales",
    type: "CRM a medida",
    stage: "Propuesta",
    stageDot: "#D97706",
    value: "18.500 €",
    followUp: "Hoy, 16:30",
    nextAction: "Llamada de revisión económica",
    owner: "CM",
  },
  {
    id: "2",
    company: "Centro Fisio Bienestar",
    contact: "Laura Pardo",
    title: "Implantación CRM Clínicas (pre-creado)",
    type: "CRM ya creado",
    stage: "Discovery",
    stageDot: "#4F46E5",
    value: "4.200 €",
    followUp: "Hoy, 18:00",
    nextAction: "Enviar vídeo demo de 4 min",
    owner: "CM",
  },
  {
    id: "3",
    company: "Bodegas Altamira",
    contact: "Fernando Gil",
    title: "Portal B2B y CRM de distribuidores",
    type: "CRM a medida",
    stage: "Propuesta",
    stageDot: "#D97706",
    value: "24.000 €",
    followUp: "3 dic",
    nextAction: "Validar integración con ERP",
    owner: "HC",
  },
  {
    id: "4",
    company: "Carpintería Atelier",
    contact: "Andrés Mora",
    title: "Web corporativa + configurador de presupuestos",
    type: "Proyecto digital",
    stage: "Contactado",
    stageDot: "#2563EB",
    value: "9.600 €",
    followUp: "2 dic",
    nextAction: "Sesión de 30 min sobre catálogo",
    owner: "HC",
  },
  {
    id: "5",
    company: "Hábitat Costa",
    contact: "Patricia Ruiz",
    title: "CRM Inmobiliario pre-creado (2 oficinas)",
    type: "CRM ya creado",
    stage: "Nuevo",
    stageDot: "#71717A",
    value: "5.400 €",
    followUp: "Hoy",
    nextAction: "Primer contacto y cualificación",
    owner: "CM",
  },
];

const DEMO_PROJECTS = [
  {
    id: "p1",
    name: "CRM Pacientes y Presupuestos",
    client: "Clínica Dental Aura",
    contact: "Dra. Beatriz Navarro",
    type: "CRM a medida",
    status: "En curso",
    budget: "16.800 €",
    target: "18 dic",
    progress: 64,
    summary:
      "Embudo de primeras visitas, presupuestos de ortodoncia y panel de alta legibilidad para recepción.",
    tasks: [
      {
        id: "t1",
        title: "Diseñar ficha de paciente con historial de presupuestos",
        assignee: "Hugo",
        due: "2 dic",
        done: false,
        status: "En progreso",
      },
      {
        id: "t2",
        title: "Conectar recordatorios automáticos por email a las 48h",
        assignee: "Elena",
        due: "5 dic",
        done: false,
        status: "Pendiente",
      },
      {
        id: "t3",
        title: "Importar base inicial de 1.200 contactos limpios",
        assignee: "Diego",
        due: "29 nov",
        done: true,
        status: "Completada",
      },
    ],
    messages: [
      {
        id: "m1",
        author: "Dra. Beatriz Navarro",
        role: "Cliente",
        channel: "cliente",
        time: "11:20",
        text: "Hemos probado el enlace con recepción y se lee comodísimo. ¿Podemos añadir filtro por doctor asignado?",
      },
      {
        id: "m2",
        author: "Hugo Campos",
        role: "Error 404",
        channel: "cliente",
        time: "11:34",
        text: "Por supuesto, Beatriz. Hoy mismo dejamos ese filtro activo para que lo veáis mañana.",
      },
      {
        id: "m3",
        author: "Diego Roldán",
        role: "PM · Interno",
        channel: "interno",
        time: "09:45",
        text: "Feedback buenísimo de la clínica. Mantengamos la misma amplitud en la vista de presupuestos.",
      },
    ],
  },
  {
    id: "p2",
    name: "Despliegue CRM Inmobiliario Pro",
    client: "Norte Inmobiliaria",
    contact: "Javier Solís",
    type: "CRM ya creado",
    status: "En revisión",
    budget: "4.900 €",
    target: "6 dic",
    progress: 85,
    summary:
      "Despliegue de nuestro CRM Inmobiliario pre-creado con carga de 420 propiedades y formación a 6 agentes.",
    tasks: [
      {
        id: "t4",
        title: "Revisión final de permisos por oficina con Javier",
        assignee: "Elena",
        due: "Hoy",
        done: false,
        status: "En revisión",
      },
      {
        id: "t5",
        title: "Grabar 3 vídeos cortos de formación para comerciales",
        assignee: "Clara",
        due: "4 dic",
        done: false,
        status: "Pendiente",
      },
    ],
    messages: [
      {
        id: "m4",
        author: "Elena Vidal",
        role: "Dev · Interno",
        channel: "interno",
        time: "08:50",
        text: "Migración de las 420 propiedades completada sin incidencias. Listos para la demo de esta tarde.",
      },
    ],
  },
  {
    id: "p3",
    name: "Web Editorial + Portal de Obra",
    client: "Vela Arquitectura",
    contact: "Sofía Serrano",
    type: "Proyecto digital",
    status: "Planificación",
    budget: "11.200 €",
    target: "20 ene",
    progress: 25,
    summary:
      "Sitio web minimalista para el estudio y área privada para que cada propietario siga su obra.",
    tasks: [
      {
        id: "t6",
        title: "Definir arquitectura del portal privado de obra",
        assignee: "Diego",
        due: "3 dic",
        done: false,
        status: "En progreso",
      },
    ],
    messages: [],
  },
];

export default function DesignLabPage() {
  const [proposal, setProposal] = useState<ProposalId>("swiss");

  return (
    <div className="flex min-h-screen flex-col bg-[#FFFFFF] text-[#111111]">
      {/* Slim Comparison Switcher Bar */}
      <div className="sticky top-0 z-40 flex flex-wrap items-center justify-between gap-4 border-b border-[#27272A] bg-[#111113] px-6 py-3 text-white">
        <div className="flex items-center gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-md px-2.5 py-1.5 text-[13.5px] text-[#A1A1AA] transition hover:bg-white/10 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Versión anterior</span>
          </Link>
          <span className="h-4 w-px bg-white/15" />
          <span className="text-[14px] font-medium text-white">
            Laboratorio de Diseño SaaS
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 rounded-lg bg-white/10 p-1">
          {(
            [
              ["swiss", "1 · Precisión Suiza (Mercury / Stripe)"],
              ["editorial", "2 · App Nativa Editorial (Things 3 / Campsite)"],
              ["workspace", "3 · Workspace Operativo (Superthread)"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              onClick={() => setProposal(id)}
              className={`rounded-md px-3.5 py-1.5 text-[13.5px] font-medium transition ${
                proposal === id
                  ? "bg-white text-[#111113] shadow-sm"
                  : "text-[#D4D4D8] hover:text-white"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Live 1:1 Proposal Canvas */}
      <div className="flex-1">
        {proposal === "swiss" && <ProposalSwiss />}
        {proposal === "editorial" && <ProposalEditorial />}
        {proposal === "workspace" && <ProposalWorkspace />}
      </div>
    </div>
  );
}

/* ============================================================================
 * PROPUESTA 1: PRECISIÓN SUIZA (Mercury / Stripe / Cal.com)
 * Blanco puro, hairlines 1px, cero cajas flotantes, monocromo + puntos sutiles
 * ============================================================================ */
function ProposalSwiss() {
  const [selectedId, setSelectedId] = useState("1");
  const [filter, setFilter] = useState("Todos");
  const selected =
    DEMO_LEADS.find((l) => l.id === selectedId) || DEMO_LEADS[0];

  const rows =
    filter === "Todos"
      ? DEMO_LEADS
      : DEMO_LEADS.filter((l) => l.type === filter);

  return (
    <div className="flex min-h-[calc(100vh-57px)] bg-white text-[#0F172A]">
      {/* Crisp Minimal Sidebar */}
      <aside className="hidden w-[244px] shrink-0 flex-col border-r border-[#EAEAEA] bg-[#FAFAFA] px-4 py-6 lg:flex">
        <div className="flex items-center justify-between px-2.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-[#111111] text-[12px] font-semibold text-white">
              E4
            </div>
            <span className="text-[15px] font-semibold tracking-tight text-[#111111]">
              Error 404
            </span>
          </div>
          <span className="rounded border border-[#E5E5E5] bg-white px-1.5 py-0.5 text-[11px] font-medium text-[#71717A]">
            ⌘K
          </span>
        </div>

        <nav className="mt-7 space-y-0.5">
          {[
            { label: "Inicio", icon: Sun, active: false },
            { label: "Captación", icon: Compass, active: true, count: "5" },
            { label: "Clientes", icon: Building2, active: false, count: "4" },
            { label: "Proyectos", icon: FolderKanban, active: false, count: "4" },
            { label: "Mensajes", icon: MessageSquare, active: false, count: "7" },
            { label: "Catálogo CRMs", icon: Layers, active: false },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.label}
                className={`flex cursor-pointer items-center justify-between rounded-lg px-3 py-2.5 text-[15px] transition ${
                  item.active
                    ? "bg-[#EFEFEF] font-medium text-[#111111]"
                    : "text-[#52525B] hover:bg-[#F3F3F3] hover:text-[#111111]"
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-[17px] w-[17px] text-[#71717A]" />
                  <span>{item.label}</span>
                </span>
                {item.count && (
                  <span className="text-[13px] tabular-nums text-[#71717A]">
                    {item.count}
                  </span>
                )}
              </div>
            );
          })}
        </nav>

        <div className="mt-auto border-t border-[#EAEAEA] pt-4 px-2">
          <p className="text-[14px] font-medium text-[#111111]">Hugo Campos</p>
          <p className="text-[13px] text-[#71717A]">Dirección · Error 404</p>
        </div>
      </aside>

      {/* Main Architectural Canvas */}
      <div className="flex flex-1 flex-col">
        {/* Top Structural Bar */}
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#EAEAEA] px-8 py-4">
          <div className="flex items-center gap-3">
            <h1 className="text-[20px] font-semibold tracking-tight text-[#111111]">
              Captación
            </h1>
            <span className="text-[#D4D4D8]">/</span>
            <span className="text-[15px] text-[#71717A]">Pipeline activo</span>
          </div>

          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A1A1AA]" />
              <input
                readOnly
                placeholder="Filtrar oportunidades..."
                className="w-60 rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] py-2 pl-9 pr-3 text-[14.5px] text-[#111111] placeholder-[#A1A1AA] focus:outline-none"
              />
            </div>
            <button className="inline-flex items-center gap-2 rounded-lg bg-[#111111] px-4 py-2 text-[14.5px] font-medium text-white transition hover:bg-[#27272A]">
              <Plus className="h-4 w-4" />
              <span>Nueva oportunidad</span>
            </button>
          </div>
        </header>

        {/* Hairline Metric Strip (No floating boxes!) */}
        <div className="grid grid-cols-2 border-b border-[#EAEAEA] sm:grid-cols-4">
          {[
            ["Pipeline activo", "61.700 €", "5 oportunidades"],
            ["En propuesta", "42.500 €", "2 cierres próximos"],
            ["Seguimientos hoy", "3", "Clara y Hugo"],
            ["Conversión mes", "34%", "+6% vs mes anterior"],
          ].map(([label, val, sub], idx) => (
            <div
              key={label}
              className={`px-8 py-5 ${
                idx > 0 ? "border-l border-[#EAEAEA]" : ""
              }`}
            >
              <p className="text-[13.5px] font-medium text-[#71717A]">{label}</p>
              <p className="mt-1.5 text-[24px] font-semibold tracking-tight tabular-nums text-[#111111]">
                {val}
              </p>
              <p className="mt-0.5 text-[13.5px] text-[#71717A]">{sub}</p>
            </div>
          ))}
        </div>

        {/* Saved View Tabs */}
        <div className="flex items-center justify-between border-b border-[#EAEAEA] px-8">
          <div className="flex items-center gap-6">
            {["Todos", "CRM a medida", "CRM ya creado", "Proyecto digital"].map(
              (tab) => (
                <button
                  key={tab}
                  onClick={() => setFilter(tab)}
                  className={`border-b-2 py-3.5 text-[14.5px] font-medium transition ${
                    filter === tab
                      ? "border-[#111111] text-[#111111]"
                      : "border-transparent text-[#71717A] hover:text-[#111111]"
                  }`}
                >
                  {tab}
                </button>
              )
            )}
          </div>
          <span className="inline-flex items-center gap-1.5 text-[13.5px] text-[#71717A]">
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Ordenado por próximo seguimiento</span>
          </span>
        </div>

        {/* Spacious Hairline List + Attached Right Inspector */}
        <div className="flex flex-1 flex-col xl:flex-row">
          <div className="flex-1 divide-y divide-[#F0F0F0]">
            {rows.map((lead) => {
              const isSelected = lead.id === selected.id;
              return (
                <div
                  key={lead.id}
                  onClick={() => setSelectedId(lead.id)}
                  className={`flex cursor-pointer items-center justify-between gap-6 px-8 py-5 transition ${
                    isSelected ? "bg-[#F8F9FA]" : "hover:bg-[#FAFAFA]"
                  }`}
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-3">
                      <span className="text-[16px] font-semibold text-[#111111]">
                        {lead.company}
                      </span>
                      <span className="text-[14px] text-[#71717A]">
                        · {lead.type}
                      </span>
                    </div>
                    <p className="truncate text-[15px] text-[#52525B]">
                      {lead.title}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-8">
                    <div className="hidden text-right md:block">
                      <p className="text-[14.5px] font-medium text-[#111111]">
                        {lead.followUp}
                      </p>
                      <p className="text-[13.5px] text-[#71717A]">
                        {lead.nextAction}
                      </p>
                    </div>

                    <div className="flex w-28 items-center gap-2 text-[14.5px] text-[#3F3F46]">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: lead.stageDot }}
                      />
                      <span>{lead.stage}</span>
                    </div>

                    <span className="w-24 text-right text-[15.5px] font-semibold tabular-nums text-[#111111]">
                      {lead.value}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Crisp Attached Inspector (No popup modal) */}
          <aside className="w-full shrink-0 border-t border-[#EAEAEA] bg-[#FCFCFC] p-7 xl:w-[360px] xl:border-l xl:border-t-0">
            <p className="text-[13px] font-medium uppercase tracking-wider text-[#71717A]">
              Ficha rápida
            </p>
            <h2 className="mt-2 text-[20px] font-semibold text-[#111111]">
              {selected.company}
            </h2>
            <p className="mt-1 text-[15px] text-[#52525B]">{selected.title}</p>

            <div className="mt-6 space-y-4 border-t border-[#EAEAEA] pt-5 text-[14.5px]">
              <div className="flex justify-between">
                <span className="text-[#71717A]">Contacto</span>
                <span className="font-medium text-[#111111]">
                  {selected.contact}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#71717A]">Valor estimado</span>
                <span className="font-semibold tabular-nums text-[#111111]">
                  {selected.value}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#71717A]">Línea</span>
                <span className="text-[#111111]">{selected.type}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#71717A]">Siguiente paso</span>
                <span className="text-[#111111]">{selected.followUp}</span>
              </div>
            </div>

            <div className="mt-7 space-y-2.5">
              <button className="w-full rounded-lg bg-[#111111] px-4 py-2.5 text-[14.5px] font-medium text-white transition hover:bg-[#27272A]">
                Convertir en cliente y proyecto
              </button>
              <button className="w-full rounded-lg border border-[#E4E4E7] bg-white px-4 py-2.5 text-[14.5px] font-medium text-[#111111] transition hover:bg-[#F4F4F5]">
                Registrar seguimiento
              </button>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * PROPUESTA 2: APP NATIVA EDITORIAL (Things 3 / Campsite / Apple Mail)
 * Silencio visual absoluto, Maestro-Detalle dividido, sin popups
 * ============================================================================ */
function ProposalEditorial() {
  const [selectedId, setSelectedId] = useState("p1");
  const [channel, setChannel] = useState<"cliente" | "interno">("cliente");
  const [doneIds, setDoneIds] = useState<string[]>(["t3"]);

  const project =
    DEMO_PROJECTS.find((p) => p.id === selectedId) || DEMO_PROJECTS[0];

  const toggleDone = (id: string) => {
    setDoneIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  return (
    <div className="flex min-h-[calc(100vh-57px)] bg-[#FDFDFC] text-[#18181B]">
      {/* Narrow Quiet Icon/Section Rail */}
      <aside className="hidden w-[68px] shrink-0 flex-col items-center gap-3 border-r border-[#ECECE8] bg-[#F7F7F4] py-6 md:flex">
        <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-xl bg-[#18181B] text-[13px] font-semibold text-white">
          404
        </div>
        {[Sun, Compass, Building2, FolderKanban, MessageSquare, Layers].map(
          (Icon, i) => (
            <button
              key={i}
              className={`flex h-10 w-10 items-center justify-center rounded-xl transition ${
                i === 3
                  ? "bg-white text-[#18181B] shadow-sm ring-1 ring-black/5"
                  : "text-[#71717A] hover:bg-black/5 hover:text-[#18181B]"
              }`}
            >
              <Icon className="h-[19px] w-[19px]" />
            </button>
          )
        )}
      </aside>

      {/* Master List Pane */}
      <section className="w-full shrink-0 border-r border-[#ECECE8] bg-[#FAF9F7] md:w-[340px]">
        <div className="flex items-center justify-between px-6 py-6">
          <div>
            <h1 className="text-[20px] font-semibold tracking-tight text-[#18181B]">
              Proyectos
            </h1>
            <p className="text-[14px] text-[#71717A]">3 activos ahora mismo</p>
          </div>
          <button className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E4E4E0] bg-white text-[#18181B] hover:bg-[#F4F4F0]">
            <Plus className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-1 px-3 pb-6">
          {DEMO_PROJECTS.map((p) => {
            const active = p.id === project.id;
            return (
              <button
                key={p.id}
                onClick={() => setSelectedId(p.id)}
                className={`block w-full rounded-xl px-4 py-4 text-left transition ${
                  active
                    ? "bg-white shadow-[0_1px_2px_rgba(0,0,0,0.05)] ring-1 ring-black/[0.06]"
                    : "hover:bg-black/[0.03]"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13.5px] font-medium text-[#71717A]">
                    {p.client}
                  </span>
                  <span className="text-[13px] tabular-nums text-[#71717A]">
                    {p.progress}%
                  </span>
                </div>
                <p className="mt-1 text-[16px] font-semibold text-[#18181B]">
                  {p.name}
                </p>
                <p className="mt-1 text-[14px] text-[#71717A]">
                  {p.type} · Entrega {p.target}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Detail Document Canvas (Maximum Calm & Readability) */}
      <main className="flex-1 overflow-y-auto px-8 py-10 lg:px-16">
        <div className="mx-auto max-w-3xl space-y-10">
          {/* Clean Editorial Header */}
          <header className="space-y-3 border-b border-[#ECECE8] pb-8">
            <div className="flex flex-wrap items-center gap-3 text-[14.5px] text-[#71717A]">
              <span className="font-medium text-[#18181B]">{project.client}</span>
              <span>·</span>
              <span>{project.type}</span>
              <span>·</span>
              <span className="tabular-nums">{project.budget}</span>
              <span>·</span>
              <span>Objetivo {project.target}</span>
            </div>
            <h2 className="text-[30px] font-semibold tracking-tight text-[#18181B]">
              {project.name}
            </h2>
            <p className="text-[16.5px] leading-relaxed text-[#52525B]">
              {project.summary}
            </p>
          </header>

          {/* Quiet Tactile Tasks */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-[17px] font-semibold text-[#18181B]">
                Tareas en curso
              </h3>
              <span className="text-[14px] text-[#71717A]">
                Haz clic para completar
              </span>
            </div>

            <div className="divide-y divide-[#F0F0EC]">
              {project.tasks.map((t) => {
                const isDone = doneIds.includes(t.id);
                return (
                  <div
                    key={t.id}
                    onClick={() => toggleDone(t.id)}
                    className="flex cursor-pointer items-center justify-between gap-4 py-4 transition hover:opacity-85"
                  >
                    <div className="flex items-center gap-4">
                      {isDone ? (
                        <CheckCircle2 className="h-5 w-5 shrink-0 text-[#18181B]" />
                      ) : (
                        <Circle className="h-5 w-5 shrink-0 text-[#A1A1AA]" />
                      )}
                      <span
                        className={`text-[16px] ${
                          isDone
                            ? "text-[#A1A1AA] line-through"
                            : "text-[#18181B]"
                        }`}
                      >
                        {t.title}
                      </span>
                    </div>
                    <span className="shrink-0 text-[14px] text-[#71717A]">
                      {t.assignee} · {t.due}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Embedded Quiet Conversation */}
          <section className="space-y-5 border-t border-[#ECECE8] pt-8">
            <div className="flex items-center justify-between">
              <h3 className="text-[17px] font-semibold text-[#18181B]">
                Conversación
              </h3>
              <div className="flex gap-4 text-[14.5px]">
                <button
                  onClick={() => setChannel("cliente")}
                  className={`pb-1 font-medium transition ${
                    channel === "cliente"
                      ? "border-b-2 border-[#18181B] text-[#18181B]"
                      : "text-[#71717A] hover:text-[#18181B]"
                  }`}
                >
                  Con cliente ({project.contact})
                </button>
                <button
                  onClick={() => setChannel("interno")}
                  className={`pb-1 font-medium transition ${
                    channel === "interno"
                      ? "border-b-2 border-[#18181B] text-[#18181B]"
                      : "text-[#71717A] hover:text-[#18181B]"
                  }`}
                >
                  Notas internas
                </button>
              </div>
            </div>

            <div className="space-y-5">
              {project.messages
                .filter((m) => m.channel === channel)
                .map((m) => (
                  <div key={m.id} className="space-y-1">
                    <div className="flex items-baseline gap-2.5">
                      <span className="text-[15px] font-semibold text-[#18181B]">
                        {m.author}
                      </span>
                      <span className="text-[13.5px] text-[#71717A]">
                        {m.time}
                      </span>
                    </div>
                    <p className="text-[16px] leading-relaxed text-[#3F3F46]">
                      {m.text}
                    </p>
                  </div>
                ))}
            </div>

            <div className="flex items-center gap-3 border-t border-[#F0F0EC] pt-4">
              <input
                placeholder={
                  channel === "cliente"
                    ? `Responder a ${project.contact}...`
                    : "Escribir nota interna para el equipo..."
                }
                className="flex-1 bg-transparent py-2 text-[15.5px] text-[#18181B] placeholder-[#A1A1AA] focus:outline-none"
              />
              <button className="rounded-lg bg-[#18181B] px-4 py-2 text-[14.5px] font-medium text-white hover:bg-[#27272A]">
                Enviar
              </button>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}

/* ============================================================================
 * PROPUESTA 3: WORKSPACE OPERATIVO (Superthread / Productive)
 * Edición directa en línea + Chat contextual acoplado al lado de las tareas
 * ============================================================================ */
function ProposalWorkspace() {
  const project = DEMO_PROJECTS[0];
  const [chatChannel, setChatChannel] = useState<"interno" | "cliente">(
    "cliente"
  );
  const [statuses, setStatuses] = useState<Record<string, string>>({
    t1: "En progreso",
    t2: "Pendiente",
    t3: "Completada",
  });

  return (
    <div className="flex min-h-[calc(100vh-57px)] flex-col bg-white text-[#0F172A]">
      {/* Workspace Top Bar with Context Tabs */}
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5E7EB] px-6 py-3.5">
        <div className="flex items-center gap-3">
          <span className="rounded-md bg-[#0F172A] px-2.5 py-1 text-[13px] font-semibold text-white">
            Error 404
          </span>
          <span className="text-[#D1D5DB]">/</span>
          <span className="text-[15px] text-[#6B7280]">{project.client}</span>
          <span className="text-[#D1D5DB]">/</span>
          <span className="text-[15.5px] font-semibold text-[#0F172A]">
            {project.name}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="rounded-md border border-[#E5E7EB] bg-[#F9FAFB] px-3 py-1.5 text-[13.5px] font-medium text-[#374151]">
            Entrega: {project.target}
          </span>
          <span className="rounded-md border border-[#E5E7EB] bg-[#F9FAFB] px-3 py-1.5 text-[13.5px] font-semibold tabular-nums text-[#0F172A]">
            {project.budget}
          </span>
          <button className="inline-flex items-center gap-1.5 rounded-md bg-[#2563EB] px-3.5 py-1.5 text-[14px] font-medium text-white hover:bg-[#1D4ED8]">
            <Plus className="h-4 w-4" />
            <span>Nueva tarea</span>
          </button>
        </div>
      </header>

      {/* Main Split: Spacious Inline Tasks + Docked Live Chat */}
      <div className="flex flex-1 flex-col lg:flex-row">
        {/* Left: Tasks Table with Generous 64px Rows & Inline Status Edit */}
        <section className="flex-1 p-8">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h2 className="text-[22px] font-semibold tracking-tight text-[#0F172A]">
                Plan de trabajo y entregas
              </h2>
              <p className="mt-1 text-[15px] text-[#6B7280]">
                Edita estados directamente sobre la fila mientras conversas a la derecha.
              </p>
            </div>
            <div className="text-right">
              <span className="text-[14px] font-medium text-[#6B7280]">
                Avance global
              </span>
              <p className="text-[20px] font-semibold tabular-nums text-[#0F172A]">
                64%
              </p>
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-[#E5E7EB]">
            <div className="grid grid-cols-12 border-b border-[#E5E7EB] bg-[#F9FAFB] px-5 py-3 text-[13.5px] font-medium text-[#6B7280]">
              <div className="col-span-6">Tarea</div>
              <div className="col-span-3">Estado (clic para cambiar)</div>
              <div className="col-span-2">Responsable</div>
              <div className="col-span-1 text-right">Fecha</div>
            </div>

            <div className="divide-y divide-[#F3F4F6]">
              {project.tasks.map((t) => {
                const st = statuses[t.id] || t.status;
                const done = st === "Completada";
                return (
                  <div
                    key={t.id}
                    className="grid grid-cols-12 items-center px-5 py-5 text-[15.5px] transition hover:bg-[#F9FAFB]"
                  >
                    <div className="col-span-6 flex items-center gap-3 pr-4">
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                          done
                            ? "border-[#2563EB] bg-[#2563EB] text-white"
                            : "border-[#D1D5DB]"
                        }`}
                      >
                        {done && <Check className="h-3 w-3" />}
                      </span>
                      <span
                        className={
                          done
                            ? "text-[#9CA3AF] line-through"
                            : "font-medium text-[#111827]"
                        }
                      >
                        {t.title}
                      </span>
                    </div>

                    <div className="col-span-3">
                      <select
                        value={st}
                        onChange={(e) =>
                          setStatuses((prev) => ({
                            ...prev,
                            [t.id]: e.target.value,
                          }))
                        }
                        className="rounded-md border border-[#E5E7EB] bg-white px-3 py-1.5 text-[14px] font-medium text-[#374151] focus:border-[#2563EB] focus:outline-none"
                      >
                        <option>Pendiente</option>
                        <option>En progreso</option>
                        <option>En revisión</option>
                        <option>Completada</option>
                      </select>
                    </div>

                    <div className="col-span-2 text-[14.5px] text-[#4B5563]">
                      {t.assignee}
                    </div>
                    <div className="col-span-1 text-right text-[14px] tabular-nums text-[#6B7280]">
                      {t.due}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Right: Docked Contextual Chat Panel */}
        <aside className="flex w-full shrink-0 flex-col border-t border-[#E5E7EB] bg-[#FAFAFB] lg:w-[400px] lg:border-l lg:border-t-0">
          <div className="flex items-center justify-between border-b border-[#E5E7EB] bg-white px-5 py-4">
            <span className="text-[15.5px] font-semibold text-[#0F172A]">
              Chat del proyecto
            </span>
            <div className="flex rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] p-0.5 text-[13.5px]">
              <button
                onClick={() => setChatChannel("interno")}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 font-medium transition ${
                  chatChannel === "interno"
                    ? "bg-[#0F172A] text-white"
                    : "text-[#6B7280]"
                }`}
              >
                <Lock className="h-3.5 w-3.5" />
                Interno
              </button>
              <button
                onClick={() => setChatChannel("cliente")}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 font-medium transition ${
                  chatChannel === "cliente"
                    ? "bg-[#2563EB] text-white"
                    : "text-[#6B7280]"
                }`}
              >
                <Users className="h-3.5 w-3.5" />
                Cliente
              </button>
            </div>
          </div>

          <div className="flex-1 space-y-5 overflow-y-auto p-5">
            {project.messages
              .filter((m) => m.channel === chatChannel)
              .map((m) => (
                <div
                  key={m.id}
                  className="rounded-xl border border-[#E5E7EB] bg-white p-4"
                >
                  <div className="flex items-center justify-between text-[13.5px]">
                    <span className="font-semibold text-[#0F172A]">
                      {m.author}
                    </span>
                    <span className="text-[#9CA3AF]">{m.time}</span>
                  </div>
                  <p className="mt-1.5 text-[15px] leading-relaxed text-[#374151]">
                    {m.text}
                  </p>
                </div>
              ))}
          </div>

          <div className="flex items-center gap-2 border-t border-[#E5E7EB] bg-white p-4">
            <input
              placeholder={
                chatChannel === "cliente"
                  ? "Escribir al cliente..."
                  : "Nota interna del equipo..."
              }
              className="flex-1 rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] px-3.5 py-2.5 text-[14.5px] focus:border-[#2563EB] focus:bg-white focus:outline-none"
            />
            <button className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#0F172A] text-white hover:bg-[#1E293B]">
              <Send className="h-4 w-4" />
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
