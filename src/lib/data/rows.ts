// Conversión entre los tipos de la app (camelCase) y las filas de Postgres (snake_case).
// toRow() fija además el orden de claves: su JSON sirve como forma canónica para
// detectar cambios en sync.ts, así que toRow(fromRow(x)) debe ser estable.

import type {
  ChatMessage,
  Client,
  CrmTemplate,
  Division,
  Lead,
  MemberRole,
  Project,
  Task,
  TeamMember,
  TrainingDoc,
} from "../../types/crm";

export interface Collections {
  divisions: Division[];
  trainingDocs: TrainingDoc[];
  clients: Client[];
  leads: Lead[];
  templates: CrmTemplate[];
  projects: Project[];
  tasks: Task[];
  messages: ChatMessage[];
}

export type CollectionKey = keyof Collections;
export type Item<K extends CollectionKey> = Collections[K][number];
export type Row = Record<string, unknown>;

export const TABLE: Record<CollectionKey, string> = {
  divisions: "divisions",
  trainingDocs: "training_docs",
  clients: "clients",
  leads: "leads",
  templates: "crm_templates",
  projects: "projects",
  tasks: "tasks",
  messages: "messages",
};

/** Orden de escritura que respeta las claves foráneas (los borrados van al revés). */
export const WRITE_ORDER: CollectionKey[] = [
  "divisions",
  "clients",
  "leads",
  "templates",
  "projects",
  "tasks",
  "messages",
  "trainingDocs",
];

const str = (v: unknown): string => (v == null ? "" : String(v));
const num = (v: unknown): number => (v == null ? 0 : Number(v));
const day = (v: unknown): string => str(v).slice(0, 10);
/** uuid o fecha opcional: cadena vacía → null (Postgres no acepta ''). */
const orNull = (v: string | undefined | null): string | null => (v ? v : null);
const list = (v: unknown): string[] => (Array.isArray(v) ? v.map(str) : []);

/** Reacciones de un mensaje: emoji → personas. Cualquier otra forma se descarta. */
function reactionsOf(v: unknown): Record<string, string[]> {
  if (!v || typeof v !== "object" || Array.isArray(v)) return {};
  return Object.fromEntries(Object.entries(v as Record<string, unknown>).map(([emoji, who]) => [emoji, list(who)]));
}

/** Instante ISO con milisegundos; si no es una fecha válida, ahora. */
function instant(v: unknown): string {
  const d = new Date(str(v));
  return Number.isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
}

export function toRow<K extends CollectionKey>(
  key: K,
  item: Item<K>,
  workspaceId: string
): Row {
  switch (key) {
    case "divisions": {
      const d = item as Division;
      return {
        id: d.id,
        workspace_id: workspaceId,
        name: d.name,
        description: str(d.description),
        tone: d.tone,
        position: num(d.position),
      };
    }
    case "trainingDocs": {
      const t = item as TrainingDoc;
      return {
        id: t.id,
        workspace_id: workspaceId,
        division_id: t.divisionId,
        title: str(t.title),
        kind: t.kind,
        body: str(t.body),
        updated_at: instant(t.updatedAt),
      };
    }
    case "clients": {
      const c = item as Client;
      return {
        id: c.id,
        workspace_id: workspaceId,
        division_id: orNull(c.divisionId),
        company_name: c.companyName,
        contact_name: c.contactName,
        email: c.email,
        phone: str(c.phone),
        sector: str(c.sector),
        status: c.status,
        health: c.health,
        owner_id: orNull(c.ownerId),
        notes: str(c.notes),
        created_at: instant(c.createdAt),
      };
    }
    case "leads": {
      const l = item as Lead;
      return {
        id: l.id,
        workspace_id: workspaceId,
        division_id: orNull(l.divisionId),
        client_id: orNull(l.clientId),
        title: l.title,
        company_name: l.companyName,
        contact_name: l.contactName,
        email: l.email,
        phone: str(l.phone),
        service_type: l.serviceType,
        stage: l.stage,
        estimated_value: num(l.estimatedValue),
        source: str(l.source),
        owner_id: orNull(l.ownerId),
        next_follow_up: orNull(l.nextFollowUp),
        next_action: str(l.nextAction),
        notes: str(l.notes),
        created_at: instant(l.createdAt),
      };
    }
    case "templates": {
      const t = item as CrmTemplate;
      return {
        id: t.id,
        workspace_id: workspaceId,
        name: t.name,
        service_type: t.serviceType,
        tagline: str(t.tagline),
        description: str(t.description),
        setup_days: num(t.setupDays),
        base_price: num(t.basePrice),
        features: list(t.features),
        default_tasks: list(t.defaultTasks),
      };
    }
    case "projects": {
      const p = item as Project;
      return {
        id: p.id,
        workspace_id: workspaceId,
        division_id: orNull(p.divisionId),
        client_id: p.clientId,
        template_id: orNull(p.templateId),
        name: p.name,
        service_type: p.serviceType,
        status: p.status,
        budget: num(p.budget),
        start_date: orNull(p.startDate),
        target_date: orNull(p.targetDate),
        owner_id: orNull(p.ownerId),
        summary: str(p.summary),
        member_ids: p.memberIds ?? [],
      };
    }
    case "tasks": {
      const t = item as Task;
      return {
        id: t.id,
        workspace_id: workspaceId,
        project_id: orNull(t.projectId),
        title: t.title,
        description: str(t.description),
        status: t.status,
        priority: t.priority,
        assignee_id: orNull(t.assigneeId),
        due_date: orNull(t.dueDate),
      };
    }
    default: {
      const m = item as ChatMessage;
      return {
        id: m.id,
        workspace_id: workspaceId,
        entity_type: m.entityType,
        entity_id: m.entityId,
        channel: m.channel,
        sender_id: orNull(m.senderId),
        sender_name: m.senderName,
        sender_role: str(m.senderRole),
        is_client_author: Boolean(m.isClientAuthor),
        content: m.content,
        created_at: instant(m.createdAt),
        kind: m.kind ?? "user",
        reply_to_id: orNull(m.replyToId),
        reactions: m.reactions ?? {},
        edited_at: m.editedAt ? instant(m.editedAt) : null,
        deleted: Boolean(m.deleted),
        pinned: Boolean(m.pinned),
        task_id: orNull(m.taskId),
      };
    }
  }
}

