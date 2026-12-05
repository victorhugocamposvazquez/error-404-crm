"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpRight,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Columns3,
  Command,
  Filter,
  FolderKanban,
  Inbox,
  LayoutList,
  MessageSquare,
  Moon,
  Phone,
  Plus,
  Search,
  Send,
  Sparkles,
  Sun,
  Target,
  TrendingUp,
  X,
} from "lucide-react";

type OptionId = "stripe" | "mercury" | "aura" | "obsidian" | "attio" | "bento";
type ScreenId = "hoy" | "oportunidades" | "proyecto";

interface DemoLead {
  id: string;
  company: string;
  contact: string;
  title: string;
  division: string;
  divisionColor: string;
  stage: "Nuevo" | "Contactado" | "Discovery" | "Propuesta";
  value: number;
  followUp: string;
  due: boolean;
  nextAction: string;
  owner: string;
  probability: number;
  notes: string;
}

interface DemoTask {
  id: string;
  title: string;
  tag: string;
  owner: string;
  due: string;
  done: boolean;
}

const INITIAL_LEADS: DemoLead[] = [
  {
    id: "l1",
    company: "Energía Verde Levante",
    contact: "Raúl Espinosa",
    title: "CRM a medida para equipo de 14 comerciales",
    division: "Error 404 · CRM",
    divisionColor: "#635BFF",
    stage: "Propuesta",
    value: 18500,
    followUp: "Hoy · 16:30",
    due: true,
    nextAction: "Llamada de revisión económica y cierre de alcance",
    owner: "HC",
    probability: 75,
    notes: "Ya aprobaron la demo técnica. Queda cerrar calendario de implantación en 6 semanas.",
  },
  {
    id: "l2",
    company: "Centro Fisio Bienestar",
    contact: "Laura Pardo",
    title: "Implantación CRM Clínicas + agenda pacientes",
    division: "Vertical Salud",
    divisionColor: "#00D4AA",
    stage: "Discovery",
    value: 4800,
    followUp: "Hoy · 18:00",
    due: true,
    nextAction: "Enviar vídeo demo de 4 min y propuesta estándar",
    owner: "CM",
    probability: 50,
    notes: "3 clínicas en Valencia. Buscan sustituir hojas de cálculo y recordatorios manuales.",
  },
  {
    id: "l3",
    company: "Bodegas Altamira",
    contact: "Fernando Gil",
    title: "Portal B2B y CRM de distribuidores",
    division: "Error 404 · CRM",
    divisionColor: "#635BFF",
    stage: "Propuesta",
    value: 24000,
    followUp: "Mañana · 11:00",
    due: false,
    nextAction: "Validar integración de pedidos con ERP actual",
    owner: "HC",
    probability: 65,
    notes: "Interés alto del director comercial. Requieren catálogo privado y alertas de reposición.",
  },
  {
    id: "l4",
    company: "Inmobiliaria Costa Norte",
    contact: "Marta Soler",
    title: "Automatización de captación y seguimiento",
    division: "Prospección",
    divisionColor: "#7C3AED",
    stage: "Contactado",
    value: 9600,
    followUp: "Jue · 10:30",
    due: false,
    nextAction: "Sesión de 30 min para revisar embudo de portales",
    owner: "CM",
    probability: 35,
    notes: "Detectado CRM antiguo sin automatizaciones. Muy receptiva en la primera llamada.",
  },
  {
    id: "l5",
    company: "Taller Industrial Navarro",
    contact: "Javier Navarro",
    title: "Web técnica + configurador de presupuestos",
    division: "Studio Web",
    divisionColor: "#F59E0B",
    stage: "Nuevo",
    value: 7200,
    followUp: "Vie · 12:00",
    due: false,
    nextAction: "Primera llamada de cualificación",
    owner: "HC",
    probability: 20,
    notes: "Llegó por recomendación de cliente actual.",
  },
];

const INITIAL_TASKS: DemoTask[] = [
  { id: "t1", title: "Definir arquitectura de permisos por sede", tag: "Backend", owner: "HC", due: "Hoy", done: true },
  { id: "t2", title: "Importar 1.240 contactos desde CSV histórico", tag: "Datos", owner: "CM", due: "Hoy", done: false },
  { id: "t3", title: "Revisar vista móvil del tablero comercial", tag: "UI/UX", owner: "HC", due: "Mañana", done: false },
  { id: "t4", title: "Configurar recordatorios automáticos por correo", tag: "Automatización", owner: "AL", due: "Jue", done: false },
];

const PROJECT_MESSAGES = [
  { id: "m1", author: "Carlos M.", initials: "CM", time: "10:14", text: "Subida la primera carga de prueba con 300 contactos reales. Sin duplicados." },
  { id: "m2", author: "Hugo C.", initials: "HC", time: "10:28", text: "Perfecto. Esta tarde a las 16:30 enseño el flujo completo a Raúl y cerramos el hito 2." },
  { id: "m3", author: "Ana L.", initials: "AL", time: "11:05", text: "Listos los textos de los correos de seguimiento. Solo falta validar el dominio remitente." },
];

const STAGES: DemoLead["stage"][] = ["Nuevo", "Contactado", "Discovery", "Propuesta"];

const STAGE_STYLE: Record<DemoLead["stage"], { dot: string; badgeLight: string; badgeDark: string }> = {
  Nuevo: { dot: "#64748B", badgeLight: "bg-slate-100 text-slate-700", badgeDark: "bg-slate-800/80 text-slate-300" },
  Contactado: { dot: "#2563EB", badgeLight: "bg-blue-50 text-blue-700", badgeDark: "bg-blue-500/15 text-blue-300" },
  Discovery: { dot: "#635BFF", badgeLight: "bg-indigo-50 text-indigo-700", badgeDark: "bg-indigo-500/15 text-indigo-300" },
  Propuesta: { dot: "#D97706", badgeLight: "bg-amber-50 text-amber-800", badgeDark: "bg-amber-500/15 text-amber-300" },
};

const OPTIONS: {
  id: OptionId;
  code: string;
  name: string;
  subtitle: string;
  inspiration: string;
  defaultDark: boolean;
  isNew?: boolean;
}[] = [
  {
    id: "stripe",
    code: "Opción 1",
    name: "Stripe Prism",
    subtitle: "Fintech moderno: sombras en capas, índigo eléctrico y sparklines",
    inspiration: "Stripe Dashboard · Billing · Radar",
    defaultDark: false,
    isNew: true,
  },
  {
    id: "mercury",
    code: "Opción 2",
    name: "Mercury Precision",
    subtitle: "Ultra-limpio, minimalismo financiero, alta confianza y foco en métricas",
    inspiration: "Mercury · Ramp · Brex",
    defaultDark: false,
    isNew: true,
  },
  {
    id: "aura",
    code: "Opción 3",
    name: "Aura Glass",
    subtitle: "Atmosférico, vidrio translúcido, reflejos sutiles y degradados vivos",
    inspiration: "Raycast · Arc · Framer",
    defaultDark: true,
    isNew: true,
  },
  {
    id: "obsidian",
    code: "Opción 4",
    name: "Obsidian Command",
    subtitle: "Técnico, afilado y de alta velocidad",
    inspiration: "Linear · Vercel",
    defaultDark: true,
  },
  {
    id: "attio",
    code: "Opción 5",
    name: "Attio Crisp",
    subtitle: "Editorial estructurado, blanco puro y tablas limpias",
    inspiration: "Attio · Notion",
    defaultDark: false,
  },
  {
    id: "bento",
    code: "Opción 6",
    name: "Studio Warm Bento",
    subtitle: "Cálido, piedra/lino y tarjetas Bento redondeadas",
    inspiration: "Craft · Apple · Cron",
    defaultDark: false,
  },
];

