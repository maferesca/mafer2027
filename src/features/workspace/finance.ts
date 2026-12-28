import { localDate } from "../../lib/data.ts";
import { cents } from "./schema.ts";
import type { Entry } from "./schema.ts";
const at = (date: string) => new Date(`${date}T12:00:00`);
export const monthOf = (date: string) => date.slice(0, 7);
export const daysBetween = (a: string, b: string) =>
  Math.round((at(b).getTime() - at(a).getTime()) / 86400000);
/** Suma meses; el 31 se recorta al último día de un mes corto. */
export function addMonths(date: string, months: number) {
  const [year, month, day] = date.split("-").map(Number);
  const last = new Date(year, month + months, 0, 12).getDate();
  return localDate(new Date(year, month - 1 + months, Math.min(day, last), 12));
}
/* Frascos */
const isSaving = (e: Entry) =>
  e.kind === "movement" &&
  ["Ahorro transferido", "Retiro del ahorro"].includes(e.values.type);
const signed = (e: Entry) =>
  cents(e.values.amount) * (e.values.type === "Retiro del ahorro" ? -1 : 1);
const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);
export function potSummary(entries: Entry[], pot: Entry, today: string) {
  const moves = entries.filter((e) => isSaving(e) && e.values.pot === pot.id);
  const target = cents(pot.values.target);
  const saved = cents(pot.values.start || "0") + sum(moves.map(signed));
  const left = Math.max(0, target - saved);
  // Ritmo de las últimas cuatro semanas, o desde el primer ahorro.
  const recent = moves.filter((e) => {
    const age = daysBetween(e.values.date, today);
    return age >= 0 && age < 28;
  });
  const first = moves
    .map((e) => e.values.date)
    .sort()
    .find((d) => d <= today);
  const weeks = first
    ? Math.min(4, Math.max(2, (daysBetween(first, today) + 1) / 7))
    : 1;
  const pace = sum(recent.map(signed)) / weeks;
  const reach = at(today);
  let eta: string | null = null;
  // Con un solo ahorro todavía no hay ritmo que proyectar.
  if (left && moves.length > 1 && pace > 0 && left / pace < 520) {
    reach.setDate(reach.getDate() + Math.ceil((left / pace) * 7));
    eta = localDate(reach);
  }
  const { due } = pot.values;
  const weekly =
    left && due && due > today
      ? Math.ceil(left / Math.max(1, daysBetween(today, due) / 7))
      : null;
  return {
    target,
    saved,
    left,
    eta,
    weekly,
    late: !!left && !!due && due <= today,
  };
}
/** Ahorro que todavía no pertenece a ningún frasco. */
export const looseSavings = (entries: Entry[]) =>
  sum(entries.filter((e) => isSaving(e) && !e.values.pot).map(signed));
/* Pagos fijos */
const steps: Record<string, number> = { Mensual: 1, Bimestral: 2, Anual: 12 };
function occurrence(bill: Entry, i: number) {
  const { from, every } = bill.values;
  if (steps[every]) return addMonths(from, steps[every] * i);
  const day = at(from);
  day.setDate(day.getDate() + 7 * i);
  return localDate(day);
}
function payments(entries: Entry[], bill: Entry) {
  return new Map(
    entries
      .filter((e) => e.kind === "movement" && e.values.bill === bill.id)
      .map((e) => [e.values.billDate, e]),
  );
}
const activeBills = (entries: Entry[]) =>
  entries.filter((e) => e.kind === "bill" && e.values.status === "Activo");