export function fromRow<K extends CollectionKey>(key: K, r: Row): Item<K> {
  const build = (): Division | TrainingDoc | Client | Lead | CrmTemplate | Project | Task | ChatMessage => {
    switch (key) {
      case "divisions":
        return {
          id: str(r.id),
          name: str(r.name),
          description: str(r.description),
          tone: (r.tone as Division["tone"]) ?? "muted",
          position: num(r.position),
        };
      case "trainingDocs":
        return {
          id: str(r.id),
          divisionId: str(r.division_id),
          title: str(r.title),
          kind: r.kind as TrainingDoc["kind"],
          body: str(r.body),
          updatedAt: instant(r.updated_at),
        };
      case "clients":
        return {
          id: str(r.id),
          divisionId: str(r.division_id),
          companyName: str(r.company_name),
          contactName: str(r.contact_name),
          email: str(r.email),
          phone: str(r.phone),
          sector: str(r.sector),
          status: r.status as Client["status"],
          health: r.health as Client["health"],
          ownerId: str(r.owner_id),
          notes: str(r.notes),
          createdAt: instant(r.created_at),
        };
      case "leads":
        return {
          id: str(r.id),
          divisionId: str(r.division_id),
          ...(r.client_id ? { clientId: str(r.client_id) } : {}),
          title: str(r.title),
          companyName: str(r.company_name),
          contactName: str(r.contact_name),
          email: str(r.email),
          phone: str(r.phone),
          serviceType: r.service_type as Lead["serviceType"],
          stage: r.stage as Lead["stage"],
          estimatedValue: num(r.estimated_value),
          source: str(r.source),
          ownerId: str(r.owner_id),
          nextFollowUp: day(r.next_follow_up),
          nextAction: str(r.next_action),
          notes: str(r.notes),
          createdAt: instant(r.created_at),
        };
      case "templates":
        return {
          id: str(r.id),
          name: str(r.name),
          serviceType: r.service_type as CrmTemplate["serviceType"],
          tagline: str(r.tagline),
          description: str(r.description),
          setupDays: num(r.setup_days),
          basePrice: num(r.base_price),
          features: list(r.features),
          defaultTasks: list(r.default_tasks),
        };
      case "projects":
        return {
          id: str(r.id),
          divisionId: str(r.division_id),
          clientId: str(r.client_id),
          templateId: r.template_id ? str(r.template_id) : undefined,
          name: str(r.name),
          serviceType: r.service_type as Project["serviceType"],
          status: r.status as Project["status"],
          budget: num(r.budget),
          startDate: day(r.start_date),
          targetDate: day(r.target_date),
          ownerId: str(r.owner_id),
          summary: str(r.summary),
          memberIds: list(r.member_ids),
        };
      case "tasks":
        return {
          id: str(r.id),
          projectId: str(r.project_id),
          title: str(r.title),
          description: str(r.description),
          status: r.status as Task["status"],
          priority: r.priority as Task["priority"],
          assigneeId: str(r.assignee_id),
          dueDate: day(r.due_date),
        };
      default:
        return {
          id: str(r.id),
          entityType: r.entity_type as ChatMessage["entityType"],
          entityId: str(r.entity_id),
          channel: r.channel as ChatMessage["channel"],
          senderId: str(r.sender_id),
          senderName: str(r.sender_name),
          senderRole: str(r.sender_role),
          isClientAuthor: Boolean(r.is_client_author),
          content: str(r.content),
          createdAt: instant(r.created_at),
          kind: r.kind === "system" ? "system" : "user",
          replyToId: str(r.reply_to_id) || undefined,
          reactions: reactionsOf(r.reactions),
          editedAt: r.edited_at ? instant(r.edited_at) : undefined,
          deleted: Boolean(r.deleted),
          pinned: Boolean(r.pinned),
          taskId: str(r.task_id) || undefined,
        };
    }
  };
  return build() as Item<K>;
}

const ROLE_LABEL: Record<MemberRole, string> = {
  admin: "Dirección",
  comercial: "Captación y cuentas",
  pm: "Gestión de proyectos",
  dev: "Desarrollo",
};

export function memberFromRow(r: Row): TeamMember {
  const role = (r.role as MemberRole) ?? "comercial";
  return {
    id: str(r.id),
    name: str(r.full_name),
    role,
    roleLabel: str(r.role_label) || ROLE_LABEL[role],
    email: str(r.email),
    initials: str(r.avatar_initials) || "US",
    avatarBg: str(r.avatar_bg) || "#EFEAE2",
  };
}
