// Lectura inicial y cambios en vivo desde Supabase.

import type { SupabaseClient } from "@supabase/supabase-js";
import type { TeamMember } from "../../types/crm";
import {
  CollectionKey,
  Collections,
  Item,
  Row,
  TABLE,
  WRITE_ORDER,
  fromRow,
  memberFromRow,
} from "./rows";

/** Mensajes que se cargan al entrar (los más recientes). */
const MESSAGE_LIMIT = 500;

export async function loadAll(
  client: SupabaseClient,
  workspaceId: string
): Promise<{ data: Collections; team: TeamMember[] }> {
  const table = (name: string) =>
    client.from(name).select("*").eq("workspace_id", workspaceId);

  const [clients, leads, templates, projects, tasks, messages, members, divisions, training] = await Promise.all([
    table("clients").order("created_at", { ascending: false }),
    table("leads").order("created_at", { ascending: false }),
    table("crm_templates").order("created_at", { ascending: true }),
    table("projects").order("created_at", { ascending: false }),
    table("tasks").order("created_at", { ascending: false }),
    table("messages").order("created_at", { ascending: false }).limit(MESSAGE_LIMIT),
    table("workspace_members").order("created_at", { ascending: true }),
    table("divisions").order("position", { ascending: true }),
    table("training_docs").order("updated_at", { ascending: false }),
  ]);

  for (const res of [clients, leads, templates, projects, tasks, messages, members, divisions, training]) {
    if (res.error) throw new Error(res.error.message);
  }

  const rows = <K extends CollectionKey>(key: K, list: Row[] | null): Collections[K] =>
    (list ?? []).map((r) => fromRow(key, r)) as Collections[K];

  return {
    data: {
      divisions: rows("divisions", divisions.data),
      trainingDocs: rows("trainingDocs", training.data),
      clients: rows("clients", clients.data),
      leads: rows("leads", leads.data),
      templates: rows("templates", templates.data),
      projects: rows("projects", projects.data),
      tasks: rows("tasks", tasks.data),
      messages: rows("messages", messages.data).reverse(),
    },
    team: (members.data ?? []).map((r) => memberFromRow(r as Row)),
  };
}

export interface LiveHandlers {
  onUpsert<K extends CollectionKey>(key: K, item: Item<K>): void;
  onDelete(key: CollectionKey, id: string): void;
}

/** Se suscribe a los cambios del workspace. Devuelve la función para cancelar. */
export function subscribeLive(
  client: SupabaseClient,
  workspaceId: string,
  handlers: LiveHandlers
): () => void {
  const channel = client.channel(`workspace:${workspaceId}`);

  for (const key of WRITE_ORDER) {
    channel.on(
      "postgres_changes",
      { event: "*", schema: "public", table: TABLE[key] },
      (payload) => {
        if (payload.eventType === "DELETE") {
          const id = (payload.old as Row | undefined)?.id;
          if (typeof id === "string") handlers.onDelete(key, id);
          return;
        }
        const row = payload.new as Row;
        // RLS ya limita lo que llega; este filtro cubre a quien está en varios workspaces.
        if (row.workspace_id !== workspaceId) return;
        handlers.onUpsert(key, fromRow(key, row));
      }
    );
  }

  channel.subscribe();
  return () => {
    void client.removeChannel(channel);
  };
}
