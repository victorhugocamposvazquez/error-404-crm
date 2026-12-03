// Pruebas del motor de sincronización. Ejecutar con: pnpm test
import assert from "node:assert/strict";
import { test } from "node:test";
import { Collections, Row, fromRow, toRow } from "./rows";
import { SyncClient, createSync } from "./sync";
import type { ChatMessage, Client, Lead, Project, Task } from "../../types/crm";

const WS = "00000000-0000-0000-0000-0000000000aa";

type Op = { table: string; kind: "insert" | "upsert" | "update" | "delete"; ids: string[]; row?: Row };

function fakeClient(failOn?: string) {
  const ops: Op[] = [];
  const result = (table: string) =>
    Promise.resolve({ error: table === failOn ? { message: "boom" } : null });
  const client: SyncClient = {
    from: (table) => ({
      insert: (rows: Row[]) => {
        ops.push({ table, kind: "insert", ids: rows.map((r) => String(r.id)) });
        return result(table);
      },
      upsert: (rows: Row[]) => {
        ops.push({ table, kind: "upsert", ids: rows.map((r) => String(r.id)) });
        return result(table);
      },
      update: (row: Row) => ({
        eq: (_col: string, id: string) => {
          ops.push({ table, kind: "update", ids: [id], row });
          return result(table);
        },
      }),
      delete: () => ({
        in: (_col: string, ids: string[]) => {
          ops.push({ table, kind: "delete", ids });
          return result(table);
        },
      }),
    }),
  };
  return { client, ops };
}

const empty = (): Collections => ({
  divisions: [],
  trainingDocs: [],
  clients: [],
  leads: [],
  templates: [],
  projects: [],
  tasks: [],
  messages: [],
});

const client1: Client = {
  id: "c1",
  divisionId: "",
  companyName: "Acme",
  contactName: "Pepe",
  email: "p@acme.es",
  phone: "",
  sector: "",
  status: "onboarding",
  health: "excelente",
  ownerId: "m1",
  notes: "",
  createdAt: "2026-12-01",
};
const project1: Project = {
  id: "p1",
  divisionId: "",
  clientId: "c1",
  name: "CRM Acme",
  serviceType: "crm_medida",
  status: "planificacion",
  budget: 9000,
  startDate: "2026-12-01",
  targetDate: "",
  ownerId: "m1",
  summary: "",
};
const task1: Task = {
  id: "t1",
  projectId: "p1",
  title: "Kick-off",
  description: "",
  status: "pendiente",
  priority: "alta",
  assigneeId: "m1",
  dueDate: "2026-12-02",
};
const lead1: Lead = {
  id: "l1",
  divisionId: "",
  title: "CRM a medida",
  companyName: "Beta",
  contactName: "Lola",
  email: "l@beta.es",
  phone: "",
  serviceType: "crm_medida",
  stage: "nuevo",
  estimatedValue: 1200.5,
  source: "Web",
  ownerId: "m1",
  nextFollowUp: "",
  nextAction: "",
  notes: "",
  createdAt: "2026-12-01T10:00:00.000Z",
};

test("sin cambios no escribe nada", async () => {
  const { client, ops } = fakeClient();
  const sync = createSync(client, WS);
  const data = { ...empty(), leads: [lead1] };
  sync.seed(data);
  await sync.flush(data);
  assert.deepEqual(ops, []);
});

test("las altas respetan el orden de claves foráneas", async () => {
  const { client, ops } = fakeClient();
  const sync = createSync(client, WS);
  sync.seed(empty());
  await sync.flush({ ...empty(), tasks: [task1], projects: [project1], clients: [client1] });
  assert.deepEqual(
    ops.map((o) => `${o.kind} ${o.table}`),
    ["insert clients", "insert projects", "insert tasks"]
  );
});

test("un cambio escribe solo el registro tocado y no se repite", async () => {
  const { client, ops } = fakeClient();
  const sync = createSync(client, WS);
  const lead2 = { ...lead1, id: "l2" };
  sync.seed({ ...empty(), leads: [lead1, lead2] });
  const next = { ...empty(), leads: [{ ...lead1, stage: "contactado" as const }, lead2] };
  await sync.flush(next);
  await sync.flush(next);
  assert.deepEqual(ops, [{ table: "leads", kind: "upsert", ids: ["l1"] }]);
});

