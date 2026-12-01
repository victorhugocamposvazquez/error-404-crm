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
  Lead,
  LeadStage,
  Project,
  Task,
  TaskStatus,
  TeamMember,
} from "@/types/crm";
import {
  INITIAL_CLIENTS,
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

const STORAGE_KEY = "error404_crm_state_v1";

interface PersistedState {
  leads: Lead[];
  clients: Client[];
  projects: Project[];
  tasks: Task[];
  messages: ChatMessage[];
  templates: CrmTemplate[];
}

interface CrmContextValue {
  activeView: ActiveView;
  setActiveView: (view: ActiveView) => void;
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
  /** false mientras se cargan los datos del servidor. */
  dataReady: boolean;
  signOut: (() => void) | null;
  /** Sesión de Supabase, para lo que no pasa por el guardado automático (p. ej. equipo). */
  remoteSession: RemoteSession | null;
  /** Vuelve a cargar todo del servidor (no hace nada en modo local). */
  reloadData: () => Promise<void>;

  leads: Lead[];
  clients: Client[];
  projects: Project[];
  tasks: Task[];
  messages: ChatMessage[];
  templates: CrmTemplate[];

  addLead: (lead: Omit<Lead, "id" | "createdAt">) => void;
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
    customName?: string
  ) => Project | null;

  addTask: (task: Omit<Task, "id">) => void;
  toggleTaskDone: (id: string) => void;
  updateTaskStatus: (id: string, status: TaskStatus) => void;
  deleteTask: (id: string) => void;

  sendMessage: (params: {
    entityType: ChatEntityType;
    entityId: string;
    channel: ChatChannel;
    content: string;
  }) => void;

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

export function CrmProvider({
  children,
  remote = null,
}: {
  children: React.ReactNode;
  /** Sesión de Supabase. Sin ella la app trabaja en local con datos de ejemplo. */
  remote?: RemoteSession | null;
}) {
  const [activeView, setActiveView] = useState<ActiveView>("inicio");
  const [focusMode, setFocusMode] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [selectedChatTarget, setSelectedChatTarget] = useState<{
    entityType: ChatEntityType;
    entityId: string;
    channel: ChatChannel;
  } | null>(
    remote ? null : { entityType: "project", entityId: "proj-1", channel: "interno" }
  );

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
  }, [hydrated, remote, leads, clients, projects, tasks, messages, templates]);

  // ── Modo Supabase ────────────────────────────────────────────────────────
  // El estado local sigue siendo la fuente para pintar; `sync` guarda en el
  // servidor las diferencias y `subscribeLive` trae los cambios del equipo.
  const sync = useMemo(
    () => (remote ? createSync(remote.client as unknown as SyncClient, remote.workspaceId) : null),
    [remote]
  );
  const latest = useRef<Collections>({ clients, leads, templates, projects, tasks, messages });
  const writeQueue = useRef<Promise<void>>(Promise.resolve());

  const applyLocal = useCallback(
    <K extends CollectionKey>(key: K, fn: (list: Collections[K]) => Collections[K]) => {
      const run = fn as unknown as <T>(list: T) => T;
      if (key === "clients") setClients(run);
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
    latest.current = data;
    setClients(data.clients);
    setLeads(data.leads);
    setTemplates(data.templates);
    setProjects(data.projects);
    setTasks(data.tasks);
    setMessages(data.messages);
    setTeam(members);
    setDataReady(true);
  }, [remote, sync]);

  useEffect(() => {
    if (!remote) return;
    reload().catch(() =>
      setToastMessage("No se pudieron cargar los datos. Recarga la página.")
    );
  }, [remote, reload]);

  useEffect(() => {
    latest.current = { clients, leads, templates, projects, tasks, messages };
  }, [clients, leads, templates, projects, tasks, messages]);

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
  }, [sync, dataReady, reload, clients, leads, templates, projects, tasks, messages]);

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
      c: "captacion",
      l: "clientes",
      p: "proyectos",
      m: "mensajes",
      t: "catalogo",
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
      if (typing || e.metaKey || e.ctrlKey || e.altKey) return;
      const key = e.key.toLowerCase();
      if (key === "g") {
        pendingG = Date.now();
        return;
      }
      if (pendingG && Date.now() - pendingG < 1200 && GO[key]) {
        e.preventDefault();
        setActiveView(GO[key]);
      }
      pendingG = 0;
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const getMember = useCallback(
    (id: string) => team.find((m) => m.id === id),
    [team]
  );

  const openProjectDetail = useCallback((projectId: string) => {
    setSelectedProjectId(projectId);
    setActiveView("proyectos");
  }, []);

  const openChat = useCallback(
    (
      entityType: ChatEntityType,
      entityId: string,
      channel: ChatChannel = "interno"
    ) => {
      setSelectedChatTarget({ entityType, entityId, channel });
      setActiveView("mensajes");
    },
    []
  );

  const addLead = useCallback(
    (lead: Omit<Lead, "id" | "createdAt">) => {
      const newLead: Lead = {
        ...lead,
        id: newId(),
        createdAt: new Date().toISOString(),
      };
      setLeads((prev) => [newLead, ...prev]);
      showToast(`Oportunidad "${newLead.companyName}" añadida a captación`);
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

  const updateProject = useCallback((id: string, patch: Partial<Project>) => {
    setProjects((prev) =>
      prev.map((p) => (p.id === id ? { ...p, ...patch } : p))
    );
  }, []);

  const convertLeadToClientAndProject = useCallback(
    (leadId: string) => {
      const lead = leads.find((l) => l.id === leadId);
      if (!lead) return;

      const newClientId = newId();
      const newProjectId = newId();
      const today = isoDay();

      const newClient: Client = {
        id: newClientId,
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
        prev.map((l) => (l.id === leadId ? { ...l, stage: "ganado" } : l))
      );
      setClients((prev) => [newClient, ...prev]);
      setProjects((prev) => [newProject, ...prev]);
      setTasks((prev) => [starterTask, ...prev]);
      showToast(
        `${lead.companyName} convertido en cliente y proyecto activo`
      );
    },
    [leads, currentUser, showToast]
  );

  const createProjectFromTemplate = useCallback(
    (templateId: string, clientId: string, customName?: string) => {
      const tpl = templates.find((t) => t.id === templateId);
      const client = clients.find((c) => c.id === clientId);
      if (!tpl || !client) return null;

      const today = isoDay();
      const newProjectId = newId();
      const newProject: Project = {
        id: newProjectId,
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

  const updateTaskStatus = useCallback((id: string, status: TaskStatus) => {
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, status } : t))
    );
  }, []);

  const sendMessage = useCallback(
    ({
      entityType,
      entityId,
      channel,
      content,
    }: {
      entityType: ChatEntityType;
      entityId: string;
      channel: ChatChannel;
      content: string;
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
      };

      setMessages((prev) => [...prev, newMsg]);
    },
    [currentUser]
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

  const value = useMemo<CrmContextValue>(
    () => ({
      activeView,
      setActiveView,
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
      workspaceName: remote?.workspaceName ?? null,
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
      deleteTask,
      sendMessage,
      toastMessage,
      showToast,
    }),
    [
      activeView,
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
