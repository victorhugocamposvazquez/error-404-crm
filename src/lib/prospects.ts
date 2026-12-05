// Prospección: empresas captadas a las que todavía no se ha vendido nada.
// Aquí viven las reglas sin interfaz: leer el fichero de captura, filtrar la lista,
// qué pasa tras cada llamada y cómo se monta la cola del día.

import { fold } from "./chat";
import { lookupSoftwarePricing } from "./software-pricing";
import type { Lead } from "../types/crm";

/** Estado en la base. Los cuatro primeros son de la captura; los tres últimos los pone una llamada. */
export type ProspectStatus = "raw" | "enriching" | "enriched" | "qualified" | "promoted" | "discarded" | "do_not_contact";
export type Outcome = "no_answer" | "callback" | "interested" | "not_interested" | "wrong_number" | "do_not_contact";
/** En qué punto está el trabajo con una empresa; se deduce de status y de los intentos. */
export type WorkState = "sin_llamar" | "seguimiento" | "interesada" | "descartada" | "no_contactar";

/**
 * De qué está hecha la nota, que marca la prioridad de llamada. La calcula el motor de captura (scoring.ts) y estos topes
 * son los suyos: si cambian allí, hay que cambiarlos aquí.
 */
export type ScorePart = "contactability" | "presence" | "opportunity";
export const SCORE_PARTS: { key: ScorePart; label: string; max: number; hint: string }[] = [
  { key: "contactability", label: "Fácil de contactar", max: 40, hint: "Email que funciona, WhatsApp o teléfono y web activa." },
  { key: "presence", label: "Presencia", max: 25, hint: "Redes sociales, datos legales a la vista y dirección." },
  { key: "opportunity", label: "Oportunidad", max: 35, hint: "Es independiente y decide sola, y le faltan cosas en digital: web, programa inmobiliario, chat…" },
];

/**
 * Cómo se lee una nota de un vistazo. La nota no decide a quién se llama (se llama a
 * todas): decide el orden. El color de la interfaz sigue estos mismos cortes.
 */
export function scoreBand(score: number): { tone: "ok" | "info" | "muted"; label: string } {
  if (score >= 80) return { tone: "ok", label: "Prioridad alta" };
  if (score >= 60) return { tone: "info", label: "Prioridad media" };
  return { tone: "muted", label: "Prioridad baja" };
}

export interface Prospect {
  id: string;
  verticalId: string;
  dedupeKey: string;
  companyName: string;
  legalName: string;
  cif: string;
  address: string;
  city: string;
  province: string;
  postalCode: string;
  website: string;
  email: string;
  emailMxValid: boolean | null;
  phone: string;
  whatsapp: string;
  instagramUrl: string;
  linkedinUrl: string;
  facebookUrl: string;
  /** nota de 0 a 100 y por qué */
  score: number;
  reasons: string[];
  /** cuánto de la nota viene de cada cosa; null si la captura no lo guardó (el CSV no lo trae) */
  scoreParts: Record<ScorePart, number> | null;
  /** programa inmobiliario que usan hoy, si se detectó en su web */
  software: string;
  franchise: string;
  hasMobile: boolean;
  cms: string;
  googleRating: number | null;
  googleReviews: number | null;
  googleMapsUrl: string;
  status: ProspectStatus;
  assignedTo: string | null;
  nextActionAt: string | null;
  attempts: number;
  lastOutcome: Outcome | "";
  lastContactAt: string | null;
  discardReason: string;
  promotedLeadId: string | null;
  notes: string;
}

export interface ProspectEvent {
  id: string;
  prospectId: string;
  memberId: string | null;
  memberName: string;
  kind: "call" | "note" | "assign";
  outcome: Outcome | "";
  note: string;
  createdAt: string;
  /** cómo estaba la empresa antes de esta llamada: lo que se recupera al deshacerla */
  before?: CallState | null;
  /** si se deshizo, cuándo y quién */
  undoneAt?: string | null;
  undoneBy?: string;
}

