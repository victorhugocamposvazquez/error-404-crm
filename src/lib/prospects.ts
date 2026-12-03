// Prospectos y agencias captadas para la vista unificada de Empresas.
// Con Supabase consulta `public.prospects` con paginación real en servidor (21.620+ agencias).
// En modo local sin Supabase usa la muestra inicial.

import type { SupabaseClient } from "@supabase/supabase-js";

export interface ProspectAgency {
  id: string;
  companyName: string;
  legalName?: string;
  cif?: string;
  address?: string;
  postalCode?: string;
  city: string;
  province?: string;
  lat?: number;
  lng?: number;
  sector: string;
  phone: string;
  whatsapp?: string;
  email: string;
  emailMxValid?: boolean;
  website: string;
  instagramUrl?: string;
  linkedinUrl?: string;
  facebookUrl?: string;
  score?: number;
  status?: string;
  cms?: string;
  realEstateSoftware?: string[];
  isFranchise?: boolean;
  franchiseName?: string;
  googleRating?: number;
  googleReviews?: number;
  googleMapsUrl?: string;
  reasons?: string[];
  notes?: string;
  source: string;
}

export const INITIAL_PROSPECTS: ProspectAgency[] = [
  {
    id: "pros-1",
    companyName: "Inmobiliaria Sol y Mar Valencia",
    city: "Valencia",
    province: "Valencia",
    sector: "Inmobiliaria",
    phone: "+34 963 410 228",
    email: "info@solymarvalencia.es",
    website: "https://solymarvalencia.es",
    score: 84,
    source: "Captura ES",
  },
  {
    id: "pros-2",
    companyName: "Fincas Eixample BCN",
    city: "Barcelona",
    province: "Barcelona",
    sector: "Inmobiliaria",
    phone: "+34 932 185 440",
    email: "contacto@fincaseixample.com",
    website: "https://fincaseixample.com",
    score: 81,
    source: "Captura ES",
  },
  {
    id: "pros-3",
    companyName: "Casas del Sur Marbella",
    city: "Marbella",
    province: "Málaga",
    sector: "Inmobiliaria",
    phone: "+34 952 771 903",
    email: "ventas@casasdelsur.es",
    website: "https://casasdelsur.es",
    score: 79,
    source: "Captura ES",
  },
  {
    id: "pros-4",
    companyName: "Grupo Hábitat Chamberí",
    city: "Madrid",
    province: "Madrid",
    sector: "Inmobiliaria",
    phone: "+34 914 480 612",
    email: "hola@habitatchamberi.es",
    website: "https://habitatchamberi.es",
    score: 77,
    source: "Captura ES",
  },
  {
    id: "pros-5",
    companyName: "Norte Propiedades Bilbao",
    city: "Bilbao",
    province: "Vizcaya",
    sector: "Inmobiliaria",
    phone: "+34 944 231 509",
    email: "info@nortepropiedades.es",
    website: "https://nortepropiedades.es",
    score: 75,
    source: "Captura ES",
  },
  {
    id: "pros-6",
    companyName: "Clínica Estética Mirador",
    city: "Sevilla",
    province: "Sevilla",
    sector: "Salud & Clínicas",
    phone: "+34 954 118 320",
    email: "direccion@clinicamirador.es",
    website: "https://clinicamirador.es",
    score: 72,
    source: "Directorio ES",
  },
];

export function getWhatsAppLink(p: Pick<ProspectAgency, "whatsapp" | "phone">): string {
  if (p.whatsapp) {
    if (p.whatsapp.startsWith("http")) return p.whatsapp;
    const digits = p.whatsapp.replace(/\D/g, "");
    if (digits.length >= 9) return `https://wa.me/${digits}`;
  }
  const raw = (p.phone || "").replace(/\D/g, "");
  const es9 =
    raw.length === 11 && raw.startsWith("34")
      ? raw.slice(2)
      : raw.length === 9
      ? raw
      : "";
  if (es9 && /^[67]/.test(es9)) {
    return `https://wa.me/34${es9}`;
  }
  return "";
}

type DbRow = Record<string, unknown>;

