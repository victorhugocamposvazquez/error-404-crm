// Empresas: cómo se relaciona una empresa con sus oportunidades.
// El enlace es el identificador (`lead.clientId`). El nombre queda como red para las
// oportunidades anteriores al enlace y para no dar de alta la misma empresa dos veces.

import { fold } from "@/lib/chat";

/** El nombre de una empresa reducido a lo que la identifica: sin mayúsculas, acentos ni forma jurídica. */
export function companyKey(name: string): string {
  return fold(name)
    .replace(/[.,]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\s+(s\s?l\s?u|s\s?l\s?l|s\s?l|s\s?a\s?u|s\s?a|s\s?c|c\s?b)$/, "")
    .trim();
}

export function sameCompany(a: string, b: string): boolean {
  const key = companyKey(a);
  return key !== "" && key === companyKey(b);
}

type ClientRef = { id: string; divisionId: string; companyName: string };
type LeadRef = { clientId?: string; divisionId: string; companyName: string };

/** Las oportunidades de una empresa: las enlazadas y, de las que no tienen enlace, las del mismo nombre. */
export function leadsOfClient<L extends LeadRef>(client: ClientRef, leads: L[]): L[] {
  return leads.filter((l) => (l.clientId ? l.clientId === client.id : sameCompany(l.companyName, client.companyName)));
}

/** La empresa a la que pertenece una oportunidad, si ya existe: la enlazada o la del mismo nombre en su división. */
export function clientForLead<C extends ClientRef>(lead: LeadRef, clients: C[]): C | undefined {
  if (lead.clientId) return clients.find((c) => c.id === lead.clientId);
  return clients.find((c) => c.divisionId === lead.divisionId && sameCompany(c.companyName, lead.companyName));
}
