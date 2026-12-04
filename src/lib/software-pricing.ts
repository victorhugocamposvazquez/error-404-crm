// Referencia de precios públicos y cuota inicial (alta/setup) de los principales
// softwares inmobiliarios detectados en España, para apoyar la llamada comercial.

export interface SoftwarePricingInfo {
  name: string;
  plans: string;
  setupFee: string;
  hasSetupFee: "no" | "si" | "variable";
  model: string;
  shortHint: string;
}

export const REAL_ESTATE_SOFTWARE_PRICING: Record<string, SoftwarePricingInfo> = {
  inmovilla: {
    name: "Inmovilla",
    plans: "Full Edition: 79 €/mes o 790 €/año (+IVA, hasta 7 usuarios, inmuebles ilimitados)",
    setupFee: "No fija / según campaña (bonificada a menudo en anual; migraciones complejas aparte)",
    hasSetupFee: "variable",
    model: "Tarifa plana por agencia (propiedad de idealista)",
    shortHint: "~79 €/mes (790 €/año) · cuota inicial variable",
  },
  inmoweb: {
    name: "Inmoweb",
    plans: "Starter ~36 €/mes · Evolution/Pyme ~59 €/mes · Enterprise ~79 €/mes (-20% anual)",
    setupFee: "No (0 € alta estándar y sin permanencia; extras y oficinas aparte)",
    hasSetupFee: "no",
    model: "Suscripción escalonada + módulos a la carta",
    shortHint: "~36–79 €/mes · sin cuota inicial ni permanencia",
  },
  "ego real estate": {
    name: "Ego Real Estate",
    plans: "Base (1.000 inm.) · Start (5.000 inm.) · Pro (ilimitados) — bajo presupuesto",
    setupFee: "Sí (habitual cuota de alta / onboarding + adaptación web)",
    hasSetupFee: "si",
    model: "Cotización a medida (agencias medianas y grandes)",
    shortHint: "bajo presupuesto · cuota inicial de alta/setup habitual",
  },
  witei: {
    name: "Witei",
    plans: "Modular: Basic 0 € · Contactos ~25 €/mes + Inmuebles ~25 €/mes + Web ~19–29 €/mes (~50–69 €/mes típico)",
    setupFee: "No (0 € cuota inicial y sin permanencia)",
    hasSetupFee: "no",
    model: "Modular por herramientas activadas",
    shortHint: "~50–69 €/mes típico · 0 € cuota inicial",
  },
  ghestia: {
    name: "Ghestia",
    plans: "Condiciones colegiales / bonificado para colegiados API",
    setupFee: "No / mínima (acceso vinculado a colegiación API)",
    hasSetupFee: "no",
    model: "Entorno colegial (API Catalunya / asociados)",
    shortHint: "tarifa colegial API · sin cuota inicial",
  },
  habitatsoft: {
    name: "HabitatSoft",
    plans: "Basic (con pisos.com) · Pyme desde ~31 €/mes · Pro desde ~59 €/mes",
    setupFee: "Variable según pack de publicación contratado con pisos.com",
    hasSetupFee: "variable",
    model: "Vinculado a paquetes de visibilidad en pisos.com",
    shortHint: "desde ~31–59 €/mes · alta ligada a pisos.com",
  },
  sooprema: {
    name: "Sooprema",
    plans: "Horquilla ~35–80 €/mes según cartera y agentes (14 días de prueba)",
    setupFee: "No (sin cuota de alta elevada ni permanencia)",
    hasSetupFee: "no",
    model: "Cuota mensual flexible + web",
    shortHint: "~35–80 €/mes · sin cuota inicial",
  },
  "idealista tools": {
    name: "Idealista Tools",
    plans: "Integrado en contrato profesional de anuncios con idealista (tarifa a medida)",
    setupFee: "Incluido en el acuerdo comercial con idealista",
    hasSetupFee: "variable",
    model: "Acoplado a visibilidad en portal idealista",
    shortHint: "acoplado al contrato de anuncios en idealista",
  },
};

export function lookupSoftwarePricing(softwareList: string): SoftwarePricingInfo[] {
  if (!softwareList) return [];
  const names = softwareList
    .split(/[,/|]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const found: SoftwarePricingInfo[] = [];
  const seen = new Set<string>();
  for (const raw of names) {
    const key = raw.toLowerCase();
    const match =
      REAL_ESTATE_SOFTWARE_PRICING[key] ??
      Object.entries(REAL_ESTATE_SOFTWARE_PRICING).find(([k]) =>
        key.includes(k)
      )?.[1];
    if (match && !seen.has(match.name)) {
      seen.add(match.name);
      found.push(match);
    }
  }
  return found;
}
