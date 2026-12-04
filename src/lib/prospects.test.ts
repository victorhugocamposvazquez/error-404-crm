// Reglas de la prospección: leer la captura, filtrar, y qué pasa tras cada llamada.
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  Prospect,
  applyOutcome,
  undoCallPatch,
  undoableCall,
  callbackOptions,
  captureToRow,
  inQueue,
  leadFromProspect,
  matches,
  nextBusinessDay,
  parseCapture,
  provinceOf,
  rowToProspect,
  safeUrl,
  scoreBand,
  sameFilters,
  sortQueue,
  summarizeCalls,
  talkingPoints,
  telUrl,
  whatsappUrl,
  whenLabel,
  workState,
} from "./prospects";

const base = (over: Partial<Prospect> = {}): Prospect => ({
  id: "p1",
  verticalId: "v1",
  dedupeKey: "domain:uno.es",
  companyName: "Inmobiliaria Uno",
  legalName: "",
  cif: "",
  address: "Rúa Real 1",
  city: "A Coruña",
  province: "A Coruña",
  postalCode: "15001",
  website: "https://uno.es",
  email: "hola@uno.es",
  emailMxValid: true,
  phone: "+34 981 000 000",
  whatsapp: "",
  instagramUrl: "",
  linkedinUrl: "",
  facebookUrl: "",
  score: 82,
  reasons: ["Email corporativo válido"],
  scoreParts: null,
  software: "",
  franchise: "",
  hasMobile: false,
  cms: "WordPress",
  googleRating: null,
  googleReviews: null,
  googleMapsUrl: "",
  status: "qualified",
  assignedTo: null,
  nextActionAt: null,
  attempts: 0,
  lastOutcome: "",
  lastContactAt: null,
  discardReason: "",
  promotedLeadId: null,
  notes: "",
  ...over,
});

const CAPTURE = {
  id: "8c36",
  verticalId: "vertical-inmobiliarias",
  dedupeKey: "domain:husdrommer.com",
  osmId: "serper:1",
  companyName: "HusDrommer | Consultores inmobiliarios",
  legalName: "HUSDROMMER S.L.",
  cif: "B10548048",
  address: "Carrer Pintor Gumbau, 11",
  city: "Vila-real",
  province: "",
  postalCode: "12540",
  country: "ES",
  lat: 39.93,
  lng: -0.09,
  website: "http://husdrommer.com",
  email: "hola@husdrommer.com",
  additionalEmails: [],
  phone: "+34 964 749 027",
  whatsapp: "https://wa.me/34604880709",
  additionalPhones: [],
  instagramUrl: "https://instagram.com/husdrommer_",
  linkedinUrl: "",
  facebookUrl: "",
  otherSocials: {},
  techSignals: { cms: "Next.js", realEstateSoftware: ["Inmovilla"], isFranchise: false, googleRating: 4.6, googleReviews: 110 },
  contacts: [],
  sources: [{ source: "serper_maps", url: "https://www.google.com/maps?cid=1" }],
  score: 99,
  scoreBreakdown: { reasons: ["WhatsApp directo disponible"] },
  status: "qualified",
  emailMxValid: true,
};

test("provinceOf saca la provincia del código postal", () => {
  assert.equal(provinceOf("15001"), "A Coruña");
  assert.equal(provinceOf("28010"), "Madrid");
  assert.equal(provinceOf("07001"), "Baleares");
  assert.equal(provinceOf("99000"), "");
  assert.equal(provinceOf(""), "");
});

test("captureToRow pasa una empresa de la captura a la fila que se sube", () => {
  const row = captureToRow(CAPTURE);
  assert.equal(row?.dedupe_key, "domain:husdrommer.com");
  assert.equal(row?.company_name, "HusDrommer | Consultores inmobiliarios");
  assert.equal(row?.postal_code, "12540");
  assert.equal(row?.email_mx_valid, true);
  assert.deepEqual(row?.tech_signals, CAPTURE.techSignals);
  assert.equal(row?.score, 99);
  assert.equal(captureToRow({ companyName: "Sin clave" }), null, "sin clave de duplicado no se sube");
});

test("parseCapture lee el JSON de la captura y dice a qué vertical va", () => {
  const { rows, vertical, skipped } = parseCapture(JSON.stringify([CAPTURE, { companyName: "" }]), "prospects-inmobiliarias.json");
  assert.equal(rows.length, 1);
  assert.equal(skipped, 1);
  assert.equal(vertical, "inmobiliarias");
});

