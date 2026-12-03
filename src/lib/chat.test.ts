// Reglas del chat de equipo: nombrar, órdenes, sin leer, reacciones y agrupado.
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  buildTokens,
  groupForDisplay,
  initialsOf,
  toneOf,
  mentionsOf,
  noticeOf,
  parseCommand,
  parseContent,
  plainText,
  refToken,
  toggleReaction,
  unreadOf,
  mentionToken,
} from "./chat";
import { ChatMessage } from "../types/crm";

const msg = (over: Partial<ChatMessage>): ChatMessage => ({
  id: over.id ?? "m1",
  entityType: "project",
  entityId: "p1",
  channel: "interno",
  senderId: "ana",
  senderName: "Ana",
  senderRole: "",
  content: "hola",
  createdAt: "2026-12-02T09:00:00.000Z",
  ...over,
});

test("parseContent separa texto, personas nombradas y fichas enlazadas", () => {
  const parts = parseContent("Oye @[Clara Méndez](m:m-clara), mira #[Revisión final](t:task-4) ya");
  assert.deepEqual(parts, [
    { type: "text", text: "Oye " },
    { type: "mention", id: "m-clara", label: "Clara Méndez" },
    { type: "text", text: ", mira " },
    { type: "ref", kind: "task", id: "task-4", label: "Revisión final" },
    { type: "text", text: " ya" },
  ]);
});

test("parseContent deja tal cual lo que no es una ficha válida", () => {
  assert.deepEqual(parseContent("precio #[x](z:1) y @suelto"), [{ type: "text", text: "precio #[x](z:1) y @suelto" }]);
});

test("mentionsOf devuelve las personas nombradas, sin repetir", () => {
  assert.deepEqual(mentionsOf("@[A](m:a) @[B](m:b) y otra vez @[A](m:a)"), ["a", "b"]);
});

test("plainText enseña el mensaje sin la sintaxis interna", () => {
  assert.equal(plainText("Hola @[Clara Méndez](m:m-clara): #[CRM Aura](p:proj-1)"), "Hola @Clara Méndez: #CRM Aura");
});

test("buildTokens convierte lo elegido en el desplegable, primero lo más largo", () => {
  const picked = [
    { shown: "@Clara", token: mentionToken("m-clara", "Clara") },
    { shown: "@Clara Méndez", token: mentionToken("m-clara2", "Clara Méndez") },
    { shown: "#Revisión final", token: refToken("task", "task-4", "Revisión final") },
  ];
  assert.equal(
    buildTokens("@Clara Méndez y @Clara: #Revisión final", picked),
    "@[Clara Méndez](m:m-clara2) y @[Clara](m:m-clara): #[Revisión final](t:task-4)"
  );
});

test("parseCommand reconoce las órdenes y su texto", () => {
  assert.deepEqual(parseCommand("/tarea Llamar a Javier"), { name: "tarea", text: "Llamar a Javier" });
  assert.deepEqual(parseCommand("/estado en revisión"), { name: "estado", text: "en revisión" });
  assert.deepEqual(parseCommand("/recordar enviar vídeos"), { name: "recordar", text: "enviar vídeos" });
  assert.deepEqual(parseCommand("/fijar"), { name: "fijar", text: "" });
});

test("parseCommand ignora lo que no es una orden conocida", () => {
  assert.equal(parseCommand("/bailar ahora"), null);
  assert.equal(parseCommand("una ruta /tarea en medio"), null);
  assert.equal(parseCommand("/tarea"), null, "una tarea sin título no se crea");
});

test("unreadOf cuenta lo de otros desde la última lectura y dice si me nombran", () => {
  const list = [
    msg({ id: "1", createdAt: "2026-12-01T10:00:00.000Z" }),
    msg({ id: "2", createdAt: "2026-12-02T10:00:00.000Z", content: "@[Yo](m:yo) mira" }),
    msg({ id: "3", createdAt: "2026-12-02T11:00:00.000Z", senderId: "yo" }),
    msg({ id: "4", createdAt: "2026-12-02T12:00:00.000Z", kind: "system" }),
    msg({ id: "5", createdAt: "2026-12-02T13:00:00.000Z", deleted: true }),
  ];
  assert.deepEqual(unreadOf(list, "yo", "2026-12-01T12:00:00.000Z"), { count: 1, mentioned: true });
  assert.deepEqual(unreadOf(list, "yo", undefined), { count: 2, mentioned: true });
  assert.deepEqual(unreadOf(list, "yo", "2026-12-02T23:00:00.000Z"), { count: 0, mentioned: false });
});

