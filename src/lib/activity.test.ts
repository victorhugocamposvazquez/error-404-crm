// La actividad de una oportunidad va y viene de la base sin perder nada.
import assert from "node:assert/strict";
import { test } from "node:test";
import { activityToRow, rowToActivity } from "./activity";

test("rowToActivity lee una fila de la base", () => {
  const a = rowToActivity({
    id: "a1",
    lead_id: "l1",
    member_id: "m1",
    member_name: "Ana",
    kind: "llamada",
    outcome: "contesto",
    summary: "Quieren demo",
    created_at: "2026-12-03T10:00:00.000Z",
  });
  assert.deepEqual(a, {
    id: "a1",
    leadId: "l1",
    memberId: "m1",
    authorName: "Ana",
    kind: "llamada",
    outcome: "contesto",
    summary: "Quieren demo",
    createdAt: "2026-12-03T10:00:00.000Z",
  });
});

test("una fila rara no rompe la ficha: tipo desconocido es una nota y el resultado vacío no existe", () => {
  const a = rowToActivity({ id: "a2", lead_id: "l1", kind: "paloma", outcome: "", summary: null });
  assert.equal(a.kind, "nota");
  assert.equal(a.outcome, undefined);
  assert.equal(a.summary, "");
  assert.equal(a.authorName, "");
});

test("activityToRow prepara lo que se guarda, firmado por quien lo apunta", () => {
  assert.deepEqual(activityToRow({ leadId: "l1", kind: "nota", summary: "  Llamar el lunes  ", memberId: "m1", memberName: "Ana" }, "ws"), {
    workspace_id: "ws",
    lead_id: "l1",
    member_id: "m1",
    member_name: "Ana",
    kind: "nota",
    outcome: "",
    summary: "Llamar el lunes",
  });
});