function mapDbProspect(r: DbRow): ProspectAgency {
  const tech = (r.tech_signals && typeof r.tech_signals === "object"
    ? r.tech_signals
    : {}) as Record<string, unknown>;
  const breakdown = (r.score_breakdown && typeof r.score_breakdown === "object"
    ? r.score_breakdown
    : {}) as Record<string, unknown>;

  return {
    id: String(r.id),
    companyName: String(r.company_name || "Empresa sin nombre"),
    legalName: r.legal_name ? String(r.legal_name) : undefined,
    cif: r.cif ? String(r.cif) : undefined,
    address: r.address ? String(r.address) : undefined,
    postalCode: r.postal_code ? String(r.postal_code) : undefined,
    city: String(r.city || r.province || "España"),
    province: r.province ? String(r.province) : undefined,
    lat: typeof r.lat === "number" ? r.lat : undefined,
    lng: typeof r.lng === "number" ? r.lng : undefined,
    sector: "Inmobiliaria",
    phone: String(r.phone || ""),
    whatsapp: r.whatsapp ? String(r.whatsapp) : undefined,
    email: String(r.email || ""),
    emailMxValid: typeof r.email_mx_valid === "boolean" ? r.email_mx_valid : undefined,
    website: String(r.website || ""),
    instagramUrl: r.instagram_url ? String(r.instagram_url) : undefined,
    linkedinUrl: r.linkedin_url ? String(r.linkedin_url) : undefined,
    facebookUrl: r.facebook_url ? String(r.facebook_url) : undefined,
    score: typeof r.score === "number" ? r.score : Number(r.score ?? 0),
    status: r.status ? String(r.status) : undefined,
    cms: typeof tech.cms === "string" ? tech.cms : undefined,
    realEstateSoftware: Array.isArray(tech.realEstateSoftware)
      ? (tech.realEstateSoftware as string[])
      : undefined,
    isFranchise: typeof tech.isFranchise === "boolean" ? tech.isFranchise : undefined,
    franchiseName:
      typeof tech.franchiseName === "string" ? tech.franchiseName : undefined,
    googleRating:
      typeof tech.googleRating === "number" ? tech.googleRating : undefined,
    googleReviews:
      typeof tech.googleReviews === "number" ? tech.googleReviews : undefined,
    googleMapsUrl:
      typeof tech.googleMapsUrl === "string" ? tech.googleMapsUrl : undefined,
    reasons: Array.isArray(breakdown.reasons)
      ? (breakdown.reasons as string[])
      : undefined,
    notes: r.notes ? String(r.notes) : undefined,
    source: "Prospección · Inmobiliarias",
  };
}

export async function fetchProspectsPage(params: {
  client: SupabaseClient | null;
  workspaceId: string | null;
  page: number;
  pageSize: number;
  query: string;
}): Promise<{ items: ProspectAgency[]; total: number }> {
  const { client, workspaceId, page, pageSize, query } = params;
  const q = query.trim();

  if (client && workspaceId) {
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    let req = client
      .from("prospects")
      .select(
        "id, company_name, legal_name, cif, address, postal_code, city, province, lat, lng, phone, whatsapp, email, email_mx_valid, website, instagram_url, linkedin_url, facebook_url, score, status, tech_signals, score_breakdown, notes",
        { count: "exact" }
      )
      .eq("workspace_id", workspaceId)
      .in("status", ["raw", "enriching", "enriched", "qualified"]);

    if (q) {
      const safe = q.replace(/[,%()]/g, " ").trim();
      if (safe) {
        req = req.or(
          `company_name.ilike.%${safe}%,city.ilike.%${safe}%,province.ilike.%${safe}%,phone.ilike.%${safe}%,email.ilike.%${safe}%,cif.ilike.%${safe}%`
        );
      }
    }

    const { data, count, error } = await req
      .order("score", { ascending: false })
      .order("id", { ascending: true })
      .range(from, to);

    if (!error && Array.isArray(data)) {
      return {
        items: data.map((r) => mapDbProspect(r as DbRow)),
        total: count ?? data.length,
      };
    }
  }

  // Fallback modo local
  const lower = q.toLowerCase();
  const filtered = INITIAL_PROSPECTS.filter(
    (p) =>
      !lower ||
      `${p.companyName} ${p.city} ${p.sector} ${p.phone} ${p.email}`
        .toLowerCase()
        .includes(lower)
  );
  const from = (page - 1) * pageSize;
  return {
    items: filtered.slice(from, from + pageSize),
    total: filtered.length,
  };
}

export async function markProspectStatus(
  client: SupabaseClient | null,
  workspaceId: string | null,
  prospectId: string,
  status: "promoted" | "discarded" | "do_not_contact"
): Promise<void> {
  if (!client || !workspaceId) return;
  await client
    .from("prospects")
    .update({ status })
    .eq("workspace_id", workspaceId)
    .eq("id", prospectId);
}