test("toggleReaction pone y quita la reacción de una persona", () => {
  const once = toggleReaction(undefined, "👍", "ana");
  assert.deepEqual(once, { "👍": ["ana"] });
  const twice = toggleReaction(once, "👍", "berto");
  assert.deepEqual(twice, { "👍": ["ana", "berto"] });
  assert.deepEqual(toggleReaction(twice, "👍", "ana"), { "👍": ["berto"] });
  assert.deepEqual(toggleReaction(once, "👍", "ana"), {}, "sin nadie, la reacción desaparece");
});

test("groupForDisplay pone separador de día y agrupa mensajes seguidos de la misma persona", () => {
  const rows = groupForDisplay(
    [
      msg({ id: "1", createdAt: "2026-12-01T10:00:00.000Z" }),
      msg({ id: "2", createdAt: "2026-12-01T10:03:00.000Z" }),
      msg({ id: "3", createdAt: "2026-12-01T10:30:00.000Z" }),
      msg({ id: "4", createdAt: "2026-12-02T09:00:00.000Z", senderId: "berto" }),
    ],
    undefined,
    "yo"
  );
  assert.deepEqual(
    rows.map((r) => (r.type === "message" ? `${r.message.id}${r.head ? "*" : ""}` : r.type)),
    ["day", "1*", "2", "3*", "day", "4*"]
  );
});

test("groupForDisplay marca dónde empiezan los mensajes nuevos de otros", () => {
  const rows = groupForDisplay(
    [
      msg({ id: "1", createdAt: "2026-12-02T09:00:00.000Z" }),
      msg({ id: "2", createdAt: "2026-12-02T10:00:00.000Z", senderId: "yo" }),
      msg({ id: "3", createdAt: "2026-12-02T11:00:00.000Z" }),
    ],
    "2026-12-02T09:30:00.000Z",
    "yo"
  );
  assert.deepEqual(
    rows.map((r) => (r.type === "message" ? r.message.id : r.type)),
    ["day", "1", "2", "new", "3"]
  );
});

test("noticeOf reconoce los avisos que hablan de una tarea", () => {
  assert.deepEqual(noticeOf("creó la tarea #[Preparar demo](t:t9) para @[Diego Roldán](m:m-diego)"), {
    type: "task_created",
    taskId: "t9",
    label: "Preparar demo",
  });
  assert.deepEqual(noticeOf("creó la tarea #[Llamar](t:t3) a partir de un mensaje"), { type: "task_created", taskId: "t3", label: "Llamar" });
  assert.deepEqual(noticeOf("completó la tarea #[Kick-off](t:t1)"), { type: "task_done", taskId: "t1", label: "Kick-off" });
});

test("noticeOf deja el resto como texto", () => {
  assert.deepEqual(noticeOf("cambió el estado del proyecto a «En revisión»"), { type: "text" });
  assert.deepEqual(noticeOf("añadió a Clara al equipo"), { type: "text" });
  assert.deepEqual(noticeOf("creó la tarea sin enlazar"), { type: "text" });
});

test("initialsOf saca dos letras para la cara de un proyecto o de una persona", () => {
  assert.equal(initialsOf("CRM Pacientes y Presupuestos · Aura"), "CP");
  assert.equal(initialsOf("Web Editorial + Portal de Obra"), "WE");
  assert.equal(initialsOf("Aura"), "AU");
  assert.equal(initialsOf("  "), "?");
});

test("toneOf da siempre el mismo color a la misma persona", () => {
  const tones = ["a", "b", "c", "d", "e"];
  assert.equal(toneOf("m-clara", tones), toneOf("m-clara", tones));
  assert.ok(tones.includes(toneOf("m-diego", tones)));
  assert.equal(new Set(["m-clara", "m-diego", "m-elena", "m-hugo", "x1", "x2", "x3"].map((id) => toneOf(id, tones))).size > 2, true, "reparte entre varios colores");
});