function eur(n: number) {
  return new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(n);
}

function MiniSparkline({ color, id }: { color: string; id: string }) {
  return (
    <svg viewBox="0 0 180 46" className="h-11 w-full overflow-visible" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.28" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path
        d="M2 38 C22 36, 30 28, 48 30 C66 32, 74 18, 92 20 C110 22, 120 12, 138 14 C154 16, 162 6, 178 4 L178 46 L2 46 Z"
        fill={`url(#${id})`}
      />
      <path
        d="M2 38 C22 36, 30 28, 48 30 C66 32, 74 18, 92 20 C110 22, 120 12, 138 14 C154 16, 162 6, 178 4"
        stroke={color}
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <circle cx="178" cy="4" r="3.5" fill={color} />
    </svg>
  );
}

export default function DesignLabPage() {
  const [option, setOption] = useState<OptionId>("stripe");
  const [dark, setDark] = useState<boolean>(false);
  const [screen, setScreen] = useState<ScreenId>("hoy");
  const [leads, setLeads] = useState<DemoLead[]>(INITIAL_LEADS);
  const [tasks, setTasks] = useState<DemoTask[]>(INITIAL_TASKS);
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  const [onlyDue, setOnlyDue] = useState(false);
  const [boardMode, setBoardMode] = useState(true);
  const [query, setQuery] = useState("");
  const [messages, setMessages] = useState(PROJECT_MESSAGES);
  const [draftMsg, setDraftMsg] = useState("");

  const selectOption = (next: OptionId) => {
    setOption(next);
    const meta = OPTIONS.find((o) => o.id === next);
    if (meta) setDark(meta.defaultDark);
  };

  const selectedLead = useMemo(() => leads.find((l) => l.id === selectedLeadId) ?? null, [leads, selectedLeadId]);

  const filteredLeads = useMemo(() => {
    const q = query.trim().toLowerCase();
    return leads.filter((l) => (!onlyDue || l.due) && (!q || `${l.company} ${l.contact} ${l.title}`.toLowerCase().includes(q)));
  }, [leads, onlyDue, query]);

  const totalPipeline = useMemo(() => leads.reduce((s, l) => s + l.value, 0), [leads]);
  const dueCount = useMemo(() => leads.filter((l) => l.due).length, [leads]);

  const stageBreakdown = useMemo(
    () =>
      STAGES.map((stage) => {
        const sum = leads.filter((l) => l.stage === stage).reduce((s, l) => s + l.value, 0);
        return { stage, sum, pct: totalPipeline ? Math.round((sum / totalPipeline) * 100) : 0 };
      }),
    [leads, totalPipeline]
  );

  const snoozeLead = (id: string) => {
    setLeads((prev) => prev.map((l) => (l.id === id ? { ...l, due: false, followUp: "Mañana · 10:00" } : l)));
  };

  const changeStage = (id: string, stage: DemoLead["stage"]) => {
    setLeads((prev) => prev.map((l) => (l.id === id ? { ...l, stage } : l)));
  };

  const toggleTask = (id: string) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  };

  const sendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftMsg.trim()) return;
    setMessages((prev) => [...prev, { id: `m-${Date.now()}`, author: "Hugo C.", initials: "HC", time: "Ahora", text: draftMsg.trim() }]);
    setDraftMsg("");
  };

  const t = useMemo(() => {
    if (option === "stripe") {
      return dark
        ? {
            shell: "bg-[#0A0D14] text-[#F1F5F9]",
            rail: "bg-[#0F131D] border-r border-white/[0.07]",
            topbar: "bg-[#0A0D14]/90 border-b border-white/[0.07] backdrop-blur",
            card: "bg-[#121726] border border-white/[0.08] rounded-xl shadow-[0_8px_28px_rgba(0,0,0,0.32)]",
            heroCard: "bg-gradient-to-br from-[#161C30] via-[#131829] to-[#121726] border border-[#635BFF]/30 rounded-xl shadow-[0_12px_32px_rgba(99,91,255,0.14)]",
            cardHover: "hover:border-[#635BFF]/45 hover:bg-[#171E30]",
            subtle: "bg-white/[0.05]",
            muted: "text-[#94A3B8]",
            muted2: "text-[#64748B]",
            accentBtn: "bg-[#635BFF] text-white hover:bg-[#5851DF] shadow-[0_2px_12px_rgba(99,91,255,0.38)]",
            ghostBtn: "bg-[#161C2C] text-[#E2E8F0] border border-white/[0.09] hover:bg-[#1E263B]",
            navActive: "bg-[#635BFF]/15 text-[#A5B4FC] font-semibold",
            navIdle: "text-[#94A3B8] hover:text-white hover:bg-white/[0.04]",
            input: "bg-[#0F131D] border border-white/[0.1] text-white placeholder:text-[#64748B]",
            divider: "border-white/[0.07]",
            accentText: "text-[#818CF8]",
            sparkColor: "#818CF8",
            progressTrack: "bg-white/[0.08]",
            progressFill: "bg-gradient-to-r from-[#635BFF] to-[#00D4AA]",
            brandBg: "bg-gradient-to-br from-[#635BFF] to-[#00D4AA]",
            mono: "",
            ambient: false,
          }
        : {
            shell: "bg-[#F6F9FC] text-[#0A2540]",
            rail: "bg-white border-r border-[#E3E8EE]",
            topbar: "bg-white/90 border-b border-[#E3E8EE] backdrop-blur",
            card: "bg-white rounded-xl border border-[#E3E8EE]/90 shadow-[0_2px_5px_rgba(50,50,93,0.06),0_1px_1px_rgba(0,0,0,0.04)]",
            heroCard: "bg-gradient-to-br from-white via-white to-[#F4F3FF] rounded-xl border border-[#635BFF]/20 shadow-[0_6px_20px_rgba(99,91,255,0.09),0_1px_2px_rgba(50,50,93,0.05)]",
            cardHover: "hover:border-[#635BFF]/40 hover:shadow-[0_6px_18px_rgba(50,50,93,0.09)]",
            subtle: "bg-[#F0F4F8]",
            muted: "text-[#425466]",
            muted2: "text-[#697386]",
            accentBtn: "bg-[#635BFF] text-white hover:bg-[#5349E8] shadow-[0_2px_6px_rgba(99,91,255,0.32)]",
            ghostBtn: "bg-white text-[#0A2540] border border-[#D8DEE4] shadow-[0_1px_1px_rgba(0,0,0,0.03)] hover:bg-[#F7FAFC]",
            navActive: "bg-[#635BFF]/[0.09] text-[#635BFF] font-semibold",
            navIdle: "text-[#425466] hover:text-[#0A2540] hover:bg-[#F6F9FC]",
            input: "bg-white border border-[#D8DEE4] text-[#0A2540] placeholder:text-[#8792A2] shadow-[0_1px_2px_rgba(0,0,0,0.02)]",
            divider: "border-[#E3E8EE]",
            accentText: "text-[#635BFF]",
            sparkColor: "#635BFF",
            progressTrack: "bg-[#E3E8EE]",
            progressFill: "bg-gradient-to-r from-[#635BFF] to-[#00D4AA]",
            brandBg: "bg-gradient-to-br from-[#635BFF] to-[#00D4AA]",
            mono: "",
            ambient: false,
          };
    }

    if (option === "mercury") {
      return dark
        ? {
            shell: "bg-[#0D0F12] text-[#F2F4F8]",
            rail: "bg-[#111419] border-r border-white/[0.06]",
            topbar: "bg-[#0D0F12]/95 border-b border-white/[0.06]",
            card: "bg-[#14181F] border border-white/[0.07] rounded-2xl",
            heroCard: "bg-[#14181F] border border-[#10B981]/25 rounded-2xl",
            cardHover: "hover:border-white/[0.16] hover:bg-[#191E27]",
            subtle: "bg-white/[0.05]",
            muted: "text-[#98A2B3]",
            muted2: "text-[#667085]",
            accentBtn: "bg-[#10B981] text-[#052E16] font-semibold hover:bg-[#34D399]",
            ghostBtn: "bg-[#14181F] text-[#E4E7EC] border border-white/[0.08] hover:bg-[#1D232D]",
            navActive: "bg-white/[0.08] text-white font-semibold",
            navIdle: "text-[#98A2B3] hover:text-white hover:bg-white/[0.04]",
            input: "bg-[#111419] border border-white/[0.09] text-white placeholder:text-[#667085]",
            divider: "border-white/[0.06]",
            accentText: "text-[#34D399]",
            sparkColor: "#10B981",
            progressTrack: "bg-white/[0.08]",
            progressFill: "bg-[#10B981]",
            brandBg: "bg-gradient-to-br from-[#10B981] to-[#0EA5E9]",
            mono: "",
            ambient: false,
          }
        : {
            shell: "bg-[#F8F9FC] text-[#101828]",
            rail: "bg-[#F3F5FA] border-r border-[#E4E7EC]",
            topbar: "bg-[#F8F9FC]/90 border-b border-[#E4E7EC] backdrop-blur",
            card: "bg-white border border-[#E4E7EC] rounded-2xl shadow-[0_1px_2px_rgba(16,24,40,0.04)]",
            heroCard: "bg-white border border-[#D0D5DD] rounded-2xl shadow-[0_4px_16px_rgba(16,24,40,0.05)]",
            cardHover: "hover:border-[#98A2B3] hover:shadow-[0_4px_12px_rgba(16,24,40,0.06)]",
            subtle: "bg-[#EEF2F6]",
            muted: "text-[#475467]",
            muted2: "text-[#667085]",
            accentBtn: "bg-[#101828] text-white hover:bg-[#1D2939]",
            ghostBtn: "bg-white text-[#344054] border border-[#D0D5DD] hover:bg-[#F9FAFB]",
            navActive: "bg-white text-[#101828] font-semibold shadow-[0_1px_3px_rgba(16,24,40,0.08)]",
            navIdle: "text-[#475467] hover:text-[#101828] hover:bg-white/60",
            input: "bg-white border border-[#D0D5DD] text-[#101828] placeholder:text-[#98A2B3]",
            divider: "border-[#EAECF0]",
            accentText: "text-[#059669]",
            sparkColor: "#059669",
            progressTrack: "bg-[#EAECF0]",
            progressFill: "bg-[#059669]",
            brandBg: "bg-gradient-to-br from-[#101828] to-[#344054]",
            mono: "",
            ambient: false,
          };
    }

    if (option === "aura") {
      return dark
        ? {
            shell: "bg-[#070812] text-[#F8FAFC]",
            rail: "bg-white/[0.03] border-r border-white/[0.08] backdrop-blur-xl",
            topbar: "bg-white/[0.02] border-b border-white/[0.08] backdrop-blur-xl",
            card: "bg-white/[0.045] border border-white/[0.1] rounded-2xl backdrop-blur-xl shadow-[0_8px_32px_rgba(0,0,0,0.35)]",
            heroCard: "bg-gradient-to-br from-[#6366F1]/20 via-white/[0.06] to-[#06B6D4]/15 border border-white/[0.16] rounded-2xl backdrop-blur-xl shadow-[0_12px_40px_rgba(99,102,241,0.22)]",
            cardHover: "hover:bg-white/[0.08] hover:border-white/[0.2]",
            subtle: "bg-white/[0.06]",
            muted: "text-[#CBD5E1]",
            muted2: "text-[#94A3B8]",
            accentBtn: "bg-gradient-to-r from-[#6366F1] via-[#8B5CF6] to-[#06B6D4] text-white hover:opacity-95 shadow-[0_4px_20px_rgba(99,102,241,0.4)]",
            ghostBtn: "bg-white/[0.06] text-white border border-white/[0.12] hover:bg-white/[0.12]",
            navActive: "bg-white/[0.12] text-white font-semibold border border-white/[0.14]",
            navIdle: "text-[#94A3B8] hover:text-white hover:bg-white/[0.06]",
            input: "bg-white/[0.05] border border-white/[0.12] text-white placeholder:text-[#94A3B8]",
            divider: "border-white/[0.08]",
            accentText: "text-[#38BDF8]",
            sparkColor: "#38BDF8",
            progressTrack: "bg-white/[0.1]",
            progressFill: "bg-gradient-to-r from-[#6366F1] via-[#A855F7] to-[#38BDF8]",
            brandBg: "bg-gradient-to-br from-[#6366F1] via-[#A855F7] to-[#06B6D4]",
            mono: "",
            ambient: true,
          }
        : {
            shell: "bg-[#F4F6FD] text-[#0F172A]",
            rail: "bg-white/70 border-r border-white/80 backdrop-blur-xl",
            topbar: "bg-white/70 border-b border-white/80 backdrop-blur-xl",
            card: "bg-white/80 border border-white rounded-2xl backdrop-blur-xl shadow-[0_8px_30px_rgba(99,102,241,0.07)]",
            heroCard: "bg-gradient-to-br from-white/95 via-[#EEF2FF]/90 to-[#ECFEFF]/90 border border-[#818CF8]/30 rounded-2xl backdrop-blur-xl shadow-[0_12px_36px_rgba(99,102,241,0.12)]",
            cardHover: "hover:bg-white hover:shadow-[0_10px_28px_rgba(99,102,241,0.12)]",
            subtle: "bg-[#E2E8F0]/60",
            muted: "text-[#475569]",
            muted2: "text-[#64748B]",
            accentBtn: "bg-gradient-to-r from-[#4F46E5] to-[#0EA5E9] text-white hover:opacity-95 shadow-[0_4px_14px_rgba(79,70,229,0.28)]",
            ghostBtn: "bg-white/80 text-[#1E293B] border border-[#E2E8F0] hover:bg-white",
            navActive: "bg-white text-[#4F46E5] font-semibold shadow-sm",
            navIdle: "text-[#475569] hover:text-[#0F172A] hover:bg-white/60",
            input: "bg-white/80 border border-[#CBD5E1] text-[#0F172A] placeholder:text-[#94A3B8]",
            divider: "border-[#E2E8F0]/80",
            accentText: "text-[#4F46E5]",
            sparkColor: "#4F46E5",
            progressTrack: "bg-[#E2E8F0]",
            progressFill: "bg-gradient-to-r from-[#4F46E5] to-[#0EA5E9]",
            brandBg: "bg-gradient-to-br from-[#4F46E5] to-[#0EA5E9]",
            mono: "",
            ambient: true,
          };
    }

    if (option === "obsidian") {
      return dark
        ? {
            shell: "bg-[#090A0F] text-[#F3F4F6]",
            rail: "bg-[#0E1017] border-r border-white/[0.07]",
            topbar: "bg-[#0B0D13]/90 border-b border-white/[0.07] backdrop-blur",
            card: "bg-[#12151E] border border-white/[0.08] rounded-xl",
            heroCard: "bg-[#12151E] border border-[#38BDF8]/30 rounded-xl",
            cardHover: "hover:border-[#38BDF8]/40 hover:bg-[#161A26]",
            subtle: "bg-white/[0.04]",
            muted: "text-[#8B92A5]",
            muted2: "text-[#636A7E]",
            accentBtn: "bg-[#3B82F6] text-white hover:bg-[#2563EB] shadow-[0_0_24px_rgba(59,130,246,0.28)]",
            ghostBtn: "bg-white/[0.05] text-[#D1D5DB] border border-white/[0.08] hover:bg-white/[0.09]",
            navActive: "bg-white/[0.08] text-white border border-white/[0.08]",
            navIdle: "text-[#8B92A5] hover:text-white hover:bg-white/[0.04]",
            input: "bg-[#0B0D13] border border-white/[0.09] text-white placeholder:text-[#636A7E]",
            divider: "border-white/[0.07]",
            accentText: "text-[#38BDF8]",
            sparkColor: "#38BDF8",
            progressTrack: "bg-white/[0.08]",
            progressFill: "bg-gradient-to-r from-[#3B82F6] to-[#38BDF8]",
            brandBg: "bg-gradient-to-br from-[#2563EB] to-[#38BDF8]",
            mono: "font-mono",
            ambient: false,
          }
        : {
            shell: "bg-[#F6F7FA] text-[#0F172A]",
            rail: "bg-[#FFFFFF] border-r border-[#E2E8F0]",
            topbar: "bg-white/90 border-b border-[#E2E8F0] backdrop-blur",
            card: "bg-white border border-[#E2E8F0] rounded-xl shadow-[0_1px_2px_rgba(15,23,42,0.04)]",
            heroCard: "bg-white border border-[#2563EB]/30 rounded-xl shadow-[0_2px_10px_rgba(37,99,235,0.07)]",
            cardHover: "hover:border-[#2563EB]/40 hover:shadow-[0_4px_16px_rgba(37,99,235,0.08)]",
            subtle: "bg-[#F1F5F9]",
            muted: "text-[#475569]",
            muted2: "text-[#64748B]",
            accentBtn: "bg-[#0F172A] text-white hover:bg-[#1E293B]",
            ghostBtn: "bg-white text-[#334155] border border-[#E2E8F0] hover:bg-[#F8FAFC]",
            navActive: "bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE]",
            navIdle: "text-[#475569] hover:text-[#0F172A] hover:bg-[#F1F5F9]",
            input: "bg-[#F8FAFC] border border-[#E2E8F0] text-[#0F172A] placeholder:text-[#94A3B8]",
            divider: "border-[#E2E8F0]",
            accentText: "text-[#2563EB]",
            sparkColor: "#2563EB",
            progressTrack: "bg-[#E2E8F0]",
            progressFill: "bg-[#2563EB]",
            brandBg: "bg-gradient-to-br from-[#0F172A] to-[#2563EB]",
            mono: "font-mono",
            ambient: false,
          };
    }

    if (option === "attio") {
      return dark
        ? {
            shell: "bg-[#111214] text-[#F4F4F5]",
            rail: "bg-[#16171A] border-r border-[#27272A]",
            topbar: "bg-[#111214]/95 border-b border-[#27272A]",
            card: "bg-[#18191D] border border-[#27272A] rounded-lg",
            heroCard: "bg-[#18191D] border border-[#3F3F46] rounded-lg",
            cardHover: "hover:border-[#3F3F46] hover:bg-[#1E2025]",
            subtle: "bg-[#222328]",
            muted: "text-[#A1A1AA]",
            muted2: "text-[#71717A]",
            accentBtn: "bg-[#F4F4F5] text-[#111214] hover:bg-white",
            ghostBtn: "bg-[#18191D] text-[#E4E4E7] border border-[#27272A] hover:bg-[#222328]",
            navActive: "bg-[#27272A] text-white font-semibold",
            navIdle: "text-[#A1A1AA] hover:text-white hover:bg-[#1E1F23]",
            input: "bg-[#18191D] border border-[#27272A] text-white placeholder:text-[#71717A]",
            divider: "border-[#27272A]",
            accentText: "text-[#A78BFA]",
            sparkColor: "#A78BFA",
            progressTrack: "bg-[#27272A]",
            progressFill: "bg-[#8B5CF6]",
            brandBg: "bg-[#27272A]",
            mono: "",
            ambient: false,
          }
        : {
            shell: "bg-[#FFFFFF] text-[#18181B]",
            rail: "bg-[#FAFAFB] border-r border-[#E4E4E7]",
            topbar: "bg-white border-b border-[#E4E4E7]",
            card: "bg-white border border-[#E4E4E7] rounded-lg shadow-[0_1px_2px_rgba(0,0,0,0.03)]",
            heroCard: "bg-white border border-[#D4D4D8] rounded-lg shadow-[0_2px_8px_rgba(0,0,0,0.04)]",
            cardHover: "hover:border-[#D4D4D8] hover:bg-[#FAFAFB]",
            subtle: "bg-[#F4F4F5]",
            muted: "text-[#52525B]",
            muted2: "text-[#71717A]",
            accentBtn: "bg-[#18181B] text-white hover:bg-[#27272A]",
            ghostBtn: "bg-white text-[#27272A] border border-[#E4E4E7] hover:bg-[#F4F4F5]",
            navActive: "bg-white text-[#18181B] font-semibold shadow-[0_1px_2px_rgba(0,0,0,0.06)] border border-[#E4E4E7]",
            navIdle: "text-[#52525B] hover:text-[#18181B] hover:bg-[#F4F4F5]",
            input: "bg-white border border-[#E4E4E7] text-[#18181B] placeholder:text-[#A1A1AA]",
            divider: "border-[#E4E4E7]",
            accentText: "text-[#4F46E5]",
            sparkColor: "#4F46E5",
            progressTrack: "bg-[#E4E4E7]",
            progressFill: "bg-[#18181B]",
            brandBg: "bg-[#18181B]",
            mono: "",
            ambient: false,
          };
    }

    // Studio Warm Bento
    return dark
      ? {
          shell: "bg-[#141311] text-[#F5F2EB]",
          rail: "bg-[#1C1A17] border-r border-white/[0.06]",
          topbar: "bg-[#141311]/90 border-b border-white/[0.06]",
          card: "bg-[#1E1C19] rounded-[20px] shadow-[0_6px_24px_rgba(0,0,0,0.28)] border border-white/[0.05]",
          heroCard: "bg-[#23201C] rounded-[20px] shadow-[0_8px_28px_rgba(0,0,0,0.34)] border border-[#D97757]/25",
          cardHover: "hover:bg-[#25221E] hover:-translate-y-[1px]",
          subtle: "bg-[#282521]",
          muted: "text-[#B8B0A4]",
          muted2: "text-[#8A8276]",
          accentBtn: "bg-[#D97757] text-[#141311] font-semibold hover:bg-[#E58667]",
          ghostBtn: "bg-[#25221E] text-[#E9E4DC] hover:bg-[#2F2B26]",
          navActive: "bg-[#2A2621] text-[#F5F2EB] shadow-sm",
          navIdle: "text-[#A8A095] hover:text-[#F5F2EB] hover:bg-white/[0.04]",
          input: "bg-[#1E1C19] border border-white/[0.08] text-[#F5F2EB] placeholder:text-[#8A8276]",
          divider: "border-white/[0.07]",
          accentText: "text-[#E5987E]",
          sparkColor: "#D97757",
          progressTrack: "bg-[#2C2824]",
          progressFill: "bg-[#D97757]",
          brandBg: "bg-[#D97757]",
          mono: "",
          ambient: false,
        }
      : {
          shell: "bg-[#F3EFE9] text-[#1F1C18]",
          rail: "bg-[#EAE4DA] border-r border-[#DED7CB]",
          topbar: "bg-[#F3EFE9]/90 border-b border-[#E3DDD2]",
          card: "bg-[#FFFDF9] rounded-[20px] shadow-[0_2px_12px_rgba(31,28,24,0.05)] border border-[#E8E2D8]",
          heroCard: "bg-[#FFFDF9] rounded-[20px] shadow-[0_6px_22px_rgba(30,77,59,0.08)] border border-[#1E4D3B]/20",
          cardHover: "hover:shadow-[0_8px_24px_rgba(31,28,24,0.08)] hover:-translate-y-[1px]",
          subtle: "bg-[#F4EFE6]",
          muted: "text-[#5E574E]",
          muted2: "text-[#867E73]",
          accentBtn: "bg-[#1E4D3B] text-[#FFFDF9] hover:bg-[#173D2F]",
          ghostBtn: "bg-[#FFFDF9] text-[#2F2A24] border border-[#E2DBD0] hover:bg-[#F4EFE6]",
          navActive: "bg-[#FFFDF9] text-[#1F1C18] shadow-[0_2px_8px_rgba(31,28,24,0.06)]",
          navIdle: "text-[#5E574E] hover:text-[#1F1C18] hover:bg-[#FFFDF9]/60",
          input: "bg-[#FFFDF9] border border-[#E2DBD0] text-[#1F1C18] placeholder:text-[#9A9287]",
          divider: "border-[#E5DFD4]",
          accentText: "text-[#1E4D3B]",
          sparkColor: "#1E4D3B",
          progressTrack: "bg-[#E5DFD4]",
          progressFill: "bg-[#1E4D3B]",
          brandBg: "bg-[#1E4D3B]",
          mono: "",
          ambient: false,
        };
  }, [option, dark]);

  const currentMeta = OPTIONS.find((o) => o.id === option)!;

  return (
    <div className="flex min-h-screen flex-col bg-[#090A0F] text-white">
      {/* ── Barra superior del Laboratorio de Prototipos ───────────────────── */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0B0D12]/95 px-4 py-3 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 text-[13px] font-medium text-white/80 transition hover:bg-white/10 hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Volver al CRM
            </Link>
            <div className="hidden h-5 w-px bg-white/10 sm:block" />
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-indigo-400" />
              <span className="text-[14px] font-semibold tracking-tight text-white">Design Lab · 6 Propuestas</span>
            </div>
          </div>

          {/* Toggle claro / oscuro */}
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.04] p-0.5">
              {(
                [
                  ["hoy", "Hoy"],
                  ["oportunidades", "Oportunidades"],
                  ["proyecto", "Proyecto"],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setScreen(id)}
                  className={`rounded-md px-2.5 py-1 text-[12px] font-semibold transition ${
                    screen === id ? "bg-indigo-500 text-white" : "text-white/65 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setDark((d) => !d)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 text-[12.5px] font-medium text-white/85 transition hover:bg-white/10"
            >
              {dark ? <Sun className="h-3.5 w-3.5 text-amber-300" /> : <Moon className="h-3.5 w-3.5 text-indigo-300" />}
              <span className="hidden sm:inline">{dark ? "Claro" : "Oscuro"}</span>
            </button>
          </div>
        </div>

        {/* Selector de las 6 propuestas */}
        <div className="mx-auto mt-2.5 flex max-w-[1600px] items-center gap-1.5 overflow-x-auto pb-0.5">
          {OPTIONS.map((o) => {
            const active = option === o.id;
            return (
              <button
                key={o.id}
                type="button"
                onClick={() => selectOption(o.id)}
                className={`flex shrink-0 items-center gap-2 rounded-lg px-3 py-1.5 text-left transition ${
                  active
                    ? "bg-white text-[#0B0D12] shadow-sm"
                    : "border border-white/[0.08] bg-white/[0.03] text-white/75 hover:bg-white/10 hover:text-white"
                }`}
              >
                <span className={`text-[10.5px] font-bold uppercase tracking-wider ${active ? "text-indigo-600" : "text-white/45"}`}>
                  {o.code}
                </span>
                <span className="text-[13px] font-semibold">{o.name}</span>
                {o.isNew && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                      active ? "bg-indigo-100 text-indigo-700" : "bg-indigo-500/25 text-indigo-200"
                    }`}
                  >
                    Nuevo
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Sub-banda con explicación rápida de la opción seleccionada */}
        <div className="mx-auto mt-2 flex max-w-[1600px] flex-wrap items-center gap-2 border-t border-white/[0.07] pt-2 text-[12px] text-white/75">
          <span className="font-semibold text-white">{currentMeta.name}:</span>
          <span>{currentMeta.subtitle}</span>
          <span className="text-white/35">·</span>
          <span className="text-white/50">Inspiración: {currentMeta.inspiration}</span>
        </div>
      </header>

      {/* ── Lienzo interactivo del CRM prototipado ────────────────────────── */}
      <div className={`relative flex flex-1 overflow-hidden transition-colors duration-200 ${t.shell}`}>
        {/* Fondo atmosférico radial solo para Opción 3 (Aura Glass) */}
        {t.ambient && (
          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
            <div
              className="absolute -left-24 -top-24 h-[420px] w-[420px] rounded-full blur-[110px]"
              style={{ background: dark ? "rgba(99,102,241,0.22)" : "rgba(99,102,241,0.16)" }}
            />
            <div
              className="absolute right-0 top-12 h-[360px] w-[360px] rounded-full blur-[110px]"
              style={{ background: dark ? "rgba(6,182,212,0.18)" : "rgba(14,165,233,0.14)" }}
            />
          </div>
        )}

        {/* Sidebar del prototipo */}
        <aside className={`relative z-10 hidden w-[252px] shrink-0 flex-col justify-between p-4 lg:flex ${t.rail}`}>
          <div className="space-y-5">
            <div className={`flex items-center justify-between px-2.5 py-2 ${option === "bento" ? "rounded-2xl" : "rounded-xl"} ${t.subtle}`}>
              <div className="flex items-center gap-2.5">
                <div className={`flex h-8 w-8 items-center justify-center rounded-lg text-[12px] font-bold text-white ${t.brandBg}`}>
                  E4
                </div>
                <div>
                  <div className="text-[13.5px] font-semibold leading-tight">Error 404</div>
                  <div className={`text-[11.5px] ${t.muted2}`}>Todas las divisiones</div>
                </div>
              </div>
              <ChevronRight className={`h-4 w-4 ${t.muted2}`} />
            </div>

            <div className="flex items-center gap-2">
              <div className={`flex h-9 flex-1 items-center gap-2 rounded-lg px-2.5 text-[13px] ${t.input}`}>
                <Search className={`h-3.5 w-3.5 ${t.muted2}`} />
                <span className={`flex-1 truncate ${t.muted2}`}>Buscar...</span>
                <kbd className={`rounded px-1.5 py-0.5 text-[10.5px] ${t.subtle} ${t.muted}`}>⌘K</kbd>
              </div>
              <button
                type="button"
                onClick={() => setScreen("oportunidades")}
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition ${t.accentBtn}`}
                title="Crear nuevo"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <nav className="space-y-4">
              <div>
                <div className={`mb-1.5 px-2.5 text-[11px] font-semibold uppercase tracking-wider ${t.muted2}`}>Operativa</div>
                <div className="space-y-1">
                  {[
                    { id: "hoy" as const, label: "Hoy", icon: Inbox, badge: dueCount },
                    { id: "oportunidades" as const, label: "Oportunidades", icon: Target, badge: leads.length },
                    { id: "proyecto" as const, label: "Proyectos", icon: FolderKanban, badge: 3 },
                  ].map((item) => {
                    const Icon = item.icon;
                    const active = screen === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setScreen(item.id)}
                        className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-[14px] transition ${
                          active ? t.navActive : t.navIdle
                        }`}
                      >
                        <span className="flex items-center gap-2.5">
                          <Icon className="h-4 w-4" />
                          <span>{item.label}</span>
                        </span>
                        <span className={`rounded-full px-2 py-0.5 text-[11.5px] tabular-nums ${t.subtle} ${t.muted}`}>
                          {item.badge}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className={`mb-1.5 px-2.5 text-[11px] font-semibold uppercase tracking-wider ${t.muted2}`}>Espacio</div>
                <div className="space-y-1">
                  {[
                    { label: "Empresas", icon: Building2 },
                    { label: "Conversaciones", icon: MessageSquare },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <div key={item.label} className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-[14px] ${t.navIdle}`}>
                        <Icon className="h-4 w-4" />
                        <span>{item.label}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </nav>
          </div>

          <div className={`flex items-center gap-2.5 border-t pt-3 ${t.divider}`}>
            <div className={`flex h-8 w-8 items-center justify-center rounded-full text-[12px] font-bold text-white ${t.brandBg}`}>HC</div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-[13px] font-semibold">Hugo Campos</div>
              <div className={`truncate text-[11.5px] ${t.muted2}`}>Studio Owner</div>
            </div>
          </div>
        </aside>

        {/* Área principal */}
        <main className="relative z-10 flex min-w-0 flex-1 flex-col">
          <div className={`flex flex-wrap items-center justify-between gap-3 px-6 py-4 ${t.topbar}`}>
            <div>
              <div className={`flex items-center gap-2 text-[12px] font-medium ${t.muted2}`}>
                <span>Error 404</span>
                <span>/</span>
                <span className={t.accentText}>
                  {screen === "hoy" ? "Resumen ejecutivo" : screen === "oportunidades" ? "Pipeline comercial" : "Energía Verde · Implantación"}
                </span>
              </div>
              <h1 className="mt-0.5 text-[22px] font-semibold tracking-tight">
                {screen === "hoy" ? "Buenos días, Hugo" : screen === "oportunidades" ? "Oportunidades" : "CRM Comercial · Energía Verde"}
              </h1>
            </div>

            <div className="flex items-center gap-2">
              {screen === "oportunidades" && (
                <div className={`flex items-center rounded-lg p-0.5 ${t.subtle}`}>
                  <button
                    type="button"
                    onClick={() => setBoardMode(true)}
                    className={`flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[13px] font-medium transition ${
                      boardMode ? t.navActive : t.muted
                    }`}
                  >
                    <Columns3 className="h-3.5 w-3.5" />
                    Tablero
                  </button>
                  <button
                    type="button"
                    onClick={() => setBoardMode(false)}
                    className={`flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[13px] font-medium transition ${
                      !boardMode ? t.navActive : t.muted
                    }`}
                  >
                    <LayoutList className="h-3.5 w-3.5" />
                    Lista
                  </button>
                </div>
              )}
              <button
                type="button"
                onClick={() => setSelectedLeadId(leads[0].id)}
                className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-[13.5px] font-semibold transition ${t.accentBtn}`}
              >
                <Plus className="h-4 w-4" />
                {screen === "proyecto" ? "Nueva tarea" : "Nueva oportunidad"}
              </button>
            </div>
          </div>

          <div className="mx-auto w-full max-w-[1320px] flex-1 p-6">
            {screen === "hoy" && (
              <div className="space-y-6">
                {/* KPI Strip moderno con Sparkline SVG y barra de embudo */}
                <div className="grid gap-4 md:grid-cols-12">
                  <div className={`${t.heroCard} p-5 md:col-span-5`}>
                    <div className="flex items-center justify-between">
                      <span className={`text-[12.5px] font-semibold ${t.muted}`}>Pipeline activo</span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11.5px] font-semibold text-emerald-500">
                        <TrendingUp className="h-3 w-3" /> +18,4% este mes
                      </span>
                    </div>
                    <div className="mt-2 flex items-end justify-between gap-4">
                      <div>
                        <div className={`text-[30px] font-semibold tracking-tight tabular-nums ${t.mono}`}>
                          {eur(totalPipeline)}
                        </div>
                        <p className={`mt-1 text-[12px] ${t.muted2}`}>5 oportunidades · 72% del objetivo Q4</p>
                      </div>
                      <div className="w-36 shrink-0">
                        <MiniSparkline color={t.sparkColor} id={`spark-${option}-${dark ? "d" : "l"}`} />
                      </div>
                    </div>
                    {/* Barra segmentada de etapas */}
                    <div className="mt-4 flex h-2 w-full overflow-hidden rounded-full gap-0.5">
                      {stageBreakdown.map((s) => (
                        <div
                          key={s.stage}
                          style={{ width: `${Math.max(s.pct, 6)}%`, backgroundColor: STAGE_STYLE[s.stage].dot }}
                          title={`${s.stage}: ${eur(s.sum)}`}
                        />
                      ))}
                    </div>
                    <div className={`mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] ${t.muted2}`}>
                      {stageBreakdown.map((s) => (
                        <span key={s.stage} className="inline-flex items-center gap-1.5">
                          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: STAGE_STYLE[s.stage].dot }} />
                          {s.stage} {s.pct}%
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className={`${t.card} flex flex-col justify-between p-5 md:col-span-3`}>
                    <div className="flex items-center justify-between">
                      <span className={`text-[12.5px] font-semibold ${t.muted}`}>Para hoy</span>
                      <Clock className={`h-4 w-4 ${t.accentText}`} />
                    </div>
                    <div className={`mt-2 text-[30px] font-semibold tabular-nums ${t.mono}`}>{dueCount}</div>
                    <div>
                      <div className={`h-1.5 w-full overflow-hidden rounded-full ${t.progressTrack}`}>
                        <div className={`h-full w-[60%] rounded-full ${t.progressFill}`} />
                      </div>
                      <p className={`mt-2 text-[12px] ${t.muted2}`}>
                        {dueCount === 0 ? "Todo al día. Buen trabajo." : "2 llamadas prioritarias antes de 18:00"}
                      </p>
                    </div>
                  </div>

                  <div className={`${t.card} flex flex-col justify-between p-5 md:col-span-2`}>
                    <div className="flex items-center justify-between">
                      <span className={`text-[12.5px] font-semibold ${t.muted}`}>Tareas</span>
                      <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                    </div>
                    <div className={`mt-2 text-[30px] font-semibold tabular-nums ${t.mono}`}>
                      {tasks.filter((x) => x.done).length}/{tasks.length}
                    </div>
                    <p className={`text-[12px] ${t.muted2}`}>3 proyectos activos</p>
                  </div>

                  <div className={`${t.card} flex flex-col justify-between p-5 md:col-span-2`}>
                    <div className="flex items-center justify-between">
                      <span className={`text-[12.5px] font-semibold ${t.muted}`}>Cierre</span>
                      <Command className={`h-4 w-4 ${t.muted2}`} />
                    </div>
                    <div className={`mt-2 text-[30px] font-semibold tabular-nums ${t.mono}`}>34%</div>
                    <p className={`text-[12px] ${t.muted2}`}>Últimos 30 días</p>
                  </div>
                </div>

                {/* Seguimientos + Tareas */}
                <div className="grid gap-6 lg:grid-cols-12">
                  <section className={`${t.card} overflow-hidden lg:col-span-7`}>
                    <div className={`flex items-center justify-between border-b px-5 py-4 ${t.divider}`}>
                      <div>
                        <h2 className="text-[15.5px] font-semibold">Agenda de seguimiento</h2>
                        <p className={`text-[12.5px] ${t.muted2}`}>Haz clic en cualquier fila para abrir el panel rápido</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setScreen("oportunidades")}
                        className={`inline-flex items-center gap-1 text-[13px] font-semibold ${t.accentText}`}
                      >
                        Ver pipeline <ArrowUpRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className={`divide-y ${t.divider}`}>
                      {leads.slice(0, 4).map((l) => (
                        <div
                          key={l.id}
                          onClick={() => setSelectedLeadId(l.id)}
                          className={`flex cursor-pointer flex-wrap items-center justify-between gap-3 px-5 py-3.5 transition ${t.cardHover}`}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: STAGE_STYLE[l.stage].dot }} />
                              <span className="truncate text-[14.5px] font-semibold">{l.company}</span>
                              <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${dark ? STAGE_STYLE[l.stage].badgeDark : STAGE_STYLE[l.stage].badgeLight}`}>
                                {l.stage}
                              </span>
                            </div>
                            <p className={`mt-0.5 truncate text-[13px] ${t.muted}`}>{l.nextAction}</p>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className={`text-[13.5px] font-semibold tabular-nums ${t.mono}`}>{eur(l.value)}</span>
                            <span className={`text-[12px] tabular-nums ${l.due ? "font-semibold text-amber-500" : t.muted2}`}>
                              {l.followUp}
                            </span>
                            {l.due && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  snoozeLead(l.id);
                                }}
                                className={`rounded-lg px-2.5 py-1 text-[12px] font-medium transition ${t.ghostBtn}`}
                              >
                                Mañana
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedLeadId(l.id);
                              }}
                              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[12px] font-semibold transition ${t.accentBtn}`}
                            >
                              <Phone className="h-3 w-3" />
                              Llamar
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>

                  <section className={`${t.card} overflow-hidden lg:col-span-5`}>
                    <div className={`flex items-center justify-between border-b px-5 py-4 ${t.divider}`}>
                      <div>
                        <h2 className="text-[15.5px] font-semibold">Tareas del día</h2>
                        <p className={`text-[12.5px] ${t.muted2}`}>Marca para completar en directo</p>
                      </div>
                      <Calendar className={`h-4 w-4 ${t.muted2}`} />
                    </div>
                    <div className={`divide-y ${t.divider}`}>
                      {tasks.map((task) => (
                        <button
                          key={task.id}
                          type="button"
                          onClick={() => toggleTask(task.id)}
                          className={`flex w-full items-start gap-3 px-5 py-3.5 text-left transition ${t.cardHover}`}
                        >
                          <span
                            className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${
                              task.done
                                ? "border-emerald-500 bg-emerald-500 text-white"
                                : dark
                                  ? "border-white/20"
                                  : "border-black/20"
                            }`}
                          >
                            {task.done && <Check className="h-3.5 w-3.5" />}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className={`text-[14px] font-medium ${task.done ? `line-through ${t.muted2}` : ""}`}>
                              {task.title}
                            </div>
                            <div className={`mt-1 flex items-center gap-2 text-[12px] ${t.muted2}`}>
                              <span className={`rounded px-1.5 py-0.5 text-[11px] font-medium ${t.subtle} ${t.muted}`}>{task.tag}</span>
                              <span>·</span>
                              <span>{task.due}</span>
                              <span>·</span>
                              <span>{task.owner}</span>
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  </section>
                </div>
              </div>
            )}

            {screen === "oportunidades" && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <div className={`flex h-9 items-center gap-2 rounded-lg px-3 ${t.input}`}>
                      <Search className={`h-3.5 w-3.5 ${t.muted2}`} />
                      <input
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Filtrar empresa o contacto..."
                        className="w-52 bg-transparent text-[13.5px] outline-none"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => setOnlyDue((v) => !v)}
                      className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-[13px] font-semibold transition ${
                        onlyDue ? t.accentBtn : t.ghostBtn
                      }`}
                    >
                      <Filter className="h-3.5 w-3.5" />
                      Vencidos hoy ({dueCount})
                    </button>
                  </div>
                  <div className={`text-[13px] tabular-nums ${t.muted}`}>
                    {filteredLeads.length} oportunidades · <strong className={t.mono}>{eur(filteredLeads.reduce((s, l) => s + l.value, 0))}</strong>
                  </div>
                </div>

                {boardMode ? (
                  <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                    {STAGES.map((stage) => {
                      const items = filteredLeads.filter((l) => l.stage === stage);
                      const sum = items.reduce((s, l) => s + l.value, 0);
                      return (
                        <div key={stage} className={`flex flex-col gap-3 p-3 ${option === "bento" ? "rounded-[22px]" : "rounded-2xl"} ${t.subtle}`}>
                          <div className="flex items-center justify-between px-1">
                            <div className="flex items-center gap-2">
                              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: STAGE_STYLE[stage].dot }} />
                              <span className="text-[13.5px] font-semibold">{stage}</span>
                              <span className={`text-[12px] tabular-nums ${t.muted2}`}>{items.length}</span>
                            </div>
                            <span className={`text-[12.5px] font-semibold tabular-nums ${t.muted} ${t.mono}`}>{eur(sum)}</span>
                          </div>

                          <div className="space-y-2.5">
                            {items.map((l) => (
                              <button
                                key={l.id}
                                type="button"
                                onClick={() => setSelectedLeadId(l.id)}
                                className={`w-full p-4 text-left transition ${t.card} ${t.cardHover}`}
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold" style={{ color: l.divisionColor }}>
                                    <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: l.divisionColor }} />
                                    {l.division}
                                  </span>
                                  <span className={`text-[13.5px] font-semibold tabular-nums ${t.mono}`}>{eur(l.value)}</span>
                                </div>
                                <div className="mt-2 text-[14.5px] font-semibold leading-snug">{l.company}</div>
                                <div className={`mt-1 line-clamp-2 text-[12.5px] ${t.muted}`}>{l.title}</div>
                                <div className={`mt-3 flex items-center justify-between border-t pt-2.5 text-[12px] ${t.divider}`}>
                                  <span className={l.due ? "font-semibold text-amber-500" : t.muted2}>{l.followUp}</span>
                                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${t.subtle} ${t.muted}`}>
                                    {l.owner} · {l.probability}%
                                  </span>
                                </div>
                              </button>
                            ))}
                            {items.length === 0 && (
                              <div className={`rounded-xl border border-dashed py-8 text-center text-[12.5px] ${t.divider} ${t.muted2}`}>
                                Sin oportunidades
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className={`${t.card} overflow-hidden`}>
                    <div className={`grid grid-cols-12 border-b px-5 py-3 text-[12px] font-semibold uppercase tracking-wider ${t.divider} ${t.muted2}`}>
                      <span className="col-span-4">Empresa / Oportunidad</span>
                      <span className="col-span-2">Etapa</span>
                      <span className="col-span-2">División</span>
                      <span className="col-span-2 text-right">Importe</span>
                      <span className="col-span-2 text-right">Seguimiento</span>
                    </div>
                    <div className={`divide-y ${t.divider}`}>
                      {filteredLeads.map((l) => (
                        <button
                          key={l.id}
                          type="button"
                          onClick={() => setSelectedLeadId(l.id)}
                          className={`grid w-full grid-cols-12 items-center px-5 py-3.5 text-left transition ${t.cardHover}`}
                        >
                          <div className="col-span-4 pr-3">
                            <div className="truncate text-[14px] font-semibold">{l.company}</div>
                            <div className={`truncate text-[12.5px] ${t.muted}`}>{l.title}</div>
                          </div>
                          <div className="col-span-2">
                            <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${dark ? STAGE_STYLE[l.stage].badgeDark : STAGE_STYLE[l.stage].badgeLight}`}>
                              <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: STAGE_STYLE[l.stage].dot }} />
                              {l.stage}
                            </span>
                          </div>
                          <div className={`col-span-2 text-[13px] ${t.muted}`}>{l.division}</div>
                          <div className={`col-span-2 text-right text-[14px] font-semibold tabular-nums ${t.mono}`}>{eur(l.value)}</div>
                          <div className={`col-span-2 text-right text-[12.5px] tabular-nums ${l.due ? "font-semibold text-amber-500" : t.muted2}`}>
                            {l.followUp}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {screen === "proyecto" && (
              <div className="grid gap-6 xl:grid-cols-12">
                <section className={`${t.card} overflow-hidden xl:col-span-7`}>
                  <div className={`flex items-center justify-between border-b px-5 py-4 ${t.divider}`}>
                    <div>
                      <h2 className="text-[15.5px] font-semibold">Tareas del proyecto</h2>
                      <p className={`text-[12.5px] ${t.muted2}`}>Implantación CRM · Fase 2 (65% completado)</p>
                    </div>
                    <span className={`rounded-full px-2.5 py-1 text-[12px] font-semibold tabular-nums ${t.subtle} ${t.accentText}`}>
                      {tasks.filter((x) => x.done).length} de {tasks.length}
                    </span>
                  </div>
                  <div className={`divide-y ${t.divider}`}>
                    {tasks.map((task) => (
                      <button
                        key={task.id}
                        type="button"
                        onClick={() => toggleTask(task.id)}
                        className={`flex w-full items-center justify-between gap-3 px-5 py-4 text-left transition ${t.cardHover}`}
                      >
                        <div className="flex items-center gap-3">
                          <span
                            className={`flex h-5 w-5 items-center justify-center rounded-md border transition ${
                              task.done
                                ? "border-emerald-500 bg-emerald-500 text-white"
                                : dark
                                  ? "border-white/20"
                                  : "border-black/20"
                            }`}
                          >
                            {task.done && <Check className="h-3.5 w-3.5" />}
                          </span>
                          <div>
                            <div className={`text-[14.5px] font-medium ${task.done ? `line-through ${t.muted2}` : ""}`}>
                              {task.title}
                            </div>
                            <div className={`mt-0.5 text-[12px] ${t.muted2}`}>{task.tag} · Responsable {task.owner}</div>
                          </div>
                        </div>
                        <span className={`rounded-lg px-2.5 py-1 text-[12px] font-medium ${t.subtle} ${t.muted}`}>{task.due}</span>
                      </button>
                    ))}
                  </div>
                </section>

                <section className={`${t.card} flex flex-col overflow-hidden xl:col-span-5`}>
                  <div className={`flex items-center justify-between border-b px-5 py-4 ${t.divider}`}>
                    <div className="flex items-center gap-2">
                      <MessageSquare className={`h-4 w-4 ${t.accentText}`} />
                      <h2 className="text-[15.5px] font-semibold">Chat del equipo</h2>
                    </div>
                    <span className={`text-[12px] ${t.muted2}`}>Split View activo</span>
                  </div>
                  <div className="flex-1 space-y-4 p-5">
                    {messages.map((m) => (
                      <div key={m.id} className="flex items-start gap-3">
                        <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11.5px] font-bold ${t.subtle}`}>
                          {m.initials}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-baseline gap-2">
                            <span className="text-[13.5px] font-semibold">{m.author}</span>
                            <span className={`text-[11.5px] ${t.muted2}`}>{m.time}</span>
                          </div>
                          <p className={`mt-1 text-[13.5px] leading-relaxed ${t.muted}`}>{m.text}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                  <form onSubmit={sendMessage} className={`flex items-center gap-2 border-t p-3 ${t.divider}`}>
                    <input
                      value={draftMsg}
                      onChange={(e) => setDraftMsg(e.target.value)}
                      placeholder="Escribe una actualización al equipo..."
                      className={`h-10 flex-1 rounded-lg px-3 text-[13.5px] outline-none ${t.input}`}
                    />
                    <button type="submit" className={`inline-flex h-10 items-center gap-1.5 rounded-lg px-3.5 text-[13px] font-semibold transition ${t.accentBtn}`}>
                      <Send className="h-3.5 w-3.5" />
                      Enviar
                    </button>
                  </form>
                </section>
              </div>
            )}
          </div>
        </main>
      </div>

      {/* ── Panel deslizante Quick Peek al clicar una oportunidad ──────────── */}
      {selectedLead && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-[2px]" onClick={() => setSelectedLeadId(null)}>
          <div
            onClick={(e) => e.stopPropagation()}
            className={`flex h-full w-full max-w-md flex-col justify-between p-6 shadow-2xl ${t.shell} border-l ${t.divider}`}
          >
            <div className="space-y-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-[12px] font-semibold" style={{ color: selectedLead.divisionColor }}>
                    {selectedLead.division}
                  </span>
                  <h3 className="mt-0.5 text-[20px] font-semibold">{selectedLead.company}</h3>
                  <p className={`text-[13.5px] ${t.muted}`}>{selectedLead.contact} · {selectedLead.title}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedLeadId(null)}
                  className={`flex h-8 w-8 items-center justify-center rounded-lg ${t.ghostBtn}`}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className={`grid grid-cols-2 gap-3 p-4 ${t.card}`}>
                <div>
                  <div className={`text-[11.5px] uppercase tracking-wider ${t.muted2}`}>Importe</div>
                  <div className={`mt-1 text-[20px] font-semibold tabular-nums ${t.mono}`}>{eur(selectedLead.value)}</div>
                </div>
                <div>
                  <div className={`text-[11.5px] uppercase tracking-wider ${t.muted2}`}>Seguimiento</div>
                  <div className={`mt-1 text-[15px] font-semibold ${selectedLead.due ? "text-amber-500" : ""}`}>
                    {selectedLead.followUp}
                  </div>
                </div>
              </div>

              <div>
                <div className={`mb-2 text-[12px] font-semibold uppercase tracking-wider ${t.muted2}`}>Cambiar etapa</div>
                <div className="grid grid-cols-2 gap-2">
                  {STAGES.map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => changeStage(selectedLead.id, st)}
                      className={`flex items-center gap-2 rounded-lg px-3 py-2 text-[13px] font-semibold transition ${
                        selectedLead.stage === st ? t.accentBtn : t.ghostBtn
                      }`}
                    >
                      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: STAGE_STYLE[st].dot }} />
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              <div className={`p-4 ${t.card}`}>
                <div className={`text-[12px] font-semibold uppercase tracking-wider ${t.muted2}`}>Próximo paso</div>
                <p className="mt-1.5 text-[14px] font-medium">{selectedLead.nextAction}</p>
                <p className={`mt-2 text-[13px] leading-relaxed ${t.muted}`}>{selectedLead.notes}</p>
              </div>
            </div>

            <div className={`flex items-center gap-2 border-t pt-4 ${t.divider}`}>
              <button
                type="button"
                onClick={() => snoozeLead(selectedLead.id)}
                className={`h-10 flex-1 rounded-lg text-[13.5px] font-semibold transition ${t.ghostBtn}`}
              >
                Posponer a mañana
              </button>
              <button
                type="button"
                onClick={() => setSelectedLeadId(null)}
                className={`h-10 flex-1 rounded-lg text-[13.5px] font-semibold transition ${t.accentBtn}`}
              >
                Listo
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