test("parseCapture también lee el CSV exportado y se inventa la clave de duplicado", () => {
  const csv =
    '\uFEFF"Empresa";"Teléfono";"WhatsApp";"Email";"Email MX Válido";"Web";"Ciudad";"Provincia";"Dirección";"CP";"Rating Google";"Reseñas Google";"Instagram";"LinkedIn";"Facebook";"Score";"Razón Social";"CIF";"CMS";"Software Inmobiliario";"Franquicia"\n' +
    '"Casa; Sol";"+34 981 111 222";"";"info@casasol.es";"Sí";"https://www.casasol.es/es";"A Coruña";"";"Rúa ""Real"" 2";"15003";"4,5";"12";"";"";"";"71";"";"";"WordPress";"Inmovilla / Witei";"Tecnocasa"\n' +
    '"Sin Web";"+34 612 000 111";"";"";"";"";"Lugo";"";"";"27001";"";"";"";"";"";"40";"";"";"";"";"No"\n';
  const { rows, vertical } = parseCapture(csv, "prospects-inmobiliarias.csv");
  assert.equal(vertical, "inmobiliarias");
  assert.equal(rows.length, 2);
  assert.equal(rows[0].company_name, "Casa; Sol");
  assert.equal(rows[0].address, 'Rúa "Real" 2');
  assert.equal(rows[0].dedupe_key, "domain:casasol.es");
  assert.equal(rows[0].email_mx_valid, true);
  assert.deepEqual(rows[0].tech_signals, {
    cms: "WordPress",
    realEstateSoftware: ["Inmovilla", "Witei"],
    isFranchise: true,
    franchiseName: "Tecnocasa",
    googleRating: 4.5,
    googleReviews: 12,
  });
  assert.equal(rows[1].dedupe_key, "phone:612000111");
});

test("rowToProspect lee una fila de la base", () => {
  const p = rowToProspect({
    id: "x",
    vertical_id: "v",
    dedupe_key: "d",
    company_name: "Uno",
    postal_code: "15001",
    province: "A Coruña",
    phone: "+34 600 111 222",
    score: 70,
    score_breakdown: { reasons: ["a", "b"] },
    tech_signals: { cms: "Wix", googleRating: 4.2, googleReviews: 8, googleMapsUrl: "https://maps" },
    software: "Witei",
    franchise: "",
    has_mobile: true,
    status: "qualified",
    assigned_to: "m1",
    attempts: 2,
    last_outcome: "no_answer",
    next_action_at: "2026-12-04T09:00:00.000Z",
  });
  assert.equal(p.companyName, "Uno");
  assert.deepEqual(p.reasons, ["a", "b"]);
  assert.equal(p.cms, "Wix");
  assert.equal(p.googleRating, 4.2);
  assert.equal(p.hasMobile, true);
  assert.equal(p.assignedTo, "m1");
  assert.equal(p.attempts, 2);
});

test("workState resume en qué punto está cada empresa", () => {
  assert.equal(workState(base()), "sin_llamar");
  assert.equal(workState(base({ attempts: 2 })), "seguimiento");
  assert.equal(workState(base({ status: "promoted" })), "interesada");
  assert.equal(workState(base({ status: "discarded" })), "descartada");
  assert.equal(workState(base({ status: "do_not_contact" })), "no_contactar");
});

test("nextBusinessDay salta el fin de semana", () => {
  // jueves 3 dic 2026 → viernes 4; viernes → lunes 7
  assert.equal(nextBusinessDay(new Date(2026, 11, 3, 16, 0), 1).toDateString(), new Date(2026, 11, 4).toDateString());
  assert.equal(nextBusinessDay(new Date(2026, 11, 4, 16, 0), 1).toDateString(), new Date(2026, 11, 7).toDateString());
  assert.equal(nextBusinessDay(new Date(2026, 11, 3, 16, 0), 3).toDateString(), new Date(2026, 11, 8).toDateString());
  assert.equal(nextBusinessDay(new Date(2026, 11, 3, 16, 0), 1).getHours(), 10);
});

test("no contesta: cuenta el intento y reprograma, cada vez más espaciado", () => {
  const now = new Date(2026, 11, 3, 16, 0);
  const first = applyOutcome(base(), "no_answer", { now, memberId: "m1", memberName: "Hugo" });
  assert.equal(first.patch.attempts, 1);
  assert.equal(first.patch.lastOutcome, "no_answer");
  assert.equal(new Date(first.patch.nextActionAt!).toDateString(), new Date(2026, 11, 4).toDateString());
  assert.equal(first.patch.status, undefined, "sigue abierta");
  assert.deepEqual(
    { kind: first.event.kind, outcome: first.event.outcome, memberId: first.event.memberId },
    { kind: "call", outcome: "no_answer", memberId: "m1" }
  );
  const third = applyOutcome(base({ attempts: 2 }), "no_answer", { now, memberId: "m1", memberName: "Hugo" });
  assert.equal(third.patch.attempts, 3);
  assert.equal(new Date(third.patch.nextActionAt!).toDateString(), new Date(2026, 11, 8).toDateString(), "al tercer intento, tres días");
});

