// El calendario propio: la rejilla de un mes y cómo se dice un día con palabras.
import assert from "node:assert/strict";
import { test } from "node:test";
import { dayLabel, dayOf, monthGrid, monthLabel, shiftMonth, timeOf, withTime } from "./calendar";

test("monthGrid da seis semanas de lunes a domingo que contienen el mes", () => {
  const dec = monthGrid(2026, 11); // el 1 de diciembre de 2026 es martes
  assert.equal(dec.length, 6);
  assert.ok(dec.every((week) => week.length === 7));
  assert.deepEqual(dec[0], ["2026-11-30", "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04", "2026-12-05", "2026-12-06"]);
  assert.equal(dec[4][3], "2026-12-31");
  assert.equal(dec[5][6], "2027-01-10");
  // un mes que empieza en lunes no deja una semana vacía delante
  assert.equal(monthGrid(2027, 1)[0][0], "2027-02-01");
  // y uno que empieza en domingo arranca seis días antes
  assert.equal(monthGrid(2026, 10)[0][0], "2026-10-26");
});

test("shiftMonth pasa de año al avanzar o retroceder", () => {
  assert.deepEqual(shiftMonth(2026, 11, 1), { year: 2027, month: 0 });
  assert.deepEqual(shiftMonth(2026, 0, -1), { year: 2025, month: 11 });
  assert.deepEqual(shiftMonth(2026, 5, 0), { year: 2026, month: 5 });
});

test("monthLabel y dayLabel hablan como una persona", () => {
  assert.equal(monthLabel(2026, 11), "Diciembre de 2026");
  assert.equal(dayLabel("2026-12-03", "2026-12-03"), "Hoy");
  assert.equal(dayLabel("2026-12-04", "2026-12-03"), "Mañana");
  assert.equal(dayLabel("2026-12-02", "2026-12-03"), "Ayer");
  assert.equal(dayLabel("2026-12-09", "2026-12-03"), "mié 9 dic");
  assert.equal(dayLabel("2027-02-01", "2026-12-03"), "lun 1 feb 2027");
  assert.equal(dayLabel("", "2026-12-03"), "");
});

test("dayOf, timeOf y withTime van y vuelven entre un instante y su día y hora locales", () => {
  const at = new Date(2026, 11, 4, 16, 30);
  assert.equal(dayOf(at), "2026-12-04");
  assert.equal(timeOf(at), "16:30");
  const back = withTime("2026-12-04", "16:30");
  assert.equal(back.getTime(), at.getTime());
});
