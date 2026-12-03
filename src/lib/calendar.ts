// Fechas para el calendario propio de la app: los días son textos AAAA-MM-DD en hora
// local, que es como se guardan las fechas de tareas, seguimientos y entregas.

const pad = (n: number) => String(n).padStart(2, "0");

/** El día de un instante, en hora local: «2026-12-04». */
export const dayOf = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
/** La hora de un instante, en hora local: «16:30». */
export const timeOf = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

const parse = (day: string) => {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(y, m - 1, d);
};
/** Un día y una hora locales → el instante. */
export function withTime(day: string, time: string): Date {
  const [h, min] = time.split(":").map(Number);
  const d = parse(day);
  d.setHours(h || 0, min || 0, 0, 0);
  return d;
}

/** Iniciales de lunes a domingo. */
export const WEEKDAYS = ["L", "M", "X", "J", "V", "S", "D"];

/** Seis semanas de lunes a domingo que contienen el mes (0 = enero). Siempre seis, para que el calendario no cambie de alto. */
export function monthGrid(year: number, month: number): string[][] {
  const first = new Date(year, month, 1);
  const back = (first.getDay() + 6) % 7; // días desde el lunes
  const weeks: string[][] = [];
  for (let w = 0; w < 6; w++) {
    const week: string[] = [];
    for (let d = 0; d < 7; d++) week.push(dayOf(new Date(year, month, 1 - back + w * 7 + d)));
    weeks.push(week);
  }
  return weeks;
}

export function shiftMonth(year: number, month: number, delta: number): { year: number; month: number } {
  const d = new Date(year, month + delta, 1);
  return { year: d.getFullYear(), month: d.getMonth() };
}

/** «Diciembre de 2026». */
export function monthLabel(year: number, month: number): string {
  const text = new Intl.DateTimeFormat("es-ES", { month: "long", year: "numeric" }).format(new Date(year, month, 1));
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Un día con palabras: «Hoy», «Mañana», «Ayer» o «mié 9 dic» (con el año si no es el de hoy). */
export function dayLabel(day: string, today: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return "";
  const date = parse(day);
  const diff = Math.round((date.getTime() - parse(today).getTime()) / 86_400_000);
  if (diff === 0) return "Hoy";
  if (diff === 1) return "Mañana";
  if (diff === -1) return "Ayer";
  const sameYear = day.slice(0, 4) === today.slice(0, 4);
  return new Intl.DateTimeFormat("es-ES", { weekday: "short", day: "numeric", month: "short", ...(sameYear ? {} : { year: "numeric" }) })
    .format(date)
    .replace(/[,.]/g, "");
}
