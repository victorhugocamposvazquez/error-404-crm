// Prospectos y agencias captadas para la vista unificada de Empresas.
// Si existe /data/prospects-inmobiliarias.json (captura masiva local), se carga automáticamente y se combina con la muestra inicial.

export interface ProspectAgency {
  id: string;
  companyName: string;
  city: string;
  province?: string;
  sector: string;
  phone: string;
  email: string;
  website: string;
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
    source: "Directorio ES",
  },
];

type RawProspect = {
  id?: string;
  name?: string;
  companyName?: string;
  city?: string;
  province?: string;
  sector?: string;
  vertical?: string;
  phone?: string;
  email?: string;
  website?: string;
  source?: string;
};

export async function loadCapturedProspects(): Promise<ProspectAgency[]> {
  try {
    const res = await fetch("/data/prospects-inmobiliarias.json", { cache: "no-store" });
    if (!res.ok) return INITIAL_PROSPECTS;
    const raw = (await res.json()) as RawProspect[] | { prospects?: RawProspect[] };
    const list = Array.isArray(raw) ? raw : Array.isArray(raw?.prospects) ? raw.prospects : [];
    if (list.length === 0) return INITIAL_PROSPECTS;
    return list.slice(0, 250).map((item, idx) => ({
      id: item.id || `pros-ext-${idx}`,
      companyName: item.companyName || item.name || "Agencia sin nombre",
      city: item.city || item.province || "España",
      province: item.province,
      sector: item.sector || item.vertical || "Inmobiliaria",
      phone: item.phone || "",
      email: item.email || "",
      website: item.website || "",
      source: item.source || "Captura ES",
    }));
  } catch {
    return INITIAL_PROSPECTS;
  }
}
