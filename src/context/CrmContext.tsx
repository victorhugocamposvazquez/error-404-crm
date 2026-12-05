"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ActiveView,
  ChatChannel,
  ChatEntityType,
  ChatMessage,
  Client,
  CrmTemplate,
  Division,
  DivisionTone,
  Lead,
  LeadStage,
  Project,
  Task,
  TaskStatus,
  TeamMember,
  TrainingDoc,
  TrainingKind,
} from "@/types/crm";
import {
  INITIAL_CLIENTS,
  INITIAL_DIVISIONS,
  INITIAL_TRAINING,
  INITIAL_LEADS,
  INITIAL_MESSAGES,
  INITIAL_PROJECTS,
  INITIAL_TASKS,
  INITIAL_TEMPLATES,
  TEAM_MEMBERS,
} from "@/lib/mock-data";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import type { RemoteSession } from "@/lib/supabase/session";
import { isoDay, newId } from "@/lib/id";
import { CollectionKey, Collections, Item } from "@/lib/data/rows";
import { SyncClient, createSync } from "@/lib/data/sync";
import { loadAll, subscribeLive } from "@/lib/data/remote";
import { plainText, refToken, threadKey, toggleReaction } from "@/lib/chat";
import { PROJECT_STATUS_META } from "@/lib/format";
import { clientForLead } from "@/lib/companies";

const STORAGE_KEY = "error404_crm_state_v3";
const READS_KEY = "error404_chat_reads";

interface PersistedState {
  divisions: Division[];
  trainingDocs: TrainingDoc[];
  leads: Lead[];
  clients: Client[];
  projects: Project[];
  tasks: Task[];
  messages: ChatMessage[];
  templates: CrmTemplate[];
}

interface CrmContextValue {
  activeView: ActiveView;
  /** Cambia de vista. Con divisionId, dentro del entorno de esa división. */
  setActiveView: (view: ActiveView, divisionId?: string | null) => void;
  /** División en la que se está trabajando, o null en las vistas generales */
  divisionId: string | null;
  /** id del registro abierto a página completa, o null si se ve la lista */
  detailId: string | null;
  /** Abre un registro. Sin división explícita, usa la del propio registro. */
  openDetail: (view: ActiveView, id: string, divisionId?: string | null) => void;
  closeDetail: () => void;
  /** diálogo de alta rápida */
  createState: CreateState | null;
  openCreate: (kind?: CreateKind, preset?: { clientId?: string }) => void;
  closeCreate: () => void;
  focusMode: boolean;
  setFocusMode: (value: boolean) => void;
  commandOpen: boolean;
  setCommandOpen: (open: boolean) => void;
  selectedProjectId: string | null;
  setSelectedProjectId: (id: string | null) => void;
  selectedChatTarget: {
    entityType: ChatEntityType;
    entityId: string;
    channel: ChatChannel;
  } | null;
  setSelectedChatTarget: (
    target: {
      entityType: ChatEntityType;
      entityId: string;
      channel: ChatChannel;
    } | null
  ) => void;
  openProjectDetail: (projectId: string) => void;
  openChat: (
    entityType: ChatEntityType,
    entityId: string,
    channel?: ChatChannel
  ) => void;

  team: TeamMember[];
  currentUser: TeamMember;
  getMember: (id: string) => TeamMember | undefined;
  supabaseReady: boolean;
  /** true cuando los datos vienen de Supabase (hay sesión); false en modo local. */
  isRemote: boolean;
  workspaceName: string | null;
  renameWorkspace: (name: string) => Promise<string | null>;
  updateMyProfile: (patch: {
    name?: string;
    roleLabel?: string;
    avatarBg?: string;
    initials?: string;
    email?: string;
  }) => Promise<void>;
  /** false mientras se cargan los datos del servidor. */
  dataReady: boolean;
  signOut: (() => void) | null;
  /** Sesión de Supabase, para lo que no pasa por el guardado automático (p. ej. equipo). */
  remoteSession: RemoteSession | null;
  /** Vuelve a cargar todo del servidor (no hace nada en modo local). */
  reloadData: () => Promise<void>;

  divisions: Division[];
  trainingDocs: TrainingDoc[];
  leads: Lead[];
  clients: Client[];
  projects: Project[];
  tasks: Task[];
  messages: ChatMessage[];
  templates: CrmTemplate[];

  addLead: (lead: Omit<Lead, "id" | "createdAt">) => Lead;
  updateLead: (id: string, patch: Partial<Lead>) => void;
  moveLeadStage: (id: string, stage: LeadStage) => void;
  completeLeadFollowUp: (id: string, days?: number) => void;
  deleteLead: (id: string) => void;
  convertLeadToClientAndProject: (leadId: string) => void;

  addClient: (client: Omit<Client, "id" | "createdAt">) => Client;
  updateClient: (id: string, patch: Partial<Client>) => void;
  deleteClient: (id: string) => void;