test("borra solo lo que conoce del servidor, hijos antes que padres", async () => {
  const { client, ops } = fakeClient();
  const sync = createSync(client, WS);
  sync.seed({ ...empty(), clients: [client1], projects: [project1], tasks: [task1] });
  await sync.flush(empty());
  assert.deepEqual(
    ops.map((o) => `${o.kind} ${o.table}`),
    ["delete tasks", "delete projects", "delete clients"]
  );
});

test("un fallo deja el registro pendiente para el siguiente intento", async () => {
  const { client, ops } = fakeClient("leads");
  const sync = createSync(client, WS);
  sync.seed(empty());
  const data = { ...empty(), leads: [lead1] };
  await assert.rejects(sync.flush(data), /insert leads: boom/);
  await assert.rejects(sync.flush(data), /insert leads: boom/);
  assert.equal(ops.filter((o) => o.kind === "insert").length, 2);
});

test("cambios en vivo: ignora el eco, aplica lo ajeno y respeta la edición local", () => {
  const { client } = fakeClient();
  const sync = createSync(client, WS);
  sync.seed({ ...empty(), leads: [lead1] });

  assert.equal(sync.acceptRemote("leads", lead1, lead1), false, "eco");

  const remote = { ...lead1, stage: "propuesta" as const };
  assert.equal(sync.acceptRemote("leads", remote, lead1), true, "cambio de otra persona");
  assert.equal(sync.acceptRemote("leads", remote, remote), false, "ya aplicado");

  const localEdit = { ...remote, notes: "sin guardar" };
  const remote2 = { ...remote, stage: "ganado" as const };
  assert.equal(sync.acceptRemote("leads", remote2, localEdit), false, "gana la edición local");

  const nuevo = { ...lead1, id: "l9" };
  assert.equal(sync.acceptRemote("leads", nuevo, undefined), true, "alta de otra persona");
  assert.equal(sync.acceptRemoteDelete("leads", "l9"), true);
  assert.equal(sync.acceptRemoteDelete("leads", "l9"), false);
});

test("la forma canónica es estable tras pasar por Postgres", () => {
  const sent = toRow("leads", lead1, WS);
  // Así devuelve Postgres las fechas y los vacíos:
  const stored: Row = { ...sent, created_at: "2026-12-01T10:00:00+00:00", next_follow_up: null };
  assert.deepEqual(toRow("leads", fromRow("leads", stored), WS), sent);
  // El enlace con la empresa va y vuelve; sin enlace se guarda null y no aparece al leer.
  assert.equal(sent.client_id, null);
  assert.equal("clientId" in fromRow("leads", stored), false);
  const linked = toRow("leads", { ...lead1, clientId: "c1" }, WS);
  assert.equal(linked.client_id, "c1");
  assert.deepEqual(toRow("leads", fromRow("leads", { ...linked }), WS), linked);

  const sentProject = toRow("projects", project1, WS);
  assert.equal(sentProject.target_date, null);
  assert.equal(sentProject.template_id, null);
  assert.deepEqual(toRow("projects", fromRow("projects", { ...sentProject }), WS), sentProject);
});

test("un mensaje que cambia se escribe con UPDATE, no con upsert: reaccionar a uno ajeno no puede reinsertarlo", async () => {
  const { client, ops } = fakeClient();
  const sync = createSync(client, WS);
  const message: ChatMessage = {
    id: "msg1",
    entityType: "project",
    entityId: "p1",
    channel: "interno",
    senderId: "otra-persona",
    senderName: "Ana",
    senderRole: "",
    content: "Hola",
    createdAt: "2026-12-02T09:00:00.000Z",
  };
  sync.seed({ ...empty(), messages: [message] });
  await sync.flush({ ...empty(), messages: [{ ...message, reactions: { "👍": ["yo"] }, pinned: true }] });
  assert.deepEqual(
    ops.map((o) => [o.table, o.kind, o.ids]),
    [["messages", "update", ["msg1"]]]
  );
  assert.deepEqual(ops[0].row?.reactions, { "👍": ["yo"] });
  assert.equal(ops[0].row?.pinned, true);
  assert.equal("id" in (ops[0].row ?? {}), false, "la clave no viaja en el cambio");

  await sync.flush({ ...empty(), messages: [{ ...message, reactions: { "👍": ["yo"] }, pinned: true }] });
  assert.equal(ops.length, 1, "sin cambios no se vuelve a escribir");
});
