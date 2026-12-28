import { localDate } from "../../lib/data.ts";
import type { Entry } from "./schema.ts";
export const shiftDay = (date: string, days: number) => {
  const d = new Date(`${date}T12:00:00`);
  d.setDate(d.getDate() + days);
  return localDate(d);
};
const between = (a: string, b: string) =>
  Math.round(
    (new Date(`${b}T12:00:00`).getTime() -
      new Date(`${a}T12:00:00`).getTime()) /
      86400000,
  );
const average = (list: number[], fallback: number) =>
  list.length
    ? Math.round(list.reduce((a, b) => a + b, 0) / list.length)
    : fallback;
/** Un periodo sin final se deja de extender a los diez días. */
const longest = 10;
export const periodsOf = (entries: Entry[]) =>
  entries
    .filter((e) => e.kind === "period")
    .sort((a, b) => a.values.from.localeCompare(b.values.from));
export function cycleSummary(entries: Entry[], today: string) {
  const periods = periodsOf(entries);
  const length = average(
    periods
      .filter((p) => p.values.to)
      .slice(-6)
      .map((p) => between(p.values.from, p.values.to) + 1),
    5,
  );
  const spans = periods.map((p, i) => {
    const { from, to } = p.values;
    const next = periods[i + 1]?.values.from;
    const guess = next
      ? [shiftDay(from, length - 1), shiftDay(next, -1)].sort()[0]
      : [shiftDay(from, longest - 1), today].sort()[0];
    return {
      id: p.id,
      from,
      to: to || (guess < from ? from : guess),
      open: !to,
    };
  });
  // Diferencias fuera de este rango suelen ser periodos sin anotar.
  const cycles = periods
    .slice(1)
    .map((p, i) => between(periods[i].values.from, p.values.from))
    .filter((n) => n >= 15 && n <= 60)
    .slice(-6);
  const cycle = average(cycles, 28);
  const past = spans.filter((s) => s.from <= today);
  const last = past.at(-1) ?? null;
  const expected = last ? shiftDay(last.from, cycle) : null;
  const early = Math.min(cycle - 2, ...cycles);
  const late = Math.max(cycle + 2, ...cycles);
  return {
    spans,
    length,
    cycle,
    learned: cycles.length > 0,
    /** Día del ciclo, contando desde el inicio del último periodo. */
    day: last ? between(last.from, today) + 1 : null,
    current: last && last.to >= today && last.from <= today ? last : null,
    // Con más de un mes de retraso falta un registro: ya no se estima.
    next:
      last && expected && between(expected, today) <= 30
        ? {
            date: expected,
            from: shiftDay(last.from, early),
            to: shiftDay(last.from, late),
          }
        : null,
  };
}
/** Marca el inicio; si el periodo ya estaba anotado unos días después, lo adelanta. */
export function startPeriod(entries: Entry[], date: string): Entry[] {
  const near = periodsOf(entries).find(
    (p) => p.values.from > date && between(date, p.values.from) <= longest,
  );
  if (near)
    return entries.map((e) =>
      e === near ? { ...e, values: { ...e.values, from: date } } : e,
    );
  return [
    ...entries,
    {
      id: crypto.randomUUID(),
      kind: "period",
      values: { title: "Periodo", from: date, to: "", notes: "" },
    },
  ];
}
/** Periodo que puede terminar en esa fecha. */
export function endable(entries: Entry[], date: string) {
  const last = periodsOf(entries)
    .filter((p) => p.values.from <= date)
    .at(-1);
  return last && between(last.values.from, date) < 15 ? last : null;
}
export const endPeriod = (entries: Entry[], date: string) => {
  const last = endable(entries, date);
  return entries.map((e) =>
    e === last ? { ...e, values: { ...e.values, to: date } } : e,
  );
};
/** Días del mes acomodados por semana, con huecos antes del primero. */
export function monthGrid(month: string): (string | null)[] {
  const [year, m] = month.split("-").map(Number);
  const blank = (new Date(year, m - 1, 1, 12).getDay() + 6) % 7;
  const days = new Date(year, m, 0, 12).getDate();
  return [
    ...Array<null>(blank).fill(null),
    ...Array.from(
      { length: days },
      (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`,
    ),
  ];
}
