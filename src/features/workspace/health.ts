import type { Entry } from "./schema.ts";
/** Registros rápidos de salud. Usan el mismo formato que los manuales. */
export const trackers = {
  water: { title: "Agua", unit: "vasos" },
  sleep: { title: "Sueño", unit: "horas" },
  mood: { title: "Ánimo", unit: "de 5" },
};
export type Tracker = keyof typeof trackers;
function find(entries: Entry[], tracker: Tracker, date: string) {
  const { title, unit } = trackers[tracker];
  return entries
    .filter(
      (e) =>
        e.kind === "health" &&
        e.values.title === title &&
        e.values.unit === unit &&
        e.values.date === date,
    )
    .at(-1);
}
export function healthValue(entries: Entry[], tracker: Tracker, date: string) {
  const entry = find(entries, tracker, date);
  return entry ? Number(entry.values.value) : null;
}
export function putHealth(
  entries: Entry[],
  tracker: Tracker,
  date: string,
  value: number,
): Entry[] {
  const current = find(entries, tracker, date);
  if (current)
    return entries.map((e) =>
      e === current
        ? { ...e, values: { ...e.values, value: String(value) } }
        : e,
    );
  return [
    ...entries,
    {
      id: crypto.randomUUID(),
      kind: "health",
      values: { ...trackers[tracker], date, value: String(value), notes: "" },
    },
  ];
}
