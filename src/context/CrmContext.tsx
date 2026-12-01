"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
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

  leads: Lead[];
  clients: Client[];
  projects: Project[];
  tasks: Task[];
  messages: ChatMessage[];
  templates: CrmTemplate[];

  addLead: (lead: Omit<Lead, "id" | "createdAt">) => void;
  updateLead: (id: string, patch: Partial<Lead>) => void;
  moveLeadStage: (id: string, stage: LeadStage) => void;
  convertLeadToClientAndProject: (leadId: string) => void;

  addClient: (client: Omit<Client, "id" | "createdAt">) => Client;
  updateClient: (id: string, patch: Partial<Client>) => void;

  addProject: (project: Omit<Project, "id">) => Project;
  updateProject: (id: string, patch: Partial<Project>) => void;
  createProjectFromTemplate: (
    templateId: string,
    clientId: string,
    customName?: string
  ) => Project | null;

  addTask: (task: Omit<Task, "id">) => void;
  toggleTaskDone: (id: string) => void;
  updateTaskStatus: (id: string, status: TaskStatus) => void;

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

export function CrmProvider({ children }: { children: React.ReactNode }) {
  const [activeView, setActiveView] = useState<ActiveView>("inicio");
  const [focusMode, setFocusMode] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [selectedChatTarget, setSelectedChatTarget] = useState<{
    entityType: ChatEntityType;
    entityId: string;
    channel: ChatChannel;
  } | null>({
    entityType: "project",
    entityId: "proj-1",
    channel: "interno",
  });

  const [leads, setLeads] = useState<Lead[]>(INITIAL_LEADS);
  const [clients, setClients] = useState<Client[]>(INITIAL_CLIENTS);
  const [projects, setProjects] = useState<Project[]>(INITIAL_PROJECTS);
  const [tasks, setTasks] = useState<Task[]>(INITIAL_TASKS);
  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_MESSAGES);
  const [templates] = useState<CrmTemplate[]>(INITIAL_TEMPLATES);
  const [hydrated, setHydrated] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const currentUser = TEAM_MEMBERS[0];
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
  }, []);

  useEffect(() => {
    if (!hydrated) return;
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
  }, [hydrated, leads, clients, projects, tasks, messages, templates]);

  // Global Cmd+K / Ctrl+K shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const getMember = useCallback(
    (id: string) => TEAM_MEMBERS.find((m) => m.id === id),
    []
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
        id: `lead-${Date.now()}`,
        createdAt: new Date().toISOString().slice(0, 10),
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
        id: `cli-${Date.now()}`,
        createdAt: new Date().toISOString().slice(0, 10),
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
        id: `proj-${Date.now()}`,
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

      const newClientId = `cli-${Date.now()}`;
      const newProjectId = `proj-${Date.now() + 1}`;
      const today = new Date().toISOString().slice(0, 10);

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
        createdAt: today,
      };

      const newProject: Project = {
        id: newProjectId,
        clientId: newClientId,
        name: lead.title,
        serviceType: lead.serviceType,
        status: "planificacion",
        budget: lead.estimatedValue,
        startDate: today,
        targetDate: "2027-01-30",
        ownerId: "m-diego",
        summary: lead.notes || "Proyecto creado automáticamente desde captación.",
      };

      const starterTask: Task = {
        id: `task-${Date.now() + 2}`,
        projectId: newProjectId,
        title: `Kick-off y bienvenida con ${lead.contactName}`,
        description: "Definir hitos, accesos y calendario de entregas.",
        status: "pendiente",
        priority: "alta",
        assigneeId: lead.ownerId,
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
    [leads, showToast]
  );

  const createProjectFromTemplate = useCallback(
    (templateId: string, clientId: string, customName?: string) => {
      const tpl = templates.find((t) => t.id === templateId);
      const client = clients.find((c) => c.id === clientId);
      if (!tpl || !client) return null;

      const today = new Date().toISOString().slice(0, 10);
      const newProjectId = `proj-${Date.now()}`;
      const newProject: Project = {
        id: newProjectId,
        clientId,
        templateId,
        name: customName?.trim() || `${tpl.name} · ${client.companyName}`,
        serviceType: tpl.serviceType,
        status: "planificacion",
        budget: tpl.basePrice,
        startDate: today,
        targetDate: "2027-01-15",
        ownerId: "m-diego",
        summary: tpl.description,
      };

      const generatedTasks: Task[] = tpl.defaultTasks.map((title, idx) => ({
        id: `task-${Date.now()}-${idx}`,
        projectId: newProjectId,
        title,
        description: `Paso ${idx + 1} de la plantilla ${tpl.name}.`,
        status: "pendiente",
        priority: idx === 0 ? "alta" : "media",
        assigneeId: idx % 2 === 0 ? "m-diego" : "m-elena",
        dueDate: today,
      }));

      setProjects((prev) => [newProject, ...prev]);
      setTasks((prev) => [...generatedTasks, ...prev]);
      showToast(
        `Proyecto creado con ${generatedTasks.length} tareas desde plantilla`
      );
      return newProject;
    },
    [templates, clients, showToast]
  );

  const addTask = useCallback(
    (task: Omit<Task, "id">) => {
      const newTask: Task = {
        ...task,
        id: `task-${Date.now()}`,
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

      const now = new Date();
      const hh = String(now.getHours()).padStart(2, "0");
      const mm = String(now.getMinutes()).padStart(2, "0");

      const newMsg: ChatMessage = {
        id: `msg-${Date.now()}`,
        entityType,
        entityId,
        channel,
        senderId: currentUser.id,
        senderName: currentUser.name,
        senderRole: currentUser.roleLabel,
        content: trimmed,
        createdAt: `Hoy · ${hh}:${mm}`,
      };

      setMessages((prev) => [...prev, newMsg]);
    },
    [currentUser]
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
      team: TEAM_MEMBERS,
      currentUser,
      getMember,
      supabaseReady,
      leads,
      clients,
      projects,
      tasks,
      messages,
      templates,
      addLead,
      updateLead,
      moveLeadStage,
      convertLeadToClientAndProject,
      addClient,
      updateClient,
      addProject,
      updateProject,
      createProjectFromTemplate,
      addTask,
      toggleTaskDone,
      updateTaskStatus,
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
      currentUser,
      getMember,
      supabaseReady,
      leads,
      clients,
      projects,
      tasks,
      messages,
      templates,
      addLead,
      updateLead,
      moveLeadStage,
      convertLeadToClientAndProject,
      addClient,
      updateClient,
      addProject,
      updateProject,
      createProjectFromTemplate,
      addTask,
      toggleTaskDone,
      updateTaskStatus,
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
