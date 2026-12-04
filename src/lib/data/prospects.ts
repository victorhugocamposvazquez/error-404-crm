// Acceso a los prospectos. Son decenas de miles, así que no se cargan enteros como el
// resto de datos: se piden por páginas y con los filtros puestos. Con Supabase, las
// consultas van a la base; sin él, a una lista en memoria con empresas de ejemplo.

import type { RemoteSession } from "@/lib/supabase/session";
import {
  ImportRow,
  Outcome,
  Prospect,
  ProspectEvent,
  ProspectFilters,
  endOfDay,
  importRowToProspect,
  callStateToRow,
  rowToCallState,
  inQueue,
  isOpen,
  matches,
  patchToRow,
  rowToProspect,
  sortQueue,
} from "@/lib/prospects";
import { fold } from "@/lib/chat";
import { newId } from "@/lib/id";
import { TEAM_MEMBERS } from "@/lib/mock-data";

export interface Vertical {
  id: string;
  slug: string;
  name: string;
}
export interface Segment {
  id: string;
  name: string;
  filters: ProspectFilters;
}
export interface CallStat {
  memberId: string | null;
  memberName: string;
  outcome: Outcome;
  total: number;
}
export interface ProspectsApi {
  /** true si escribe en Supabase; false si trabaja en la memoria del navegador */
  readonly remote: boolean;
  verticals(): Promise<Vertical[]>;
  /** `scope`: verticales que se ven desde la división actual; null = todas */
  list(filters: ProspectFilters, scope: string[] | null, offset: number, limit: number): Promise<{ rows: Prospect[]; total: number }>;
  queue(memberId: string, now: Date): Promise<Prospect[]>;
  events(prospectId: string): Promise<ProspectEvent[]>;
  update(id: string, patch: Partial<Prospect>): Promise<void>;
  addEvent(event: Omit<ProspectEvent, "id">): Promise<void>;
  /** Marca una llamada como deshecha (no se borra del historial). */
  undoEvent(id: string, by: { id: string; name: string }): Promise<void>;
  /** Reparte a una persona las `count` mejores sin asignar del filtro. Devuelve cuántas. */
  assign(filters: ProspectFilters, scope: string[] | null, to: { id: string; name: string }, count: number, by: { id: string; name: string }): Promise<number>;
  importRows(rows: ImportRow[], vertical: string, onProgress: (done: number) => void): Promise<{ nuevas: number; actualizadas: number }>;
  stats(from: Date): Promise<CallStat[]>;
  segments(): Promise<Segment[]>;
  saveSegment(name: string, filters: ProspectFilters, memberId: string): Promise<void>;
  deleteSegment(id: string): Promise<void>;
  /** avisa cuando cambia algo de un tipo (por defecto, las empresas), para volver a pedirlo */
  onChange(listener: () => void, topic?: Topic): () => void;
}

/** Qué ha cambiado: una llamada no obliga a releer los segmentos ni las verticales. */
type Topic = "prospects" | "segments" | "verticals";
const listeners = new Map<() => void, Topic>();
const changed = (topic: Topic = "prospects") => listeners.forEach((t, l) => t === topic && l());
const onChange = (listener: () => void, topic: Topic = "prospects") => {
  listeners.set(listener, topic);
  return () => void listeners.delete(listener);
};

const VERTICAL_NAMES: Record<string, string> = {
  inmobiliarias: "Inmobiliarias",
  reformas: "Reformas y construcción",
  frio_industrial: "Frío industrial",
};
const CLOSED = "(promoted,discarded,do_not_contact)";
/** Tope de la cola de un día: más de esto no lo llama nadie en una jornada. */
const QUEUE_MAX = 150;
const COLUMNS =
  "id,vertical_id,dedupe_key,company_name,legal_name,cif,address,city,province,postal_code,website,email,email_mx_valid,phone,whatsapp,instagram_url,linkedin_url,facebook_url,score,score_breakdown,tech_signals,software,franchise,has_mobile,status,assigned_to,next_action_at,attempts,last_outcome,last_contact_at,discard_reason,promoted_lead_id,notes";

/* ── Supabase ───────────────────────────────────────────────────────────── */

type Row = Record<string, unknown>;
function fail(error: { message: string } | null, what: string): void {
  if (error) throw new Error(`${what}: ${error.message}`);
}