/** Lo que cambia una llamada en la empresa (y lo que vuelve atrás al deshacerla). */
export type CallState = Pick<
  Prospect,
  "status" | "assignedTo" | "nextActionAt" | "attempts" | "lastOutcome" | "lastContactAt" | "discardReason" | "promotedLeadId"
>;

export function callState(p: Prospect): CallState {
  return {
    status: p.status,
    assignedTo: p.assignedTo,
    nextActionAt: p.nextActionAt,
    attempts: p.attempts,
    lastOutcome: p.lastOutcome,
    lastContactAt: p.lastContactAt,
    discardReason: p.discardReason,
    promotedLeadId: p.promotedLeadId,
  };
}

/** La única llamada que se puede deshacer: la última que sigue en pie. Deshacer otra dejaría el estado sin sentido. */
export function undoableCall(events: ProspectEvent[]): ProspectEvent | undefined {
  return [...events]
    .filter((e) => e.kind === "call" && e.outcome && !e.undoneAt)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
}

/**
 * Cómo queda la empresa al deshacer una llamada. Si la llamada guardó cómo estaba antes, vuelve
 * a eso; si es de antes de que se guardara, se quita el intento y vuelve a la cola de hoy.
 * La oportunidad que creó una «Interesada» deja de estar enlazada (quien deshace decide si la borra).
 */
export function undoCallPatch(event: ProspectEvent, p: Prospect, events: ProspectEvent[], now: Date): Partial<Prospect> {
  if (event.before) return { ...event.before, promotedLeadId: event.outcome === "interested" ? null : event.before.promotedLeadId };
  const previous = events
    .filter((e) => e.id !== event.id && e.kind === "call" && e.outcome && !e.undoneAt && e.createdAt < event.createdAt)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
  const closed = event.outcome === "interested" || event.outcome === "not_interested" || event.outcome === "wrong_number" || event.outcome === "do_not_contact";
  return {
    attempts: Math.max(0, p.attempts - 1),
    lastOutcome: previous?.outcome ?? "",
    lastContactAt: previous?.createdAt ?? null,
    nextActionAt: now.toISOString(),
    ...(closed ? { status: "qualified" as ProspectStatus, discardReason: "", promotedLeadId: null } : {}),
  };
}

export interface ProspectFilters {
  q?: string;
  province?: string;
  minScore?: number;
  /** "con", "sin" o el nombre de un programa */
  software?: string;
  franchise?: "si" | "no";
  mobile?: boolean;
  email?: boolean;
  state?: WorkState;
  /** id de la persona, o "none" para las que no tiene nadie */
  assignedTo?: string;
  /** solo las que siguen abiertas: sin llamar o en seguimiento */
  open?: boolean;
}

export const OUTCOMES: { value: Outcome; label: string; hint: string }[] = [
  { value: "no_answer", label: "No contesta", hint: "Se reintenta otro día" },
  { value: "callback", label: "Volver a llamar", hint: "Piden otro momento" },
  { value: "interested", label: "Interesada", hint: "Pasa a Oportunidades" },
  { value: "not_interested", label: "No interesa", hint: "Sale de la cola" },
  { value: "wrong_number", label: "Teléfono erróneo", hint: "Sale de la cola" },
  { value: "do_not_contact", label: "No contactar", hint: "No quieren más llamadas" },
];
export const OUTCOME_LABEL = Object.fromEntries(OUTCOMES.map((o) => [o.value, o.label])) as Record<Outcome, string>;

export const WORK_STATES: { value: WorkState; label: string }[] = [
  { value: "sin_llamar", label: "Sin llamar" },
  { value: "seguimiento", label: "En seguimiento" },
  { value: "interesada", label: "Interesada" },
  { value: "descartada", label: "Descartada" },
  { value: "no_contactar", label: "No contactar" },
];
export const WORK_STATE_LABEL = Object.fromEntries(WORK_STATES.map((s) => [s.value, s.label])) as Record<WorkState, string>;

/** Programas inmobiliarios que el motor de captura sabe reconocer en una web. */
export const SOFTWARE = ["Inmovilla", "Inmoweb", "Ego Real Estate", "Witei", "Ghestia", "Sooprema", "HabitatSoft"];