  addProject: (project: Omit<Project, "id">) => Project;
  updateProject: (id: string, patch: Partial<Project>) => void;
  deleteProject: (id: string) => void;
  createProjectFromTemplate: (
    templateId: string,
    clientId: string,
    customName?: string,
    clientOverride?: Client
  ) => Project | null;

  addTask: (task: Omit<Task, "id">) => Task;
  toggleTaskDone: (id: string) => void;
  updateTaskStatus: (id: string, status: TaskStatus) => void;
  deleteTask: (id: string) => void;
  updateTask: (id: string, patch: Partial<Task>) => void;

  addDivision: (name: string, tone?: DivisionTone) => Division;
  updateDivision: (id: string, patch: Partial<Division>) => void;
  addTrainingDoc: (divisionId: string, kind?: TrainingKind) => TrainingDoc;
  updateTrainingDoc: (id: string, patch: Partial<TrainingDoc>) => void;
  deleteTrainingDoc: (id: string) => void;

  sendMessage: (params: {
    entityType: ChatEntityType;
    entityId: string;
    channel: ChatChannel;
    content: string;
    replyToId?: string;
  }) => void;
  /** Aviso automático en el chat de equipo de un proyecto. */
  postChatNotice: (projectId: string, content: string) => void;
  /** Cambia el texto de un mensaje propio. */
  editMessage: (id: string, content: string) => void;
  /** Borra un mensaje propio: queda el hueco, no el texto. */
  deleteMessage: (id: string) => void;
  /** Pone o quita mi reacción. */
  reactToMessage: (id: string, emoji: string) => void;
  /** Fija o suelta un mensaje. */
  pinMessage: (id: string) => void;
  /** Crea una tarea en el proyecto del mensaje y la deja enlazada a él. */
  taskFromMessage: (id: string, task: { title: string; assigneeId: string; dueDate: string }) => void;
  /** Última vez que leí cada chat (clave de `threadKey`). Se guarda en este navegador. */
  chatReads: Record<string, string>;
  /** false hasta que se ha cargado lo leído de este navegador */
  chatReadsReady: boolean;
  markChatRead: (entityType: ChatEntityType, entityId: string) => void;

  toastMessage: string | null;
  showToast: (msg: string) => void;
}

const CrmContext = createContext<CrmContextValue | null>(null);

const PLACEHOLDER_MEMBER: TeamMember = {
  id: "",
  name: "…",
  role: "comercial",
  roleLabel: "",
  email: "",
  initials: "··",
  avatarBg: "#EFEAE2",
};

function upsertById<T extends { id: string }>(list: T[], item: T, append: boolean): T[] {
  const i = list.findIndex((x) => x.id === item.id);
  if (i === -1) return append ? [...list, item] : [item, ...list];
  const next = list.slice();
  next[i] = item;
  return next;
}

export type CreateKind = "lead" | "client" | "project";
export interface CreateState {
  kind: CreateKind;
  clientId?: string;
}

interface Route {
  view: ActiveView;
  id: string | null;
  division: string | null;
}

const VIEWS: ActiveView[] = ["inicio", "prospeccion", "captacion", "clientes", "proyectos", "mensajes", "catalogo", "formacion", "equipo"];
const HOME: Route = { view: "inicio", id: null, division: null };

/** #/vista[/id] para las vistas generales y #/d/división/vista[/id] dentro de una división. */
function parseHash(): Route {
  const parts = window.location.hash.split("/").slice(1).map(decodeURIComponent);
  const division = parts[0] === "d" ? parts[1] || null : null;
  const [view, id] = division ? parts.slice(2) : parts;
  return VIEWS.includes(view as ActiveView) ? { view: view as ActiveView, id: id || null, division } : HOME;
}

const DEFAULT_DIVISIONS: Pick<Division, "name" | "description" | "tone">[] = [
  { name: "Inmobiliaria", description: "CRM para agencias inmobiliarias.", tone: "info" },
  { name: "Reformas", description: "CRM para empresas de reformas.", tone: "warn" },
  { name: "A medida", description: "CRMs a medida y otros proyectos digitales.", tone: "violet" },
];

