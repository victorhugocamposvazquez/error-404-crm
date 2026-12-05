// Guarda del sistema visual: los componentes solo usan tokens de color.
// Un hex fijo o un bg-white se ve bien en un tema y rompe el otro.
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

/** Puntos de estado: colores sólidos de tono medio, válidos en los dos temas. */
const ALLOWED = new Set([
  "#16A34A", "#2F6F5E", "#D97706", "#3B82F6", "#2563EB", "#4F46E5", "#8B5CF6",
  "#C24141", "#DC2626", "#78716C", "#A8A29E", "#8A847C", "#4ADE80",
]);

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return name === "design-lab" ? [] : files(path);
    return /\.tsx?$/.test(name) && !name.includes(".test.") ? [path] : [];
  });
}

test("ningún componente usa colores fuera de los tokens", () => {
  const problems: string[] = [];
  for (const file of [...files("src/components"), ...files("src/app"), "src/lib/format.ts"]) {
    const source = readFileSync(file, "utf8");
    for (const m of source.matchAll(/[a-z]+-\[(#[0-9A-Fa-f]{3,8})\]/g)) {
      if (!ALLOWED.has(m[1].toUpperCase())) problems.push(`${file}: ${m[0]}`);
    }
    for (const m of source.matchAll(/(?<![\w-])(?:[a-z-]+:)*(?:bg|text|border)-(?:white|black)(?![\w-])[^\s"'`]*/g)) {
      problems.push(`${file}: ${m[0]}`);
    }
  }
  assert.deepEqual(problems, [], "usa los tokens de src/app/globals.css (bg-surface, text-ink, bg-btn…)");
});

test("las fechas usan el calendario propio, no el del navegador", () => {
  const problems: string[] = [];
  for (const file of [...files("src/components"), ...files("src/app")]) {
    const source = readFileSync(file, "utf8");
    for (const m of source.matchAll(/type=["'](date|datetime-local|time|month|week)["']/g)) problems.push(`${file}: ${m[0]}`);
  }
  assert.deepEqual(problems, [], "usa DateField, Calendar o TimeChips de src/components/ui/dates.tsx");
});

test("los selectores usan SelectMenu o Menu propio, nunca <select> nativo", () => {
  const problems: string[] = [];
  for (const file of [...files("src/components"), ...files("src/app")]) {
    const source = readFileSync(file, "utf8");
    if (/<select\b/.test(source)) problems.push(file);
  }
  assert.deepEqual(problems, [], "usa SelectMenu o Menu de src/components/ui/kit.tsx en vez de <select> nativo");
});