/** Provincias por los dos primeros dígitos del código postal (01 → Álava … 52 → Melilla). */
export const PROVINCES = [
  "Álava", "Albacete", "Alicante", "Almería", "Ávila", "Badajoz", "Baleares", "Barcelona", "Burgos", "Cáceres",
  "Cádiz", "Castellón", "Ciudad Real", "Córdoba", "A Coruña", "Cuenca", "Girona", "Granada", "Guadalajara", "Gipuzkoa",
  "Huelva", "Huesca", "Jaén", "León", "Lleida", "La Rioja", "Lugo", "Madrid", "Málaga", "Murcia",
  "Navarra", "Ourense", "Asturias", "Palencia", "Las Palmas", "Pontevedra", "Salamanca", "Santa Cruz de Tenerife", "Cantabria", "Segovia",
  "Sevilla", "Soria", "Tarragona", "Teruel", "Toledo", "Valencia", "Valladolid", "Bizkaia", "Zamora", "Zaragoza",
  "Ceuta", "Melilla",
];

export function provinceOf(postalCode: string): string {
  if (!/^\d{5}$/.test(postalCode)) return "";
  return PROVINCES[Number(postalCode.slice(0, 2)) - 1] ?? "";
}

const digits9 = (phone: string) => phone.replace(/\D/g, "").slice(-9);
export const isMobile = (phone: string) => /^[67]/.test(digits9(phone));

/* ── Leer el fichero de captura ─────────────────────────────────────────── */

/** Fila tal como la recibe la función import_prospects de la base. */
export type ImportRow = Record<string, unknown> & { dedupe_key: string; company_name: string };

const text = (v: unknown) => (typeof v === "string" ? v.trim() : v == null ? "" : String(v));

/** Una empresa del JSON de captura (camelCase) → fila para subir. null si no se puede identificar. */
export function captureToRow(c: Record<string, unknown>): ImportRow | null {
  const dedupe = text(c.dedupeKey);
  const name = text(c.companyName);
  if (!dedupe || !name) return null;
  return {
    dedupe_key: dedupe,
    osm_id: text(c.osmId) || null,
    company_name: name,
    legal_name: text(c.legalName),
    cif: text(c.cif),
    address: text(c.address),
    city: text(c.city),
    province: text(c.province),
    postal_code: text(c.postalCode),
    country: text(c.country) || "ES",
    lat: typeof c.lat === "number" ? c.lat : null,
    lng: typeof c.lng === "number" ? c.lng : null,
    website: text(c.website),
    email: text(c.email),
    email_mx_valid: typeof c.emailMxValid === "boolean" ? c.emailMxValid : null,
    additional_emails: Array.isArray(c.additionalEmails) ? c.additionalEmails : [],
    phone: text(c.phone),
    whatsapp: text(c.whatsapp),
    additional_phones: Array.isArray(c.additionalPhones) ? c.additionalPhones : [],
    instagram_url: text(c.instagramUrl),
    linkedin_url: text(c.linkedinUrl),
    facebook_url: text(c.facebookUrl),
    other_socials: c.otherSocials && typeof c.otherSocials === "object" ? c.otherSocials : {},
    tech_signals: c.techSignals && typeof c.techSignals === "object" ? c.techSignals : {},
    contacts: Array.isArray(c.contacts) ? c.contacts : [],
    sources: Array.isArray(c.sources) ? c.sources : [],
    score: Number(c.score) || 0,
    score_breakdown: c.scoreBreakdown && typeof c.scoreBreakdown === "object" ? c.scoreBreakdown : {},
    status: text(c.status) || "raw",
  };
}

/** CSV con «;» y comillas dobles, como lo exporta el motor de captura. */
function parseCsv(source: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  const s = source.replace(/^\uFEFF/, "");
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (quoted) {
      if (ch === '"' && s[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ";") {
      row.push(cell);
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && s[i + 1] === "\n") i++;
      row.push(cell);
      cell = "";
      if (row.some((c) => c !== "")) rows.push(row);
      row = [];
    } else cell += ch;
  }
  row.push(cell);
  if (row.some((c) => c !== "")) rows.push(row);
  return rows;
}