test("volver a llamar exige fecha y la respeta", () => {
  const now = new Date(2026, 11, 3, 16, 0);
  assert.throws(() => applyOutcome(base(), "callback", { now, memberId: "m1", memberName: "Hugo" }));
  const r = applyOutcome(base(), "callback", { now, memberId: "m1", memberName: "Hugo", callbackAt: "2026-12-10T11:30", note: "Habla con Marta" });
  assert.equal(new Date(r.patch.nextActionAt!).getTime(), new Date("2026-12-10T11:30").getTime());
  assert.equal(r.event.note, "Habla con Marta");
});

test("los resultados que cierran dejan la empresa fuera de la cola", () => {
  const now = new Date(2026, 11, 3, 16, 0);
  const who = { now, memberId: "m1", memberName: "Hugo" };
  const yes = applyOutcome(base(), "interested", who);
  assert.equal(yes.patch.status, "promoted");
  assert.equal(yes.patch.nextActionAt, null);
  const no = applyOutcome(base(), "not_interested", { ...who, note: "Ya tienen Inmovilla" });
  assert.equal(no.patch.status, "discarded");
  assert.equal(no.patch.discardReason, "Ya tienen Inmovilla");
  const wrong = applyOutcome(base(), "wrong_number", who);
  assert.equal(wrong.patch.status, "discarded");
  assert.equal(wrong.patch.discardReason, "Teléfono erróneo");
  const never = applyOutcome(base(), "do_not_contact", who);
  assert.equal(never.patch.status, "do_not_contact");
  assert.equal(never.patch.nextActionAt, null);
});

test("matches aplica los filtros de la lista", () => {
  const p = base({ software: "Inmovilla", franchise: "Tecnocasa", hasMobile: true, assignedTo: "m1", attempts: 1 });
  assert.equal(matches(p, {}), true);
  assert.equal(matches(p, { q: "coruña" }), true, "busca también por ciudad, sin tildes");
  assert.equal(matches(p, { q: "madrid" }), false);
  assert.equal(matches(p, { province: "A Coruña", minScore: 80 }), true);
  assert.equal(matches(p, { minScore: 90 }), false);
  assert.equal(matches(p, { software: "con" }), true);
  assert.equal(matches(p, { software: "sin" }), false);
  assert.equal(matches(p, { software: "Inmovilla" }), true);
  assert.equal(matches(p, { software: "Witei" }), false);
  assert.equal(matches(p, { franchise: "no" }), false);
  assert.equal(matches(p, { mobile: true, email: true }), true);
  assert.equal(matches(p, { state: "seguimiento" }), true);
  assert.equal(matches(p, { state: "sin_llamar" }), false);
  assert.equal(matches(p, { assignedTo: "m1" }), true);
  assert.equal(matches(p, { assignedTo: "none" }), false);
});

test("la cola del día: lo mío que toca hoy, primero lo que tiene hora y luego por nota", () => {
  const now = new Date(2026, 11, 3, 12, 0);
  const due = base({ id: "due", assignedTo: "m1", attempts: 1, nextActionAt: new Date(2026, 11, 3, 9, 0).toISOString(), score: 50 });
  const later = base({ id: "later", assignedTo: "m1", attempts: 1, nextActionAt: new Date(2026, 11, 3, 17, 0).toISOString(), score: 60 });
  const tomorrow = base({ id: "tomorrow", assignedTo: "m1", attempts: 1, nextActionAt: new Date(2026, 11, 4, 9, 0).toISOString() });
  const fresh = base({ id: "fresh", assignedTo: "m1", score: 95 });
  const fresh2 = base({ id: "fresh2", assignedTo: "m1", score: 70 });
  const closed = base({ id: "closed", assignedTo: "m1", status: "discarded" });
  const other = base({ id: "other", assignedTo: "m2" });
  const all = [fresh2, tomorrow, closed, later, other, fresh, due];
  const queue = sortQueue(all.filter((p) => inQueue(p, "m1", now)));
  assert.deepEqual(queue.map((p) => p.id), ["due", "later", "fresh", "fresh2"]);
});