/** Fechas sin pagar posteriores al último pago, hasta `until`. */
function pending(bill: Entry, paid: Map<string, Entry>, until: string) {
  const last = [...paid.keys()].sort().at(-1) ?? "";
  const dates: string[] = [];
  for (let i = 0; i < 3000; i++) {
    const date = occurrence(bill, i);
    if (date > until) break;
    if (date > last) dates.push(date);
  }
  return dates;
}
function nextDue(bill: Entry, paid: Map<string, Entry>) {
  const last = [...paid.keys()].sort().at(-1) ?? "";
  for (let i = 0; i < 3000; i++) {
    const date = occurrence(bill, i);
    if (date > last) return date;
  }
  return null;
}
export interface Payment {
  bill: Entry;
  date: string;
  /** Movimiento que lo pagó. */
  paid: Entry | null;
}
/** Pagos de un mes; en el mes actual incluye los atrasados de antes. */
export function monthPayments(entries: Entry[], month: string, today: string) {
  const items: Payment[] = [];
  const later: { bill: Entry; date: string }[] = [];
  for (const bill of activeBills(entries)) {
    const paid = payments(entries, bill);
    const own: Payment[] = [];
    for (let i = 0; i < 3000; i++) {
      const date = occurrence(bill, i);
      if (monthOf(date) > month) break;
      if (monthOf(date) === month)
        own.push({ bill, date, paid: paid.get(date) ?? null });
    }
    if (month === monthOf(today))
      for (const date of pending(bill, paid, today))
        if (monthOf(date) < month) own.push({ bill, date, paid: null });
    items.push(...own);
    const next = nextDue(bill, paid);
    if (!own.length && next && monthOf(next) > month)
      later.push({ bill, date: next });
  }
  const byDate = (a: { date: string }, b: { date: string }) =>
    a.date.localeCompare(b.date);
  return { items: items.sort(byDate), later: later.sort(byDate) };
}
/** Pagos atrasados o que tocan en los próximos tres días. */
export function soonPayments(entries: Entry[], today: string): Payment[] {
  const limit = at(today);
  limit.setDate(limit.getDate() + 3);
  return activeBills(entries)
    .flatMap((bill) =>
      pending(bill, payments(entries, bill), localDate(limit)).map((date) => ({
        bill,
        date,
        paid: null,
      })),
    )
    .sort((a, b) => a.date.localeCompare(b.date));
}
/** Marca o desmarca un pago: crea o quita su gasto. */
export function togglePayment(
  entries: Entry[],
  { bill, date, paid }: Payment,
  today: string,
): Entry[] {
  if (paid) return entries.filter((e) => e.id !== paid.id);
  const { title, amount, account, category } = bill.values;
  return [
    ...entries,
    {
      id: crypto.randomUUID(),
      kind: "movement",
      values: {
        title,
        date: today,
        account,
        type: "Gasto",
        amount,
        category,
        notes: "",
        bill: bill.id,
        billDate: date,
      },
    },
  ];
}
export function dueText(date: string, today: string, short: string) {
  const days = daysBetween(today, date);
  if (days < 0) return `Atrasado, era el ${short}`;
  if (days === 0) return "Toca hoy";
  return days === 1 ? "Toca mañana" : `Toca el ${short}`;
}
/* Comparación de meses */
/** El mes en curso se compara con los mismos días del mes anterior. */
export function compareMonths(entries: Entry[], date: string, today: string) {
  const month = monthOf(date);
  const before = monthOf(addMonths(`${month}-01`, -1));
  const partial = month === monthOf(today);
  const until = partial ? today.slice(8) : "31";
  const now = new Map<string, number>();
  const then = new Map<string, number>();
  for (const e of entries) {
    if (e.kind !== "movement" || e.values.type !== "Gasto") continue;
    if (e.values.date.slice(8) > until) continue;
    const group =
      monthOf(e.values.date) === month
        ? now
        : monthOf(e.values.date) === before
          ? then
          : null;
    group?.set(
      e.values.category,
      (group.get(e.values.category) ?? 0) + cents(e.values.amount),
    );
  }
  const rows = [...new Set([...now.keys(), ...then.keys()])]
    .map((name) => ({
      name,
      value: now.get(name) ?? 0,
      before: then.get(name) ?? 0,
    }))
    .sort((a, b) => b.value - a.value || b.before - a.before);
  return {
    rows,
    total: sum([...now.values()]),
    before: sum([...then.values()]),
    partial,
    previous: `${before}-01`,
  };
}
