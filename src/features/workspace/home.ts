import { shiftDay } from "./cycle.ts";
import { addMonths, daysBetween } from "./finance.ts";
import { dayOf } from "./menu.ts";
import type { Entry } from "./schema.ts";
/** Las tareas anteriores no tienen `every`: son de cada semana o diarias. */
export const rhythm = (chore: Entry) =>
  chore.values.every ||
  (chore.values.day === "Diario" ? "Cada día" : "Cada semana");
/** Si la tarea toca originalmente en esa fecha, sin contar cambios. */
function falls(chore: Entry, date: string) {
  const { from, day } = chore.values;
  if (from && date < from) return false;
  switch (rhythm(chore)) {
    case "Cada día":
      return true;
    case "Cada 2 semanas":
      return !!from && daysBetween(from, date) % 14 === 0;
    case "Cada mes": {
      if (!from) return false;
      const months =
        (Number(date.slice(0, 4)) - Number(from.slice(0, 4))) * 12 +
        Number(date.slice(5, 7)) -
        Number(from.slice(5, 7));
      return addMonths(from, months) === date;
    }
    default:
      return day === dayOf(date);
  }
}
export interface Task {
  /** Identifica esta vez de la tarea: tarea y fecha original. */
  key: string;
  chore: Entry;
  date: string;
  /** Día en que quedó, si se movió. */
  on: string;
  done: Entry | null;
}
export const taskKey = (chore: string, date: string) => `${date}|${chore}`;
function task(entries: Entry[], chore: Entry, date: string): Task {
  const find = (kind: string) =>
    entries.find(
      (e) =>
        e.kind === kind &&
        e.values.chore === chore.id &&
        e.values.date === date,
    ) ?? null;
  return {
    key: taskKey(chore.id, date),
    chore,
    date,
    on: find("choreMove")?.values.to ?? date,
    done: find("choreDone"),
  };
}
export function findTask(entries: Entry[], key: string): Task | null {
  const [date, id] = [key.slice(0, 10), key.slice(11)];
  const chore = entries.find((e) => e.kind === "chore" && e.id === id);
  return chore ? task(entries, chore, date) : null;
}
const chores = (entries: Entry[]) => entries.filter((e) => e.kind === "chore");
/** Lo que queda en un día: lo que toca, sin lo movido, más lo que llegó. */
export function tasksOn(entries: Entry[], day: string): Task[] {
  return chores(entries).flatMap((chore) => {
    const dates = new Set(falls(chore, day) ? [day] : []);
    for (const e of entries)
      if (
        e.kind === "choreMove" &&
        e.values.chore === chore.id &&
        e.values.to === day &&
        falls(chore, e.values.date)
      )
        dates.add(e.values.date);
    return [...dates]
      .map((date) => task(entries, chore, date))
      .filter((t) => t.on === day);
  });
}
/**
 * Lo que no se hizo, una sola vez por tarea. Se olvida cuando vuelve a tocar.
 * Las tareas sin fecha de inicio cuentan desde la primera vez que se marcaron.
 */
export function pendingTasks(entries: Entry[], today: string): Task[] {
  return chores(entries)
    .filter((c) => rhythm(c) !== "Cada día")
    .flatMap((chore) => {
      const start =
        chore.values.from ||
        entries
          .filter((e) => e.kind === "choreDone" && e.values.chore === chore.id)
          .map((e) => e.values.date)
          .sort()[0];
      if (!start) return [];
      let last: Task | null = null;
      for (let i = 0; i <= 62; i++) {
        const date = shiftDay(today, -i);
        if (date < start) break;
        if (!falls(chore, date)) continue;
        const t = task(entries, chore, date);
        if (t.on <= today && (!last || t.on > last.on)) last = t;
      }
      return last && last.on < today && !last.done ? [last] : [];
    })
    .sort((a, b) => a.on.localeCompare(b.on));
}
/** Próxima vez que toca, desde hoy. */
export function nextTask(entries: Entry[], chore: Entry, today: string) {
  for (let i = 0; i <= 62; i++) {
    const t = tasksOn(entries, shiftDay(today, i)).find(
      (x) => x.chore.id === chore.id && !x.done,
    );
    if (t) return t.on;
  }
  return chore.values.from > today ? chore.values.from : null;
}
export function toggleTask(entries: Entry[], t: Task, today: string): Entry[] {
  if (t.done) return entries.filter((e) => e.id !== t.done!.id);
  return [
    ...entries,
    {
      id: crypto.randomUUID(),
      kind: "choreDone",
      values: {
        title: t.chore.values.title,
        chore: t.chore.id,
        date: t.date,
        notes: "",
        on: today,
      },
    },
  ];
}
/** Pasa esta vez a otro día; las demás no cambian. */
export function moveTask(entries: Entry[], t: Task, to: string): Entry[] {
  if (to === t.on) return entries;
  const rest = entries.filter(
    (e) =>
      !(
        e.kind === "choreMove" &&
        e.values.chore === t.chore.id &&
        e.values.date === t.date
      ),
  );
  if (to === t.date) return rest;
  return [
    ...rest,
    {
      id: crypto.randomUUID(),
      kind: "choreMove",
      values: {
        title: t.chore.values.title,
        chore: t.chore.id,
        date: t.date,
        to,
      },
    },
  ];
}