function remoteApi(session: RemoteSession): ProspectsApi {
  const { client, workspaceId } = session;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const filtered = (query: any, f: ProspectFilters, scope: string[] | null) => {
    let q = query;
    if (scope) q = q.in("vertical_id", scope);
    const term = (f.q ?? "").replace(/[,()"\\%*]/g, " ").trim();
    if (term) q = q.or(`company_name.ilike.%${term}%,city.ilike.%${term}%`);
    if (f.province) q = q.eq("province", f.province);
    if (f.minScore) q = q.gte("score", f.minScore);
    if (f.software === "con") q = q.neq("software", "");
    else if (f.software === "sin") q = q.eq("software", "");
    else if (f.software) q = q.ilike("software", `%${f.software}%`);
    if (f.franchise === "si") q = q.neq("franchise", "");
    if (f.franchise === "no") q = q.eq("franchise", "");
    if (f.mobile) q = q.eq("has_mobile", true);
    if (f.email) q = q.neq("email", "");
    if (f.state === "sin_llamar") q = q.eq("attempts", 0).not("status", "in", CLOSED);
    if (f.state === "seguimiento") q = q.gt("attempts", 0).not("status", "in", CLOSED);
    if (f.state === "interesada") q = q.eq("status", "promoted");
    if (f.state === "descartada") q = q.eq("status", "discarded");
    if (f.state === "no_contactar") q = q.eq("status", "do_not_contact");
    if (f.open) q = q.not("status", "in", CLOSED);
    if (f.assignedTo === "none") q = q.is("assigned_to", null);
    else if (f.assignedTo) q = q.eq("assigned_to", f.assignedTo);
    return q;
  };

  const api: ProspectsApi = {
    remote: true,
    onChange,
    async verticals() {
      const { data, error } = await client.from("prospect_verticals").select("id,slug,name").order("name");
      fail(error, "No se pudieron leer las verticales");
      return (data ?? []) as Vertical[];
    },
    async list(filters, scope, offset, limit) {
      const { data, error, count } = await filtered(client.from("prospects").select(COLUMNS, { count: "exact" }), filters, scope)
        .order("score", { ascending: false })
        .order("company_name", { ascending: true })
        .range(offset, offset + limit - 1);
      fail(error, "No se pudo leer la lista");
      return { rows: ((data ?? []) as Row[]).map(rowToProspect), total: count ?? 0 };
    },
    async queue(memberId, now) {
      const { data, error } = await client
        .from("prospects")
        .select(COLUMNS)
        .eq("assigned_to", memberId)
        .not("status", "in", CLOSED)
        .or(`next_action_at.is.null,next_action_at.lte.${endOfDay(now).toISOString()}`)
        // primero lo que tiene hora: así el tope nunca deja fuera una rellamada
        .order("next_action_at", { ascending: true, nullsFirst: false })
        .order("score", { ascending: false })
        .limit(QUEUE_MAX);
      fail(error, "No se pudo leer la cola de llamadas");
      return sortQueue(((data ?? []) as Row[]).map(rowToProspect));
    },
    async events(prospectId) {
      const { data, error } = await client
        .from("prospect_events")
        .select("id,prospect_id,member_id,member_name,kind,outcome,note,created_at,before,undone_at,undone_by_name")
        .eq("prospect_id", prospectId)
        .order("created_at", { ascending: false })
        .limit(100);
      fail(error, "No se pudo leer el historial");
      return ((data ?? []) as Row[]).map((r) => ({
        id: String(r.id),
        prospectId: String(r.prospect_id),
        memberId: (r.member_id as string | null) ?? null,
        memberName: String(r.member_name ?? ""),
        kind: r.kind as ProspectEvent["kind"],
        outcome: (r.outcome ?? "") as ProspectEvent["outcome"],
        note: String(r.note ?? ""),
        createdAt: String(r.created_at),
        before: rowToCallState(r.before),
        undoneAt: (r.undone_at as string | null) ?? null,
        undoneBy: String(r.undone_by_name ?? ""),
      }));
    },
    async update(id, patch) {
      const { error } = await client.from("prospects").update(patchToRow(patch)).eq("id", id);
      fail(error, "No se pudo guardar");
      changed();
    },
    async addEvent(event) {
      const { error } = await client.from("prospect_events").insert({
        workspace_id: workspaceId,
        prospect_id: event.prospectId,
        member_id: event.memberId,
        member_name: event.memberName,
        kind: event.kind,
        outcome: event.outcome,
        note: event.note,
        ...(event.before ? { before: callStateToRow(event.before) } : {}),
      });
      fail(error, "No se pudo apuntar en el historial");
      changed();
    },
    async undoEvent(id, by) {
      const { error } = await client
        .from("prospect_events")
        .update({ undone_at: new Date().toISOString(), undone_by: by.id, undone_by_name: by.name })
        .eq("id", id);
      fail(error, "No se pudo deshacer");
      changed();
    },
    async assign(filters, scope, to, count, by) {
      const { data, error } = await filtered(client.from("prospects").select("id"), { ...filters, assignedTo: "none" }, scope)
        .not("status", "in", CLOSED)
        .order("score", { ascending: false })
        .order("company_name", { ascending: true })
        .limit(count);
      fail(error, "No se pudo preparar el reparto");
      const ids = ((data ?? []) as Row[]).map((r) => String(r.id));
      for (let i = 0; i < ids.length; i += 100) {
        const chunk = ids.slice(i, i + 100);
        const update = await client.from("prospects").update({ assigned_to: to.id }).in("id", chunk);
        fail(update.error, "No se pudo repartir");
        const log = await client.from("prospect_events").insert(
          chunk.map((id) => ({ workspace_id: workspaceId, prospect_id: id, member_id: by.id, member_name: by.name, kind: "assign", note: `Asignada a ${to.name}` }))
        );
        fail(log.error, "No se pudo apuntar el reparto");
      }
      changed();
      return ids.length;
    },
    async importRows(rows, vertical, onProgress) {
      // La vertical se crea la primera vez que se sube algo de ella.
      let { data: found } = await client.from("prospect_verticals").select("id").eq("slug", vertical).maybeSingle();
      if (!found) {
        const created = await client
          .from("prospect_verticals")
          .insert({ workspace_id: workspaceId, slug: vertical, name: VERTICAL_NAMES[vertical] ?? vertical })
          .select("id")
          .single();
        fail(created.error, "No se pudo crear la vertical");
        found = created.data;
      }
      const total = { nuevas: 0, actualizadas: 0 };
      for (let i = 0; i < rows.length; i += 400) {
        const { data, error } = await client.rpc("import_prospects", { p_vertical: found!.id, p_rows: rows.slice(i, i + 400) });
        fail(error, `La subida se paró en la fila ${i + 1}`);
        total.nuevas += Number((data as Row)?.nuevas) || 0;
        total.actualizadas += Number((data as Row)?.actualizadas) || 0;
        onProgress(Math.min(rows.length, i + 400));
      }
      changed("verticals");
      changed();
      return total;
    },
    async stats(from) {
      const { data, error } = await client.rpc("prospect_stats", { p_from: from.toISOString() });
      fail(error, "No se pudo leer la medición");
      return ((data ?? []) as Row[]).map((r) => ({
        memberId: (r.member_id as string | null) ?? null,
        memberName: String(r.member_name ?? ""),
        outcome: r.outcome as Outcome,
        total: Number(r.total) || 0,
      }));
    },
    async segments() {
      const { data, error } = await client.from("prospect_segments").select("id,name,filters").order("name");
      fail(error, "No se pudieron leer los segmentos");
      return ((data ?? []) as Row[]).map((r) => ({ id: String(r.id), name: String(r.name), filters: (r.filters ?? {}) as ProspectFilters }));
    },
    async saveSegment(name, filters, memberId) {
      const { error } = await client.from("prospect_segments").insert({ workspace_id: workspaceId, name, filters, created_by: memberId });
      fail(error, "No se pudo guardar el segmento");
      changed("segments");
    },
    async deleteSegment(id) {
      const { error } = await client.from("prospect_segments").delete().eq("id", id);
      fail(error, "No se pudo borrar el segmento");
      changed("segments");
    },
  };
  return api;
}

/* ── Sin Supabase: memoria del navegador ────────────────────────────────── */

const SAMPLE_VERTICAL: Vertical = { id: "vertical-inmobiliarias", slug: "inmobiliarias", name: "Inmobiliarias" };

/** Empresas inventadas, para ver la zona sin base de datos. Los teléfonos no existen. */
function sampleProspects(): Prospect[] {
  const places: [string, string][] = [
    ["A Coruña", "15003"], ["Vigo", "36201"], ["Madrid", "28010"], ["Barcelona", "08007"], ["Valencia", "46002"],
    ["Málaga", "29005"], ["Sevilla", "41001"], ["Alicante", "03001"], ["Bilbao", "48001"], ["Palma", "07001"],
    ["Santiago de Compostela", "15704"], ["Marbella", "29601"],
  ];
  const names = ["Fincas {c}", "Inmobiliaria Ría de {c}", "Hogares {c}", "{c} Casa", "Atlántica Gestión {c}", "Pisos y Locales {c}", "Grupo Vivienda {c}", "Llave Maestra {c}"];
  const software = ["", "", "", "Inmovilla", "", "Inmoweb", "", "Witei", "", "Ego Real Estate"];
  const reasonsFor = (n: number, prog: string, mobile: boolean) =>
    [
      prog ? `Usan ${prog}: hay con qué comparar` : "No se les ve programa inmobiliario en la web",
      n % 2 ? "Email corporativo válido" : "",
      mobile ? "WhatsApp directo disponible" : "",
      n % 11 === 0 ? "Franquicia: puede decidir la central" : "Agencia independiente: decide quien coge el teléfono",
      n % 4 === 0 ? "Muchas reseñas en Google" : "",
      n % 3 === 0 ? "Presencia activa en Instagram" : "",
    ].filter(Boolean);
  // Un reparto verosímil de la nota entre sus tres partes, sin pasarse de sus topes (40, 25 y 35).
  const partsOf = (score: number) => {
    const contactability = Math.min(40, Math.round(score * 0.42));
    const presence = Math.min(25, Math.round(score * 0.22));
    return { contactability, presence, opportunity: Math.min(35, score - contactability - presence) };
  };
  const me = TEAM_MEMBERS[0];
  const list: Prospect[] = [];
  let n = 0;
  for (const [city, cp] of places) {
    for (let k = 0; k < names.length; k++) {
      n++;
      const slug = fold(`${names[k].replace("{c}", "").trim()}-${city}`).replace(/[^a-z0-9]+/g, "");
      const mobile = n % 3 !== 0;
      const prog = software[n % software.length];
      const score = 96 - ((n * 7) % 62);
      const tech: Record<string, unknown> = { cms: n % 2 ? "WordPress" : "", realEstateSoftware: prog ? [prog] : [], isFranchise: n % 11 === 0, franchiseName: n % 11 === 0 ? "Tecnocasa" : "" };
      if (n % 4 === 0) Object.assign(tech, { googleRating: 4 + (n % 10) / 10, googleReviews: 12 + n });
      const p = importRowToProspect(
        {
          dedupe_key: `domain:${slug}.example`,
          company_name: names[k].replace("{c}", city),
          address: `Calle Mayor ${n}`,
          city,
          postal_code: cp,
          website: n % 5 ? `https://${slug}.example` : "",
          email: n % 2 ? `hola@${slug}.example` : "",
          email_mx_valid: n % 2 ? true : null,
          phone: `+34 000 000 ${String(100 + n)}`,
          whatsapp: mobile ? `https://wa.me/0000000${String(100 + n)}` : "",
          tech_signals: tech,
          score,
          score_breakdown: { ...partsOf(score), reasons: reasonsFor(n, prog, mobile) },
          status: "qualified",
        },
        `sample-${n}`,
        SAMPLE_VERTICAL.id
      );
      // Unas cuantas ya repartidas y a medio trabajar, para que la cola del día tenga vida.
      if (n % 6 === 1) p.assignedTo = me.id;
      if (n % 12 === 1) {
        const at = new Date();
        at.setHours([10, 12, 16, 17][(n >> 2) % 4], n % 24 === 1 ? 30 : 0, 0, 0);
        Object.assign(p, { attempts: 1 + (n % 2), lastOutcome: "no_answer", lastContactAt: new Date(Date.now() - 864e5).toISOString(), nextActionAt: at.toISOString() });
      }
      if (n % 17 === 0) Object.assign(p, { assignedTo: TEAM_MEMBERS[1].id, attempts: 2, status: "discarded", lastOutcome: "not_interested", discardReason: "Acaban de renovar con su proveedor" });
      list.push(p);
    }
  }
  return list;
}

let store: { prospects: Prospect[]; events: ProspectEvent[]; segments: Segment[] } | null = null;
const local = () => (store ??= { prospects: sampleProspects(), events: [], segments: [{ id: "seg-1", name: "Galicia sin programa", filters: { province: "A Coruña", software: "sin" } }] });

function localApi(): ProspectsApi {
  const inScope = (p: Prospect, scope: string[] | null) => !scope || scope.includes(p.verticalId);
  const byScore = (a: Prospect, b: Prospect) => b.score - a.score || a.companyName.localeCompare(b.companyName);
  return {
    remote: false,
    onChange,
    async verticals() {
      return [SAMPLE_VERTICAL];
    },
    async list(filters, scope, offset, limit) {
      const all = local().prospects.filter((p) => inScope(p, scope) && matches(p, filters)).sort(byScore);
      return { rows: all.slice(offset, offset + limit), total: all.length };
    },
    async queue(memberId, now) {
      return sortQueue(local().prospects.filter((p) => inQueue(p, memberId, now))).slice(0, QUEUE_MAX);
    },
    async events(prospectId) {
      return local().events.filter((e) => e.prospectId === prospectId).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    },
    async update(id, patch) {
      const s = local();
      s.prospects = s.prospects.map((p) => (p.id === id ? { ...p, ...patch } : p));
      changed();
    },
    async addEvent(event) {
      local().events.push({ ...event, id: newId() });
      changed();
    },
    async undoEvent(id, by) {
      const s = local();
      s.events = s.events.map((e) => (e.id === id ? { ...e, undoneAt: new Date().toISOString(), undoneBy: by.name } : e));
      changed();
    },
    async assign(filters, scope, to, count, by) {
      const s = local();
      const picked = s.prospects
        .filter((p) => inScope(p, scope) && isOpen(p) && !p.assignedTo && matches(p, filters))
        .sort(byScore)
        .slice(0, count);
      const ids = new Set(picked.map((p) => p.id));
      s.prospects = s.prospects.map((p) => (ids.has(p.id) ? { ...p, assignedTo: to.id } : p));
      const now = new Date().toISOString();
      for (const p of picked) s.events.push({ id: newId(), prospectId: p.id, memberId: by.id, memberName: by.name, kind: "assign", outcome: "", note: `Asignada a ${to.name}`, createdAt: now });
      changed();
      return picked.length;
    },
    async importRows(rows, _vertical, onProgress) {
      const s = local();
      const known = new Map(s.prospects.map((p) => [p.dedupeKey, p]));
      const total = { nuevas: 0, actualizadas: 0 };
      rows.forEach((row, i) => {
        const before = known.get(row.dedupe_key);
        const fresh = importRowToProspect(row, before?.id ?? newId(), SAMPLE_VERTICAL.id);
        if (before) {
          // Igual que en la base: se actualiza la captura sin tocar el trabajo hecho.
          const { status, assignedTo, nextActionAt, attempts, lastOutcome, lastContactAt, discardReason, promotedLeadId, notes } = before;
          known.set(row.dedupe_key, { ...fresh, status: isOpen(before) ? fresh.status : status, assignedTo, nextActionAt, attempts, lastOutcome, lastContactAt, discardReason, promotedLeadId, notes });
          total.actualizadas++;
        } else {
          known.set(row.dedupe_key, fresh);
          total.nuevas++;
        }
        if (i % 2000 === 0) onProgress(i);
      });
      s.prospects = [...known.values()];
      onProgress(rows.length);
      changed();
      return total;
    },
    async stats(from) {
      const groups = new Map<string, CallStat>();
      for (const e of local().events) {
        if (e.kind !== "call" || !e.outcome || e.undoneAt || new Date(e.createdAt) < from) continue;
        const key = `${e.memberId}|${e.outcome}`;
        const g = groups.get(key) ?? { memberId: e.memberId, memberName: e.memberName, outcome: e.outcome, total: 0 };
        g.total++;
        groups.set(key, g);
      }
      return [...groups.values()];
    },
    async segments() {
      return [...local().segments];
    },
    async saveSegment(name, filters) {
      local().segments.push({ id: newId(), name, filters });
      changed("segments");
    },
    async deleteSegment(id) {
      const s = local();
      s.segments = s.segments.filter((x) => x.id !== id);
      changed("segments");
    },
  };
}

let localInstance: ProspectsApi | null = null;
export function createProspectsApi(session: RemoteSession | null): ProspectsApi {
  return session ? remoteApi(session) : (localInstance ??= localApi());
}