test("leadFromProspect prepara la oportunidad con lo que ya se sabe", () => {
  const lead = leadFromProspect(base({ software: "Inmovilla", notes: "Preguntar por Marta" }), { ownerId: "m1", divisionId: "div-inmo", today: "2026-12-03" });
  assert.equal(lead.companyName, "Inmobiliaria Uno");
  assert.equal(lead.phone, "+34 981 000 000");
  assert.equal(lead.email, "hola@uno.es");
  assert.equal(lead.stage, "contactado");
  assert.equal(lead.source, "Prospección");
  assert.equal(lead.ownerId, "m1");
  assert.equal(lead.divisionId, "div-inmo");
  assert.equal(lead.nextFollowUp, "2026-12-03");
  assert.match(lead.notes, /Inmovilla/);
  assert.match(lead.notes, /Preguntar por Marta/);
});

test("whenLabel dice cuándo toca con palabras: hoy, mañana o el día", () => {
  const now = new Date(2026, 11, 3, 12, 0); // jueves
  assert.equal(whenLabel(new Date(2026, 11, 3, 16, 30).toISOString(), now), "hoy a las 16:30");
  assert.equal(whenLabel(new Date(2026, 11, 4, 10, 0).toISOString(), now), "mañana a las 10:00");
  assert.equal(whenLabel(new Date(2026, 11, 9, 10, 0).toISOString(), now), "el mié 9 dic a las 10:00");
  assert.equal(whenLabel(new Date(2026, 11, 1, 10, 0).toISOString(), now), "desde el mar 1 dic");
});

test("callbackOptions ofrece momentos que aún no han pasado y en días laborables", () => {
  const morning = callbackOptions(new Date(2026, 11, 3, 11, 0)); // jueves por la mañana
  assert.deepEqual(morning.map((o) => o.label), ["Esta tarde", "Mañana por la mañana", "Mañana por la tarde", "En una semana"]);
  assert.equal(new Date(morning[0].at).getHours(), 17);
  assert.equal(new Date(morning[1].at).getDate(), 4);
  const friday = callbackOptions(new Date(2026, 11, 4, 18, 0)); // viernes por la tarde
  assert.deepEqual(friday.map((o) => o.label), ["El lunes por la mañana", "El lunes por la tarde", "En una semana"]);
  assert.equal(new Date(friday[0].at).getDate(), 7);
  assert.equal(new Date(friday[0].at).getHours(), 10);
});

test("talkingPoints saca de los datos con qué abrir la llamada", () => {
  const withSoftware = talkingPoints(base({ software: "Inmovilla", franchise: "Tecnocasa" }));
  assert.match(withSoftware[0], /Inmovilla/);
  assert.ok(withSoftware.some((t) => /Tecnocasa/.test(t)));
  const without = talkingPoints(base({ software: "", franchise: "" }));
  assert.match(without[0], /No se les ve programa/);
  assert.ok(!without.some((t) => /central/.test(t)));
});

test("summarizeCalls cuenta por persona llamadas, conversaciones e interesadas", () => {
  const rows = summarizeCalls([
    { memberId: "m1", memberName: "Hugo", outcome: "no_answer", total: 10 },
    { memberId: "m1", memberName: "Hugo", outcome: "interested", total: 2 },
    { memberId: "m1", memberName: "Hugo", outcome: "not_interested", total: 3 },
    { memberId: "m1", memberName: "Hugo", outcome: "wrong_number", total: 1 },
    { memberId: "m2", memberName: "Ana", outcome: "callback", total: 4 },
  ]);
  assert.deepEqual(rows[0], { memberId: "m1", memberName: "Hugo", calls: 16, talked: 5, interested: 2, callbacks: 0, discarded: 4 });
  assert.deepEqual(rows[1], { memberId: "m2", memberName: "Ana", calls: 4, talked: 4, interested: 0, callbacks: 4, discarded: 0 });
});

test("sameFilters ignora los filtros vacíos y el orden", () => {
  assert.equal(sameFilters({ province: "A Coruña", software: "sin" }, { software: "sin", province: "A Coruña", q: "" }), true);
  assert.equal(sameFilters({ province: "A Coruña" }, { province: "Lugo" }), false);
  assert.equal(sameFilters({ mobile: false }, {}), true);
});

test("quien llama a una empresa sin dueño se la queda, para que el seguimiento le llegue", () => {
  const ctx = { now: new Date(2026, 11, 3, 12, 0), memberId: "m7", memberName: "Ana" };
  assert.equal(applyOutcome(base({ assignedTo: null }), "no_answer", ctx).patch.assignedTo, "m7");
  assert.equal(applyOutcome(base({ assignedTo: "m1" }), "no_answer", ctx).patch.assignedTo, undefined);
});

