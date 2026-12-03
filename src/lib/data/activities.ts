// Acceso a la actividad de las oportunidades. Con Supabase, tabla `lead_activities`;
// sin él, lo que guarda este navegador (modo de ejemplo).

import { LeadActivity, NewActivity, activityToRow, appendActivity, loadActivities, rowToActivity } from "@/lib/activity";
import { RemoteSession } from "@/lib/supabase/session";

export interface ActivitiesApi {
  remote: boolean;
  /** la actividad de una oportunidad, de la más reciente a la más antigua */
  list(leadId: string): Promise<LeadActivity[]>;
  add(entry: NewActivity): Promise<void>;
  /** avisa cuando se apunta algo, para que las fichas abiertas lo enseñen */
  onChange(listener: () => void): () => void;
}

const listeners = new Set<() => void>();
const changed = () => listeners.forEach((l) => l());
const onChange = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

const COLUMNS = "id,lead_id,member_id,member_name,kind,outcome,summary,created_at";
/** La oportunidad recién creada tarda un instante en llegar a la base; mientras, la actividad no tiene de quién colgar. */
const MISSING_PARENT = "23503";

function remoteApi({ client, workspaceId }: RemoteSession): ActivitiesApi {
  return {
    remote: true,
    onChange,
    async list(leadId) {
      const { data, error } = await client.from("lead_activities").select(COLUMNS).eq("lead_id", leadId).order("created_at", { ascending: false }).limit(200);
      if (error) throw new Error(`No se pudo leer la actividad: ${error.message}`);
      return (data ?? []).map((r) => rowToActivity(r as Record<string, unknown>));
    },
    async add(entry) {
      const row = activityToRow(entry, workspaceId);
      for (let attempt = 0; ; attempt++) {
        const { error } = await client.from("lead_activities").insert(row);
        if (!error) break;
        if (error.code !== MISSING_PARENT || attempt >= 5) throw new Error(`No se pudo apuntar la actividad: ${error.message}`);
        await new Promise((r) => setTimeout(r, 1200));
      }
      changed();
    },
  };
}

const localApi: ActivitiesApi = {
  remote: false,
  onChange,
  async list(leadId) {
    return loadActivities().filter((a) => a.leadId === leadId);
  },
  async add(entry) {
    appendActivity({ leadId: entry.leadId, kind: entry.kind, outcome: entry.outcome, authorName: entry.memberName, summary: entry.summary.trim() });
    changed();
  },
};

export function createActivitiesApi(session: RemoteSession | null): ActivitiesApi {
  return session ? remoteApi(session) : localApi;
}