function dedupeKeyOf(website: string, phone: string, name: string, postalCode: string): string {
  const host = website
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .split(/[/?#]/)[0];
  if (host.includes(".")) return `domain:${host}`;
  const digits = digits9(phone);
  if (digits.length === 9) return `phone:${digits}`;
  const slug = fold(name).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return slug ? `name:${slug}|${postalCode}` : "";
}

function csvToRow(get: (header: string) => string): ImportRow | null {
  const name = get("Empresa");
  const website = get("Web");
  const phone = get("Teléfono");
  const postalCode = get("CP");
  const dedupe = dedupeKeyOf(website, phone, name, postalCode);
  if (!name || !dedupe) return null;
  const software = get("Software Inmobiliario")
    .split("/")
    .map((s) => s.trim())
    .filter(Boolean);
  const franchise = get("Franquicia");
  const rating = Number(get("Rating Google").replace(",", "."));
  const reviews = Number(get("Reseñas Google"));
  const tech: Record<string, unknown> = {};
  if (get("CMS")) tech.cms = get("CMS");
  if (software.length) tech.realEstateSoftware = software;
  if (franchise && franchise !== "No") {
    tech.isFranchise = true;
    tech.franchiseName = franchise;
  }
  if (rating > 0) tech.googleRating = rating;
  if (reviews > 0) tech.googleReviews = reviews;
  const mx = get("Email MX Válido");
  return {
    dedupe_key: dedupe,
    osm_id: null,
    company_name: name,
    legal_name: get("Razón Social"),
    cif: get("CIF"),
    address: get("Dirección"),
    city: get("Ciudad"),
    province: get("Provincia"),
    postal_code: postalCode,
    country: "ES",
    lat: null,
    lng: null,
    website,
    email: get("Email"),
    email_mx_valid: mx === "Sí" ? true : mx === "No" ? false : null,
    additional_emails: [],
    phone,
    whatsapp: get("WhatsApp"),
    additional_phones: [],
    instagram_url: get("Instagram"),
    linkedin_url: get("LinkedIn"),
    facebook_url: get("Facebook"),
    other_socials: {},
    tech_signals: tech,
    contacts: [],
    sources: [],
    score: Number(get("Score")) || 0,
    score_breakdown: {},
    status: "enriched",
  };
}

/**
 * Lee el fichero que exporta el motor de captura (JSON o CSV) y devuelve las filas
 * que se pueden subir, a qué vertical pertenecen y cuántas se han saltado.
 */
export function parseCapture(source: string, filename: string): { rows: ImportRow[]; vertical: string; skipped: number } {
  const fromName = /prospects-([a-z_]+)\./.exec(filename)?.[1] ?? "inmobiliarias";
  const rows: ImportRow[] = [];
  let skipped = 0;
  let vertical = fromName;
  if (source.trimStart().startsWith("[")) {
    const list = JSON.parse(source) as Record<string, unknown>[];
    const declared = text(list[0]?.verticalId).replace(/^vertical-/, "").replace(/-/g, "_");
    if (declared) vertical = declared;
    for (const item of list) {
      const row = captureToRow(item);
      if (row) rows.push(row);
      else skipped++;
    }
  } else {
    const [header, ...lines] = parseCsv(source);
    const at = new Map((header ?? []).map((h, i) => [h.trim(), i]));
    for (const line of lines) {
      const row = csvToRow((h) => (line[at.get(h) ?? -1] ?? "").trim());
      if (row) rows.push(row);
      else skipped++;
    }
  }
  return { rows, vertical, skipped };
}

/* ── De la base a la app ────────────────────────────────────────────────── */

const obj = (v: unknown): Record<string, unknown> => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);

export function rowToProspect(r: Record<string, unknown>): Prospect {
  const tech = obj(r.tech_signals);
  const breakdown = obj(r.score_breakdown);
  const reasons = breakdown.reasons;
  const parts = SCORE_PARTS.map((part) => num(breakdown[part.key]));
  return {
    id: text(r.id),
    verticalId: text(r.vertical_id),
    dedupeKey: text(r.dedupe_key),
    companyName: text(r.company_name),
    legalName: text(r.legal_name),
    cif: text(r.cif),
    address: text(r.address),
    city: text(r.city),
    province: text(r.province),
    postalCode: text(r.postal_code),
    website: text(r.website),
    email: text(r.email),
    emailMxValid: typeof r.email_mx_valid === "boolean" ? r.email_mx_valid : null,
    phone: text(r.phone),
    whatsapp: text(r.whatsapp),
    instagramUrl: text(r.instagram_url),
    linkedinUrl: text(r.linkedin_url),
    facebookUrl: text(r.facebook_url),
    score: Number(r.score) || 0,
    reasons: Array.isArray(reasons) ? reasons.map(String) : [],
    scoreParts: parts.every((v) => v !== null)
      ? (Object.fromEntries(SCORE_PARTS.map((part, i) => [part.key, parts[i]])) as Record<ScorePart, number>)
      : null,
    software:
      text(r.software) ||
      (Array.isArray(tech.realEstateSoftware)
        ? tech.realEstateSoftware.map(String).join(", ")
        : ""),
    franchise: text(r.franchise),
    hasMobile: r.has_mobile === true,
    cms: text(tech.cms),
    googleRating: num(tech.googleRating),
    googleReviews: num(tech.googleReviews),
    googleMapsUrl: text(tech.googleMapsUrl),
    status: (text(r.status) || "raw") as ProspectStatus,
    assignedTo: text(r.assigned_to) || null,
    nextActionAt: text(r.next_action_at) || null,
    attempts: Number(r.attempts) || 0,
    lastOutcome: text(r.last_outcome) as Outcome | "",
    lastContactAt: text(r.last_contact_at) || null,
    discardReason: text(r.discard_reason),
    promotedLeadId: text(r.promoted_lead_id) || null,
    notes: text(r.notes),
  };
}

/** Lo mismo que hace el disparador de la base, para trabajar sin ella: fila subida → prospecto. */
export function importRowToProspect(row: ImportRow, id: string, verticalId: string): Prospect {
  const tech = obj(row.tech_signals);
  const software = Array.isArray(tech.realEstateSoftware) ? tech.realEstateSoftware.map(String).join(", ") : "";
  const postalCode = text(row.postal_code);
  return rowToProspect({
    ...row,
    id,
    vertical_id: verticalId,
    province: provinceOf(postalCode) || row.province,
    software,
    franchise: tech.isFranchise === true ? text(tech.franchiseName) || "Franquicia" : "",
    has_mobile: isMobile(text(row.phone)) || text(row.whatsapp) !== "",
  });
}

/** Campos de trabajo que la app escribe en la base, con su nombre de columna. */
export function patchToRow(patch: Partial<Prospect>): Record<string, unknown> {
  const map: [keyof Prospect, string][] = [
    ["status", "status"],
    ["assignedTo", "assigned_to"],
    ["nextActionAt", "next_action_at"],
    ["attempts", "attempts"],
    ["lastOutcome", "last_outcome"],
    ["lastContactAt", "last_contact_at"],
    ["discardReason", "discard_reason"],
    ["promotedLeadId", "promoted_lead_id"],
    ["notes", "notes"],
    ["companyName", "company_name"],
    ["legalName", "legal_name"],
    ["cif", "cif"],
    ["phone", "phone"],
    ["whatsapp", "whatsapp"],
    ["hasMobile", "has_mobile"],
    ["email", "email"],
    ["website", "website"],
    ["address", "address"],
    ["city", "city"],
    ["province", "province"],
    ["postalCode", "postal_code"],
    ["software", "software"],
    ["franchise", "franchise"],
  ];
  const row: Record<string, unknown> = {};
  for (const [key, column] of map) if (key in patch) row[column] = patch[key];
  return row;
}

/** La foto de antes de una llamada, tal y como se guarda en la base (mismas columnas que la empresa). */
export function callStateToRow(c: CallState): Record<string, unknown> {
  return patchToRow(c);
}
export function rowToCallState(r: unknown): CallState | null {
  if (!r || typeof r !== "object") return null;
  const o = r as Record<string, unknown>;
  const str = (v: unknown) => (typeof v === "string" && v ? v : null);
  return {
    status: (str(o.status) ?? "qualified") as ProspectStatus,
    assignedTo: str(o.assigned_to),
    nextActionAt: str(o.next_action_at),
    attempts: Number(o.attempts) || 0,
    lastOutcome: (str(o.last_outcome) ?? "") as Outcome | "",
    lastContactAt: str(o.last_contact_at),
    discardReason: typeof o.discard_reason === "string" ? o.discard_reason : "",
    promotedLeadId: str(o.promoted_lead_id),
  };
}

/* ── Trabajo: estados, llamadas y cola ──────────────────────────────────── */

export function workState(p: Pick<Prospect, "status" | "attempts">): WorkState {
  if (p.status === "do_not_contact") return "no_contactar";
  if (p.status === "discarded") return "descartada";
  if (p.status === "promoted") return "interesada";
  return p.attempts > 0 ? "seguimiento" : "sin_llamar";
}
export const isOpen = (p: Pick<Prospect, "status" | "attempts">) => {
  const state = workState(p);
  return state === "sin_llamar" || state === "seguimiento";
};

/** El siguiente día laborable (o el n-ésimo), a una hora de oficina. */
export function nextBusinessDay(from: Date, days = 1, hour = 10): Date {
  const d = new Date(from);
  d.setHours(hour, 0, 0, 0);
  let left = days;
  while (left > 0) {
    d.setDate(d.getDate() + 1);
    if (d.getDay() !== 0 && d.getDay() !== 6) left--;
  }
  return d;
}

/**
 * Qué cambia en la empresa tras una llamada y qué se apunta en su historial.
 * No contesta: se reintenta al día siguiente y, desde el tercer intento, cada tres días.
 */
export function applyOutcome(
  p: Prospect,
  outcome: Outcome,
  ctx: { now: Date; memberId: string; memberName: string; callbackAt?: string; note?: string }
): { patch: Partial<Prospect>; event: Omit<ProspectEvent, "id"> } {
  const note = (ctx.note ?? "").trim();
  const patch: Partial<Prospect> = {
    attempts: p.attempts + 1,
    lastOutcome: outcome,
    lastContactAt: ctx.now.toISOString(),
  };
  // Quien llama a una empresa que no era de nadie se la queda: así el seguimiento le llega a su cola.
  if (!p.assignedTo) patch.assignedTo = ctx.memberId;
  if (outcome === "no_answer") {
    patch.nextActionAt = nextBusinessDay(ctx.now, patch.attempts! >= 3 ? 3 : 1).toISOString();
  } else if (outcome === "callback") {
    if (!ctx.callbackAt) throw new Error("Hace falta decir cuándo volver a llamar");
    patch.nextActionAt = new Date(ctx.callbackAt).toISOString();
  } else {
    patch.nextActionAt = null;
    patch.status = outcome === "interested" ? "promoted" : outcome === "do_not_contact" ? "do_not_contact" : "discarded";
    if (outcome === "not_interested") patch.discardReason = note;
    if (outcome === "wrong_number") patch.discardReason = "Teléfono erróneo";
  }
  return {
    patch,
    event: {
      prospectId: p.id,
      memberId: ctx.memberId,
      memberName: ctx.memberName,
      kind: "call",
      outcome,
      note,
      createdAt: ctx.now.toISOString(),
      before: callState(p),
    },
  };
}

export function endOfDay(now: Date): Date {
  const d = new Date(now);
  d.setHours(23, 59, 59, 999);
  return d;
}

/** ¿Le toca hoy a esta persona? Lo suyo, abierto, y sin fecha o con fecha de hoy o anterior. */
export function inQueue(p: Prospect, memberId: string, now: Date): boolean {
  if (p.assignedTo !== memberId || !isOpen(p)) return false;
  return !p.nextActionAt || new Date(p.nextActionAt) <= endOfDay(now);
}

/** Primero lo que tiene hora (rellamadas), por orden; después lo nuevo, de más a menos nota. */
export function sortQueue(list: Prospect[]): Prospect[] {
  return [...list].sort((a, b) => {
    if (a.nextActionAt && b.nextActionAt) return a.nextActionAt.localeCompare(b.nextActionAt);
    if (a.nextActionAt || b.nextActionAt) return a.nextActionAt ? -1 : 1;
    return b.score - a.score || a.companyName.localeCompare(b.companyName);
  });
}

export function matches(p: Prospect, f: ProspectFilters): boolean {
  if (f.q) {
    const q = fold(f.q.trim());
    if (q && !fold(`${p.companyName} ${p.city} ${p.province}`).includes(q)) return false;
  }
  if (f.province && p.province !== f.province) return false;
  if (f.minScore && p.score < f.minScore) return false;
  if (f.software === "con" && !p.software) return false;
  if (f.software === "sin" && p.software) return false;
  if (f.software && f.software !== "con" && f.software !== "sin" && !fold(p.software).includes(fold(f.software))) return false;
  if (f.franchise === "si" && !p.franchise) return false;
  if (f.franchise === "no" && p.franchise) return false;
  if (f.mobile && !p.hasMobile) return false;
  if (f.email && !p.email) return false;
  if (f.state && workState(p) !== f.state) return false;
  if (f.open && !isOpen(p)) return false;
  if (f.assignedTo === "none" && p.assignedTo) return false;
  if (f.assignedTo && f.assignedTo !== "none" && p.assignedTo !== f.assignedTo) return false;
  return true;
}

export const hasFilters = (f: ProspectFilters) => Object.values(f).some((v) => v !== undefined && v !== "" && v !== false);

/** Dos selecciones de filtros son la misma si coinciden en todo lo que no está vacío. */
export function sameFilters(a: ProspectFilters, b: ProspectFilters): boolean {
  const clean = (f: ProspectFilters) =>
    JSON.stringify(Object.entries(f).filter(([, v]) => v !== undefined && v !== "" && v !== false).sort(([x], [y]) => x.localeCompare(y)));
  return clean(a) === clean(b);
}

/* ── Textos y ayudas de la llamada ──────────────────────────────────────── */

/** Los datos vienen de webs ajenas: un enlace solo se enseña si es http(s). */
export function safeUrl(url: string): string {
  const u = url.trim();
  if (!u) return "";
  if (/^https?:\/\//i.test(u)) return u;
  return /^[a-z][a-z0-9+.-]*:/i.test(u) ? "" : `https://${u}`;
}
export function telUrl(phone: string): string {
  const n = phone.replace(/[^\d+]/g, "");
  return n ? `tel:${n}` : "";
}
/** WhatsApp llega como enlace o como número; sin prefijo se entiende que es de España. */
export function whatsappUrl(whatsapp: string): string {
  const w = whatsapp.trim();
  if (/^https?:\/\//i.test(w)) return w;
  const n = w.replace(/\D/g, "");
  if (!/^[\d\s+().-]+$/.test(w) || n.length < 9) return "";
  return `https://wa.me/${n.length === 9 ? `34${n}` : n}`;
}

const sameDay = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
const clock = (d: Date) => `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
const shortDay = (d: Date) =>
  new Intl.DateTimeFormat("es-ES", { weekday: "short", day: "numeric", month: "short" }).format(d).replace(",", "").replace(/\./g, "");

/** Cuándo toca: «hoy a las 16:30», «mañana a las 10:00», «el mié 9 dic a las 10:00» o, si ya pasó, «desde el mar 1 dic». */
export function whenLabel(iso: string, now: Date): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  if (sameDay(d, now)) return `hoy a las ${clock(d)}`;
  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);
  if (sameDay(d, tomorrow)) return `mañana a las ${clock(d)}`;
  if (d < now) return `desde el ${shortDay(d)}`;
  return `el ${shortDay(d)} a las ${clock(d)}`;
}

/** Momentos habituales para «volver a llamar», sin proponer nada que ya haya pasado ni fines de semana. */
export function callbackOptions(now: Date): { label: string; at: string }[] {
  const options: { label: string; at: string }[] = [];
  const workday = now.getDay() !== 0 && now.getDay() !== 6;
  if (workday && now.getHours() < 16) {
    const today = new Date(now);
    today.setHours(17, 0, 0, 0);
    options.push({ label: "Esta tarde", at: today.toISOString() });
  }
  const next = nextBusinessDay(now, 1, 10);
  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);
  const day = sameDay(next, tomorrow) ? "Mañana" : `El ${new Intl.DateTimeFormat("es-ES", { weekday: "long" }).format(next)}`;
  options.push({ label: `${day} por la mañana`, at: next.toISOString() });
  options.push({ label: `${day} por la tarde`, at: nextBusinessDay(now, 1, 17).toISOString() });
  options.push({ label: "En una semana", at: nextBusinessDay(now, 5, 10).toISOString() });
  return options;
}

/** Con qué abrir la llamada, según lo que se sabe de la empresa. Preguntas, no promesas. */
export function talkingPoints(p: Pick<Prospect, "software" | "franchise" | "website" | "googleReviews">): string[] {
  const pricing = lookupSoftwarePricing(p.software);
  const points = [
    p.software
      ? pricing.length > 0
        ? `Usan ${p.software} (${pricing[0].shortHint}): pregunta qué echan de menos y si pagan extras.`
        : `Usan ${p.software}: pregunta qué echan de menos y qué les cuesta al mes.`
      : "No se les ve programa inmobiliario en la web: pregunta cómo llevan hoy los inmuebles y los contactos.",
  ];
  if (p.franchise) points.push(`Son de ${p.franchise}: el programa puede venir de la central; pregunta quién decide.`);
  if (!p.website) points.push("No tienen web propia: pregunta dónde publican los inmuebles.");
  points.push("Objetivo de la llamada: dejar agendada una demo.");
  return points;
}

export interface CallSummary {
  memberId: string | null;
  memberName: string;
  /** llamadas hechas */
  calls: number;
  /** llamadas en las que se habló con alguien */
  talked: number;
  interested: number;
  callbacks: number;
  discarded: number;
}

/** Medición por persona a partir de los recuentos por resultado. De más a menos llamadas. */
export function summarizeCalls(stats: { memberId: string | null; memberName: string; outcome: Outcome; total: number }[]): CallSummary[] {
  const byMember = new Map<string, CallSummary>();
  for (const s of stats) {
    const key = s.memberId ?? s.memberName;
    const row = byMember.get(key) ?? { memberId: s.memberId, memberName: s.memberName, calls: 0, talked: 0, interested: 0, callbacks: 0, discarded: 0 };
    row.calls += s.total;
    if (s.outcome !== "no_answer" && s.outcome !== "wrong_number") row.talked += s.total;
    if (s.outcome === "interested") row.interested += s.total;
    if (s.outcome === "callback") row.callbacks += s.total;
    if (s.outcome === "not_interested" || s.outcome === "wrong_number" || s.outcome === "do_not_contact") row.discarded += s.total;
    byMember.set(key, row);
  }
  return [...byMember.values()].sort((a, b) => b.calls - a.calls || a.memberName.localeCompare(b.memberName));
}

/** La oportunidad que nace cuando una empresa dice que le interesa. */
export function leadFromProspect(
  p: Prospect,
  ctx: { ownerId: string; divisionId: string; today: string }
): Omit<Lead, "id" | "createdAt"> {
  const notes = [
    `Viene de Prospección, con nota ${p.score}.`,
    p.software ? `Programa que usan hoy: ${p.software}.` : "",
    p.franchise ? `Franquicia: ${p.franchise}.` : "",
    p.website ? `Web: ${p.website}` : "",
    p.notes,
  ]
    .filter(Boolean)
    .join("\n");
  return {
    divisionId: ctx.divisionId,
    title: "CRM inmobiliario",
    companyName: p.companyName,
    contactName: "",
    email: p.email,
    phone: p.phone,
    serviceType: "crm_producto",
    stage: "contactado",
    estimatedValue: 0,
    source: "Prospección",
    ownerId: ctx.ownerId,
    nextFollowUp: ctx.today,
    nextAction: "Agendar la demo",
    notes,
  };
}