export function CrmProvider({
  children,
  remote = null,
}: {
  children: React.ReactNode;
  /** Sesión de Supabase. Sin ella la app trabaja en local con datos de ejemplo. */
  remote?: RemoteSession | null;
}) {
  // Ruta en el hash: cada vista y cada ficha tienen enlace, y «atrás» es el del navegador.
  const [route, setRoute] = useState<Route>(HOME);
  useEffect(() => {
    const sync = () => setRoute(parseHash());
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  const navigate = useCallback((view: ActiveView, id: string | null = null, division: string | null = null) => {
    const scope = division ? `/d/${encodeURIComponent(division)}` : "";
    const hash = `#${scope}/${view}${id ? `/${encodeURIComponent(id)}` : ""}`;
    if (window.location.hash === hash) setRoute({ view, id, division });
    else window.location.hash = hash;
  }, []);
  const activeView = route.view;
  const detailId = route.id;
  const divisionId = route.division;
  const setActiveView = useCallback(
    (view: ActiveView, division: string | null = null) => navigate(view, null, division),
    [navigate]
  );
  const closeDetail = useCallback(
    () => navigate(route.view, null, route.division),
    [navigate, route.view, route.division]
  );
  const [createState, setCreateState] = useState<CreateState | null>(null);
  const openCreate = useCallback(
    (kind?: CreateKind, preset?: { clientId?: string }) => {
      const byView: Partial<Record<ActiveView, CreateKind>> = { clientes: "client", proyectos: "project" };
      setCreateState({ kind: kind ?? byView[route.view] ?? "lead", ...preset });
    },
    [route.view]
  );
  const closeCreate = useCallback(() => setCreateState(null), []);
  const [focusMode, setFocusMode] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [workspaceNameState, setWorkspaceNameState] = useState<string | null>(
    remote?.workspaceName ?? "Error 404"
  );
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [selectedChatTarget, setSelectedChatTarget] = useState<{
    entityType: ChatEntityType;
    entityId: string;
    channel: ChatChannel;
  } | null>(
    remote ? null : { entityType: "project", entityId: "proj-1", channel: "interno" }
  );

  const [divisions, setDivisions] = useState<Division[]>(remote ? [] : INITIAL_DIVISIONS);
  const [trainingDocs, setTrainingDocs] = useState<TrainingDoc[]>(remote ? [] : INITIAL_TRAINING);
  const [leads, setLeads] = useState<Lead[]>(remote ? [] : INITIAL_LEADS);
  const [clients, setClients] = useState<Client[]>(remote ? [] : INITIAL_CLIENTS);
  const [projects, setProjects] = useState<Project[]>(remote ? [] : INITIAL_PROJECTS);
  const [tasks, setTasks] = useState<Task[]>(remote ? [] : INITIAL_TASKS);
  const [messages, setMessages] = useState<ChatMessage[]>(remote ? [] : INITIAL_MESSAGES);
  const [templates, setTemplates] = useState<CrmTemplate[]>(remote ? [] : INITIAL_TEMPLATES);
  const [team, setTeam] = useState<TeamMember[]>(remote ? [] : TEAM_MEMBERS);
  const [dataReady, setDataReady] = useState(!remote);
  const [hydrated, setHydrated] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const currentUser = useMemo<TeamMember>(() => {
    if (!remote) return TEAM_MEMBERS[0];
    return (
      team.find((m) => m.id === remote.memberId) ?? { ...PLACEHOLDER_MEMBER, id: remote.memberId }
    );
  }, [remote, team]);
  const supabaseReady = isSupabaseConfigured();

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const t = setTimeout(() => setToastMessage(null), 3200);
    return () => clearTimeout(t);
  }, [toastMessage]);

  // Hydrate from localStorage so user edits persist cleanly in local mode
  useEffect(() => {
    if (remote) return;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PersistedState>;
        if (parsed.divisions) setDivisions(parsed.divisions);
        if (parsed.trainingDocs) setTrainingDocs(parsed.trainingDocs);
        if (parsed.leads) setLeads(parsed.leads);
        if (parsed.clients) setClients(parsed.clients);
        if (parsed.projects) setProjects(parsed.projects);
        if (parsed.tasks) setTasks(parsed.tasks);
        if (parsed.messages) setMessages(parsed.messages);
      }
    } catch {
      // ignore storage errors
    } finally {
      setHydrated(true);
    }
  }, [remote]);

  useEffect(() => {
    if (!hydrated || remote) return;
    try {
      const payload: PersistedState = {
        divisions,
        trainingDocs,
        leads,
        clients,
        projects,
        tasks,
        messages,
        templates,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore storage errors
    }
  }, [hydrated, remote, divisions, trainingDocs, leads, clients, projects, tasks, messages, templates]);

  // ── Modo Supabase ────────────────────────────────────────────────────────
  // El estado local sigue siendo la fuente para pintar; `sync` guarda en el
  // servidor las diferencias y `subscribeLive` trae los cambios del equipo.
  const sync = useMemo(
    () => (remote ? createSync(remote.client as unknown as SyncClient, remote.workspaceId) : null),
    [remote]
  );
  const latest = useRef<Collections>({ divisions, trainingDocs, clients, leads, templates, projects, tasks, messages });
  const writeQueue = useRef<Promise<void>>(Promise.resolve());

  const applyLocal = useCallback(
    <K extends CollectionKey>(key: K, fn: (list: Collections[K]) => Collections[K]) => {
      const run = fn as unknown as <T>(list: T) => T;
      if (key === "divisions") setDivisions(run);
      else if (key === "trainingDocs") setTrainingDocs(run);
      else if (key === "clients") setClients(run);
      else if (key === "leads") setLeads(run);
      else if (key === "templates") setTemplates(run);
      else if (key === "projects") setProjects(run);
      else if (key === "tasks") setTasks(run);
      else setMessages(run);
    },
    []
  );

  const reload = useCallback(async () => {
    if (!remote || !sync) return;
    const { data, team: members } = await loadAll(remote.client, remote.workspaceId);
    sync.seed(data);
    // Un espacio recién creado arranca con las divisiones de la empresa. No están
    // en lo sincronizado, así que el siguiente guardado las da de alta.
    const isAdmin = members.find((m) => m.id === remote.memberId)?.role === "admin";
    if (data.divisions.length === 0 && isAdmin) {
      data.divisions = DEFAULT_DIVISIONS.map((d, position) => ({ ...d, id: newId(), position }));
    }
    latest.current = data;
    setDivisions(data.divisions);
    setTrainingDocs(data.trainingDocs);
    setClients(data.clients);
    setLeads(data.leads);
    setTemplates(data.templates);
    setProjects(data.projects);
    setTasks(data.tasks);
    setMessages(data.messages);
    setTeam(members);
    setDataReady(true);
  }, [remote, sync]);

  const loadedFor = useRef<RemoteSession | null>(null);
  useEffect(() => {
    if (!remote || loadedFor.current === remote) return;
    loadedFor.current = remote;
    reload().catch(() =>
      setToastMessage("No se pudieron cargar los datos. Recarga la página.")
    );
  }, [remote, reload]);

  useEffect(() => {
    latest.current = { divisions, trainingDocs, clients, leads, templates, projects, tasks, messages };
  }, [divisions, trainingDocs, clients, leads, templates, projects, tasks, messages]);

  useEffect(() => {
    if (!sync || !dataReady) return;
    writeQueue.current = writeQueue.current
      .then(() => sync.flush(latest.current))
      .catch(async () => {
        setToastMessage("No se pudo guardar el último cambio. Se ha recuperado lo guardado.");
        try {
          await reload();
        } catch {
          // sin conexión: se reintentará con el siguiente cambio
        }
      });
  }, [sync, dataReady, reload, divisions, trainingDocs, clients, leads, templates, projects, tasks, messages]);

  useEffect(() => {
    if (!remote || !sync || !dataReady) return;
    return subscribeLive(remote.client, remote.workspaceId, {
      onUpsert: (key, item) => {
        const local = (latest.current[key] as Item<typeof key>[]).find((x) => x.id === item.id);
        if (!sync.acceptRemote(key, item, local)) return;
        applyLocal(key, (list) =>
          upsertById(list as Item<typeof key>[], item, key === "messages") as typeof list
        );
      },
      onDelete: (key, id) => {
        if (!sync.acceptRemoteDelete(key, id)) return;
        applyLocal(key, (list) =>
          (list as Item<typeof key>[]).filter((x) => x.id !== id) as typeof list
        );
      },
    });
  }, [remote, sync, dataReady, applyLocal]);

  // Al volver a la pestaña tras un rato, refresca (cubre cortes de la conexión en vivo).
  useEffect(() => {
    if (!remote) return;
    let hiddenAt = 0;
    const onVisibility = () => {
      if (document.hidden) {
        hiddenAt = Date.now();
      } else if (hiddenAt && Date.now() - hiddenAt > 60_000) {
        writeQueue.current = writeQueue.current.then(reload).catch(() => undefined);
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [remote, reload]);

  // Global Cmd+K / Ctrl+K shortcut
  useEffect(() => {
    const GO: Record<string, ActiveView> = {
      i: "inicio",
      r: "prospeccion",
      c: "captacion",
      l: "clientes",
      p: "proyectos",
      m: "mensajes",
      t: "catalogo",
      f: "formacion",
      e: "equipo",
    };
    let pendingG = 0;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
        return;
      }
      // «G» y después una letra cambia de vista, salvo que se esté escribiendo.
      const el = e.target as HTMLElement | null;
      const typing =
        !!el && (el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName));
      if (typing || e.metaKey || e.ctrlKey || e.altKey || document.body.dataset.overlay) return;
      const key = e.key.toLowerCase();
      if (key === "c" && !pendingG) {
        e.preventDefault();
        openCreate();
        return;
      }
      if (key === "g") {
        pendingG = Date.now();
        return;
      }
      if (pendingG && Date.now() - pendingG < 1200 && GO[key]) {
        e.preventDefault();
        const view = GO[key];
        setActiveView(view, route.division);
      }
      pendingG = 0;
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [openCreate, setActiveView, route.division]);

  const getMember = useCallback(
    (id: string) => team.find((m) => m.id === id),
    [team]
  );

  // Abrir un registro lleva al entorno de su división.
  const openDetail = useCallback(
    (view: ActiveView, id: string, division?: string | null) => {
      const owner =
        view === "captacion" ? leads.find((x) => x.id === id)
        : view === "clientes" ? clients.find((x) => x.id === id)
        : view === "proyectos" ? projects.find((x) => x.id === id)
        : view === "formacion" ? trainingDocs.find((x) => x.id === id)
        : undefined;
      navigate(view, id, division !== undefined ? division : owner?.divisionId || null);
    },
    [navigate, leads, clients, projects, trainingDocs]
  );
  const openProjectDetail = useCallback(
    (projectId: string) => {
      setSelectedProjectId(projectId);
      openDetail("proyectos", projectId);
    },
    [openDetail]
  );

  const openChat = useCallback(
    (
      entityType: ChatEntityType,
      entityId: string,
      channel: ChatChannel = "interno"
    ) => {
      setSelectedChatTarget({ entityType, entityId, channel });
      // El chat de equipo de un proyecto tiene su enlace; la conversación de un cliente está en su ficha.
      if (entityType === "project") navigate("mensajes", entityId, route.division);
      else openDetail("clientes", entityId);
    },
    [navigate, openDetail, route.division]
  );

  const addLead = useCallback(
    (lead: Omit<Lead, "id" | "createdAt">) => {
      const newLead: Lead = {
        ...lead,
        id: newId(),
        createdAt: new Date().toISOString(),
      };
      setLeads((prev) => [newLead, ...prev]);
      showToast(`Oportunidad de ${newLead.companyName} añadida`);
      return newLead;
    },
    [showToast]
  );

  const updateLead = useCallback((id: string, patch: Partial<Lead>) => {
    setLeads((prev) => prev.map((l) => (l.id === id ? { ...l, ...patch } : l)));
  }, []);

  const moveLeadStage = useCallback(
    (id: string, stage: LeadStage) => {
      setLeads((prev) =>
        prev.map((l) => (l.id === id ? { ...l, stage } : l))
      );
      showToast("Etapa actualizada");
    },
    [showToast]
  );

  const addClient = useCallback(
    (client: Omit<Client, "id" | "createdAt">) => {
      const newClient: Client = {
        ...client,
        id: newId(),
        createdAt: new Date().toISOString(),
      };
      setClients((prev) => [newClient, ...prev]);
      showToast(`Cliente "${newClient.companyName}" creado`);
      return newClient;
    },
    [showToast]
  );

  const updateClient = useCallback((id: string, patch: Partial<Client>) => {
    setClients((prev) =>
      prev.map((c) => (c.id === id ? { ...c, ...patch } : c))
    );
  }, []);

  const addProject = useCallback(
    (project: Omit<Project, "id">) => {
      const newProject: Project = {
        ...project,
        id: newId(),
      };
      setProjects((prev) => [newProject, ...prev]);
      showToast(`Proyecto "${newProject.name}" creado`);
      return newProject;
    },
    [showToast]
  );

  /** Aviso automático en el chat de equipo de un proyecto. */
  const postSystem = useCallback(
    (projectId: string, content: string) => {
      if (!projectId) return;
      setMessages((prev) => [
        ...prev,
        {
          id: newId(),
          entityType: "project",
          entityId: projectId,
          channel: "interno",
          kind: "system",
          senderId: currentUser.id,
          senderName: currentUser.name,
          senderRole: currentUser.roleLabel,
          content,
          createdAt: new Date().toISOString(),
        },
      ]);
    },
    [currentUser]
  );

  const updateProject = useCallback(
    (id: string, patch: Partial<Project>) => {
      const before = projects.find((p) => p.id === id);
      setProjects((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));
      if (before && patch.status && patch.status !== before.status) {
        postSystem(id, `cambió el estado del proyecto a «${PROJECT_STATUS_META[patch.status].label}»`);
      }
    },
    [projects, postSystem]
  );

  const convertLeadToClientAndProject = useCallback(
    (leadId: string) => {
      const lead = leads.find((l) => l.id === leadId);
      if (!lead) return;

      // Si la empresa ya tiene ficha (enlazada o con el mismo nombre en su división), no se crea otra.
      const existing = clientForLead(lead, clients);
      const newClientId = existing?.id ?? newId();
      const newProjectId = newId();
      const today = isoDay();

      const newClient: Client = {
        id: newClientId,
        divisionId: lead.divisionId,
        companyName: lead.companyName,
        contactName: lead.contactName,
        email: lead.email,
        phone: lead.phone,
        sector: "Nuevo cliente",
        status: "onboarding",
        health: "excelente",
        ownerId: lead.ownerId,
        notes: lead.notes,
        createdAt: new Date().toISOString(),
      };

      const newProject: Project = {
        id: newProjectId,
        divisionId: lead.divisionId,
        clientId: newClientId,
        name: lead.title,
        serviceType: lead.serviceType,
        status: "planificacion",
        budget: lead.estimatedValue,
        startDate: today,
        targetDate: isoDay(45),
        ownerId: lead.ownerId || currentUser.id,
        summary: lead.notes || "Proyecto creado automáticamente desde captación.",
      };

      const starterTask: Task = {
        id: newId(),
        projectId: newProjectId,
        title: `Kick-off y bienvenida con ${lead.contactName}`,
        description: "Definir hitos, accesos y calendario de entregas.",
        status: "pendiente",
        priority: "alta",
        assigneeId: lead.ownerId || currentUser.id,
        dueDate: today,
      };

      setLeads((prev) =>
        prev.map((l) => (l.id === leadId ? { ...l, stage: "ganado", clientId: newClientId } : l))
      );
      if (!existing) setClients((prev) => [newClient, ...prev]);
      setProjects((prev) => [newProject, ...prev]);
      setTasks((prev) => [starterTask, ...prev]);
      showToast(
        existing
          ? `Proyecto nuevo para ${existing.companyName}, que ya era cliente`
          : `${lead.companyName} convertido en cliente y proyecto activo`
      );
    },
    [leads, clients, currentUser, showToast]
  );

  const createProjectFromTemplate = useCallback(
    (templateId: string, clientId: string, customName?: string, clientOverride?: Client) => {
      const tpl = templates.find((t) => t.id === templateId);
      const client = clientOverride ?? clients.find((c) => c.id === clientId);
      if (!tpl || !client) return null;

      const today = isoDay();
      const newProjectId = newId();
      const newProject: Project = {
        id: newProjectId,
        divisionId: client.divisionId,
        clientId,
        templateId,
        name: customName?.trim() || `${tpl.name} · ${client.companyName}`,
        serviceType: tpl.serviceType,
        status: "planificacion",
        budget: tpl.basePrice,
        startDate: today,
        targetDate: isoDay(tpl.setupDays),
        ownerId: currentUser.id,
        summary: tpl.description,
      };

      const generatedTasks: Task[] = tpl.defaultTasks.map((title, idx) => ({
        id: newId(),
        projectId: newProjectId,
        title,
        description: `Paso ${idx + 1} de la plantilla ${tpl.name}.`,
        status: "pendiente",
        priority: idx === 0 ? "alta" : "media",
        assigneeId: currentUser.id,
        dueDate: today,
      }));

      setProjects((prev) => [newProject, ...prev]);
      setTasks((prev) => [...generatedTasks, ...prev]);
      showToast(
        `Proyecto creado con ${generatedTasks.length} tareas desde plantilla`
      );
      return newProject;
    },
    [templates, clients, currentUser, showToast]
  );

  const addTask = useCallback(
    (task: Omit<Task, "id">) => {
      const newTask: Task = {
        ...task,
        id: newId(),
      };
      setTasks((prev) => [newTask, ...prev]);
      showToast("Tarea añadida");
      return newTask;
    },
    [showToast]
  );

  const toggleTaskDone = useCallback((id: string) => {
    setTasks((prev) =>
      prev.map((t) =>
        t.id === id
          ? { ...t, status: t.status === "hecho" ? "pendiente" : "hecho" }
          : t
      )
    );
  }, []);

  const updateTask = useCallback((id: string, patch: Partial<Task>) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  }, []);

  const addDivision = useCallback(
    (name: string, tone?: DivisionTone) => {
      // Cada división nueva toma un color que no tenga otra, para distinguirlas de un vistazo.
      const free = (["info", "warn", "violet", "ok", "danger"] as DivisionTone[]).find((t) => !divisions.some((d) => d.tone === t));
      const division: Division = { id: newId(), name: name.trim(), description: "", tone: tone ?? free ?? "muted", position: divisions.length };
      setDivisions((prev) => [...prev, division]);
      return division;
    },
    [divisions]
  );
  const updateDivision = useCallback((id: string, patch: Partial<Division>) => {
    setDivisions((prev) => prev.map((d) => (d.id === id ? { ...d, ...patch } : d)));
  }, []);
  const addTrainingDoc = useCallback((division: string, kind: TrainingKind = "guion") => {
    const doc: TrainingDoc = { id: newId(), divisionId: division, kind, title: "", body: "", updatedAt: new Date().toISOString() };
    setTrainingDocs((prev) => [doc, ...prev]);
    return doc;
  }, []);
  const updateTrainingDoc = useCallback((id: string, patch: Partial<TrainingDoc>) => {
    setTrainingDocs((prev) =>
      prev.map((d) => (d.id === id ? { ...d, ...patch, updatedAt: new Date().toISOString() } : d))
    );
  }, []);
  const deleteTrainingDoc = useCallback((id: string) => {
    setTrainingDocs((prev) => prev.filter((d) => d.id !== id));
  }, []);

  const updateTaskStatus = useCallback(
    (id: string, status: TaskStatus) => {
      const task = tasks.find((t) => t.id === id);
      setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, status } : t)));
      if (task && status === "hecho" && task.status !== "hecho") {
        postSystem(task.projectId, `completó la tarea ${refToken("task", task.id, task.title)}`);
      }
    },
    [tasks, postSystem]
  );

  const sendMessage = useCallback(
    ({
      entityType,
      entityId,
      channel,
      content,
      replyToId,
    }: {
      entityType: ChatEntityType;
      entityId: string;
      channel: ChatChannel;
      content: string;
      replyToId?: string;
    }) => {
      const trimmed = content.trim();
      if (!trimmed) return;

      const newMsg: ChatMessage = {
        id: newId(),
        entityType,
        entityId,
        channel,
        senderId: currentUser.id,
        senderName: currentUser.name,
        senderRole: currentUser.roleLabel,
        content: trimmed,
        createdAt: new Date().toISOString(),
        ...(replyToId ? { replyToId } : {}),
      };

      setMessages((prev) => [...prev, newMsg]);
    },
    [currentUser]
  );

  const patchMessage = useCallback((id: string, change: (m: ChatMessage) => ChatMessage) => {
    setMessages((prev) => prev.map((m) => (m.id === id ? change(m) : m)));
  }, []);
  const editMessage = useCallback(
    (id: string, content: string) => {
      const trimmed = content.trim();
      if (!trimmed) return;
      patchMessage(id, (m) =>
        m.senderId !== currentUser.id || m.content === trimmed
          ? m
          : { ...m, content: trimmed, editedAt: new Date().toISOString() }
      );
    },
    [patchMessage, currentUser.id]
  );
  const deleteMessage = useCallback(
    (id: string) =>
      patchMessage(id, (m) =>
        m.senderId === currentUser.id ? { ...m, content: "", deleted: true, pinned: false, reactions: {} } : m
      ),
    [patchMessage, currentUser.id]
  );
  const reactToMessage = useCallback(
    (id: string, emoji: string) =>
      patchMessage(id, (m) => ({ ...m, reactions: toggleReaction(m.reactions, emoji, currentUser.id) })),
    [patchMessage, currentUser.id]
  );
  const pinMessage = useCallback(
    (id: string) => patchMessage(id, (m) => ({ ...m, pinned: !m.pinned })),
    [patchMessage]
  );
  const taskFromMessage = useCallback(
    (id: string, task: { title: string; assigneeId: string; dueDate: string }) => {
      const message = messages.find((m) => m.id === id);
      if (!message || message.entityType !== "project" || !task.title.trim()) return;
      const created = addTask({
        projectId: message.entityId,
        title: task.title.trim(),
        description: plainText(message.content),
        status: "pendiente",
        priority: "media",
        assigneeId: task.assigneeId,
        dueDate: task.dueDate,
      });
      patchMessage(id, (m) => ({ ...m, taskId: created.id }));
      postSystem(message.entityId, `creó la tarea ${refToken("task", created.id, created.title)} a partir de un mensaje`);
    },
    [messages, addTask, patchMessage, postSystem]
  );

  // Lo leído de cada chat se recuerda en este navegador, por persona.
  const [chatReads, setChatReads] = useState<Record<string, string>>({});
  const [chatReadsReady, setChatReadsReady] = useState(false);
  const readsKey = `${READS_KEY}_${currentUser.id}`;
  useEffect(() => {
    try {
      setChatReads(JSON.parse(window.localStorage.getItem(readsKey) || "{}"));
    } catch {
      setChatReads({});
    }
    setChatReadsReady(true);
  }, [readsKey]);
  const markChatRead = useCallback(
    (entityType: ChatEntityType, entityId: string) => {
      setChatReads((prev) => {
        const next = { ...prev, [threadKey(entityType, entityId)]: new Date().toISOString() };
        try {
          window.localStorage.setItem(readsKey, JSON.stringify(next));
        } catch {
          // sin almacenamiento: dura lo que la sesión
        }
        return next;
      });
    },
    [readsKey]
  );

  const completeLeadFollowUp = useCallback(
    (id: string, days = 3) => {
      setLeads((prev) =>
        prev.map((l) =>
          l.id === id
            ? {
                ...l,
                nextFollowUp: isoDay(days),
                nextAction: "Seguimiento posterior programado",
              }
            : l
        )
      );
      showToast(`Seguimiento marcado · próximo en ${days} días`);
    },
    [showToast]
  );

  const deleteLead = useCallback(
    (id: string) => {
      setLeads((prev) => prev.filter((l) => l.id !== id));
      showToast("Oportunidad eliminada");
    },
    [showToast]
  );

  const deleteClient = useCallback(
    (id: string) => {
      const linkedProjIds = new Set(
        projects.filter((p) => p.clientId === id).map((p) => p.id)
      );
      setClients((prev) => prev.filter((c) => c.id !== id));
      // Sus oportunidades se quedan, ya sin enlace (la base hace lo mismo al borrar la empresa).
      setLeads((prev) => prev.map((l) => (l.clientId === id ? { ...l, clientId: undefined } : l)));
      if (linkedProjIds.size > 0) {
        setProjects((prev) => prev.filter((p) => !linkedProjIds.has(p.id)));
        setTasks((prev) =>
          prev.filter((t) => !linkedProjIds.has(t.projectId))
        );
      }
      showToast("Cliente eliminado");
    },
    [projects, showToast]
  );

  const deleteProject = useCallback(
    (id: string) => {
      setProjects((prev) => prev.filter((p) => p.id !== id));
      setTasks((prev) => prev.filter((t) => t.projectId !== id));
      if (selectedProjectId === id) setSelectedProjectId(null);
      showToast("Proyecto eliminado");
    },
    [selectedProjectId, showToast]
  );

  const deleteTask = useCallback(
    (id: string) => {
      setTasks((prev) => prev.filter((t) => t.id !== id));
      showToast("Tarea eliminada");
    },
    [showToast]
  );

  const renameWorkspace = useCallback(
    async (name: string): Promise<string | null> => {
      const cleaned = name.trim();
      if (!cleaned) return "El nombre no puede estar vacío.";
      if (remote) {
        const { error } = await remote.client
          .from("workspaces")
          .update({ name: cleaned })
          .eq("id", remote.workspaceId);
        if (error) {
          return error.message || "No se pudo actualizar el nombre del espacio.";
        }
      }
      setWorkspaceNameState(cleaned);
      showToast("Nombre de empresa actualizado");
      return null;
    },
    [remote, showToast]
  );

  const updateMyProfile = useCallback(
    async (patch: {
      name?: string;
      roleLabel?: string;
      avatarBg?: string;
      initials?: string;
      email?: string;
    }) => {
      if (remote) {
        const memberPatch: Record<string, string> = {};
        if (patch.name !== undefined) memberPatch.full_name = patch.name;
        if (patch.roleLabel !== undefined) memberPatch.role_label = patch.roleLabel;
        if (patch.avatarBg !== undefined) memberPatch.avatar_bg = patch.avatarBg;
        if (patch.initials !== undefined) memberPatch.avatar_initials = patch.initials;
        if (Object.keys(memberPatch).length > 0) {
          await remote.client
            .from("workspace_members")
            .update(memberPatch)
            .eq("id", remote.memberId);
        }
        if (patch.name) {
          await remote.client.auth.updateUser({
            data: { full_name: patch.name },
          });
        }
      }
      setTeam((prev) =>
        prev.map((m) =>
          m.id === currentUser.id
            ? {
                ...m,
                name: patch.name ?? m.name,
                roleLabel: patch.roleLabel ?? m.roleLabel,
                avatarBg: patch.avatarBg ?? m.avatarBg,
                initials: patch.initials ?? m.initials,
                email: patch.email ?? m.email,
              }
            : m
        )
      );
      showToast("Perfil actualizado");
    },
    [remote, currentUser.id, showToast]
  );

  const value = useMemo<CrmContextValue>(
    () => ({
      activeView,
      setActiveView,
      divisionId,
      detailId,
      openDetail,
      closeDetail,
      createState,
      openCreate,
      closeCreate,
      divisions,
      trainingDocs,
      updateTask,
      addDivision,
      updateDivision,
      addTrainingDoc,
      updateTrainingDoc,
      deleteTrainingDoc,
      focusMode,
      setFocusMode,
      commandOpen,
      setCommandOpen,
      selectedProjectId,
      setSelectedProjectId,
      selectedChatTarget,
      setSelectedChatTarget,
      openProjectDetail,
      openChat,
      team,
      currentUser,
      getMember,
      supabaseReady,
      isRemote: Boolean(remote),
      workspaceName: workspaceNameState,
      renameWorkspace,
      updateMyProfile,
      dataReady,
      signOut: remote?.signOut ?? null,
      remoteSession: remote,
      reloadData: reload,
      leads,
      clients,
      projects,
      tasks,
      messages,
      templates,
      addLead,
      updateLead,
      moveLeadStage,
      completeLeadFollowUp,
      deleteLead,
      convertLeadToClientAndProject,
      addClient,
      updateClient,
      deleteClient,
      addProject,
      updateProject,
      deleteProject,
      createProjectFromTemplate,
      addTask,
      toggleTaskDone,
      updateTaskStatus,
      postChatNotice: postSystem,
      editMessage,
      deleteMessage,
      reactToMessage,
      pinMessage,
      taskFromMessage,
      chatReads,
      chatReadsReady,
      markChatRead,
      deleteTask,
      sendMessage,
      toastMessage,
      showToast,
    }),
    [
      activeView,
      setActiveView,
      divisionId,
      detailId,
      openDetail,
      closeDetail,
      createState,
      openCreate,
      closeCreate,
      divisions,
      trainingDocs,
      updateTask,
      addDivision,
      updateDivision,
      addTrainingDoc,
      updateTrainingDoc,
      deleteTrainingDoc,
      focusMode,
      commandOpen,
      selectedProjectId,
      selectedChatTarget,
      openProjectDetail,
      openChat,
      team,
      currentUser,
      getMember,
      supabaseReady,
      remote,
      workspaceNameState,
      renameWorkspace,
      updateMyProfile,
      reload,
      dataReady,
      leads,
      clients,
      projects,
      tasks,
      messages,
      templates,
      addLead,
      updateLead,
      moveLeadStage,
      completeLeadFollowUp,
      deleteLead,
      convertLeadToClientAndProject,
      addClient,
      updateClient,
      deleteClient,
      addProject,
      updateProject,
      deleteProject,
      createProjectFromTemplate,
      addTask,
      toggleTaskDone,
      updateTaskStatus,
      postSystem,
      editMessage,
      deleteMessage,
      reactToMessage,
      pinMessage,
      taskFromMessage,
      chatReads,
      chatReadsReady,
      markChatRead,
      deleteTask,
      sendMessage,
      toastMessage,
      showToast,
    ]
  );

  return <CrmContext.Provider value={value}>{children}</CrmContext.Provider>;
}

export function useCrm() {
  const ctx = useContext(CrmContext);
  if (!ctx) throw new Error("useCrm debe usarse dentro de CrmProvider");
  return ctx;
}