test("los enlaces de contacto solo salen si son seguros", () => {
  assert.equal(telUrl("+34 981 000 000"), "tel:+34981000000");
  assert.equal(telUrl(""), "");
  assert.equal(whatsappUrl("https://wa.me/34600000000"), "https://wa.me/34600000000");
  assert.equal(whatsappUrl("600 000 000"), "https://wa.me/34600000000");
  assert.equal(whatsappUrl("+34 600 000 000"), "https://wa.me/34600000000");
  assert.equal(whatsappUrl("javascript:alert(1)"), "");
  assert.equal(safeUrl("uno.es"), "https://uno.es");
  assert.equal(safeUrl("http://uno.es/a"), "http://uno.es/a");
  assert.equal(safeUrl("javascript:alert(1)"), "");
  assert.equal(safeUrl(""), "");
});

test("la nota trae sus tres partes cuando la captura las guardó", () => {
  const full = rowToProspect({ id: "p", company_name: "Uno", score: 86, score_breakdown: { contactability: 35, presence: 16, opportunity: 35, reasons: ["a"] } });
  assert.deepEqual(full.scoreParts, { contactability: 35, presence: 16, opportunity: 35 });
  const bare = rowToProspect({ id: "p", company_name: "Uno", score: 60, score_breakdown: {} });
  assert.equal(bare.scoreParts, null);
  assert.equal(scoreBand(86).label, "Prioridad alta");
  assert.equal(scoreBand(60).label, "Prioridad media");
  assert.equal(scoreBand(59).label, "Prioridad baja");
});

test("el filtro «abiertas» deja fuera las que ya son oportunidad, están descartadas o no se contactan", () => {
  assert.equal(matches(base({ status: "qualified", attempts: 2 }), { open: true }), true);
  assert.equal(matches(base({ status: "promoted" }), { open: true }), false);
  assert.equal(matches(base({ status: "discarded" }), { open: true }), false);
  assert.equal(matches(base({ status: "do_not_contact" }), { open: true }), false);
});

test("deshacer una llamada deja la empresa como estaba antes", () => {
  const now = new Date(2026, 11, 3, 16, 0);
  const before = base({ attempts: 1, lastOutcome: "no_answer", nextActionAt: "2026-12-03T09:00:00.000Z", assignedTo: "m1" });
  const { patch, event } = applyOutcome(before, "not_interested", { now, memberId: "m1", memberName: "Hugo", note: "Ya tienen" });
  const after: Prospect = { ...before, ...patch };
  const ev = { ...event, id: "e2" };
  const back = undoCallPatch(ev, after, [ev], now);
  assert.equal(back.status, before.status);
  assert.equal(back.attempts, 1);
  assert.equal(back.lastOutcome, "no_answer");
  assert.equal(back.discardReason, "");
  assert.equal(back.nextActionAt, "2026-12-03T09:00:00.000Z");
});

test("deshacer una «Interesada» suelta la oportunidad", () => {
  const now = new Date(2026, 11, 3, 16, 0);
  const p = base();
  const { patch, event } = applyOutcome(p, "interested", { now, memberId: "m1", memberName: "Hugo" });
  const after: Prospect = { ...p, ...patch, promotedLeadId: "lead-1" };
  const back = undoCallPatch({ ...event, id: "e1" }, after, [], now);
  assert.equal(back.status, p.status);
  assert.equal(back.promotedLeadId, null);
});

test("una llamada antigua, sin foto de antes, se deshace quitando el intento y volviendo a la cola", () => {
  const now = new Date(2026, 11, 3, 16, 0);
  const old = { id: "e1", prospectId: "p", memberId: "m1", memberName: "Hugo", kind: "call" as const, outcome: "no_answer" as const, note: "", createdAt: "2026-12-01T10:00:00.000Z" };
  const last = { ...old, id: "e2", outcome: "wrong_number" as const, createdAt: "2026-12-02T10:00:00.000Z" };
  const p = base({ attempts: 2, status: "discarded", discardReason: "Teléfono erróneo", lastOutcome: "wrong_number" });
  assert.equal(undoableCall([old, last])?.id, "e2", "solo la última");
  assert.equal(undoableCall([old, { ...last, undoneAt: "2026-12-03T10:00:00.000Z" }])?.id, "e1", "deshecha la última, la anterior");
  const back = undoCallPatch(last, p, [old, last], now);
  assert.deepEqual(
    { attempts: back.attempts, status: back.status, lastOutcome: back.lastOutcome, discardReason: back.discardReason, next: back.nextActionAt },
    { attempts: 1, status: "qualified", lastOutcome: "no_answer", discardReason: "", next: now.toISOString() }
  );
});
