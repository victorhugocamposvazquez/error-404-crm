// Una empresa y sus oportunidades se enlazan por identificador; el nombre solo sirve
// para las que venían de antes y para no crear la misma empresa dos veces.
import assert from "node:assert/strict";
import { test } from "node:test";
import { clientForLead, companyKey, leadsOfClient, sameCompany } from "./companies";

const client = (over: Record<string, unknown> = {}) => ({ id: "c1", divisionId: "d1", companyName: "Clínica Sol, S.L.", ...over });
const lead = (over: Record<string, unknown> = {}) => ({ id: "l1", divisionId: "d1", companyName: "Clínica Sol", ...over });

test("companyKey ignora mayúsculas, acentos, espacios y la forma jurídica", () => {
  assert.equal(companyKey("  Clínica   SOL, S.L. "), "clinica sol");
  assert.equal(companyKey("Clinica Sol SLU"), "clinica sol");
  assert.equal(companyKey("Fincas Mar S.A."), "fincas mar");
  assert.equal(companyKey("Sol"), "sol");
  assert.equal(sameCompany("Clínica Sol, S.L.", "clinica sol"), true);
  assert.equal(sameCompany("Clínica Sol", "Clínica Luna"), false);
  assert.equal(sameCompany("", ""), false);
});

test("leadsOfClient: primero el enlace; el nombre solo para las que no tienen enlace", () => {
  const leads = [
    lead({ id: "enlazada", clientId: "c1", companyName: "Otro nombre" }),
    lead({ id: "por-nombre" }),
    lead({ id: "de-otra", clientId: "c2" }), // mismo nombre, pero enlazada a otra empresa
    lead({ id: "distinta", companyName: "Clínica Luna" }),
  ];
  assert.deepEqual(leadsOfClient(client(), leads).map((l) => l.id), ["enlazada", "por-nombre"]);
});

test("clientForLead: la empresa enlazada o, si no hay enlace, la del mismo nombre en su división", () => {
  const clients = [client(), client({ id: "c2", companyName: "Clínica Sol", divisionId: "d2" }), client({ id: "c3", companyName: "Fincas Mar" })];
  assert.equal(clientForLead(lead({ clientId: "c3" }), clients)?.id, "c3");
  assert.equal(clientForLead(lead(), clients)?.id, "c1");
  assert.equal(clientForLead(lead({ divisionId: "d2" }), clients)?.id, "c2");
  assert.equal(clientForLead(lead({ companyName: "Nueva" }), clients), undefined);
  // un enlace a una empresa que ya no existe no inventa otra
  assert.equal(clientForLead(lead({ clientId: "borrada", companyName: "Nueva" }), clients), undefined);
});
