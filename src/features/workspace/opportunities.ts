import { daysBetween } from "./finance.ts";
import type { Entry } from "./schema.ts";
const closed = ["Aceptada", "No aceptada", "Cerrada"];
export const isClosed = (e: Entry) => closed.includes(e.values.status);
const isSent = (e: Entry) => e.values.status === "Enviada";
const lines = (text = "") => [
  ...new Set(
    text
      .split("\n")
      .map((x) => x.trim())
      .filter(Boolean),
  ),
];
/** Un requisito por línea, con los que ya tienes. */
export function requirementsOf(e: Entry) {
  const ready = new Set(lines(e.values.ready));
  return lines(e.values.requirements).map((text) => ({
    text,
    ready: ready.has(text),
  }));
}
/** Marcar el primer requisito significa que ya la estás preparando. */
export function toggleRequirement(e: Entry, text: string): Entry {
  const list = requirementsOf(e).map((r) =>
    r.text === text ? { ...r, ready: !r.ready } : r,
  );
  const ready = list.filter((r) => r.ready).map((r) => r.text);
  const status =
    ready.length && ["Por revisar", "En espera"].includes(e.values.status)
      ? "Preparando"
      : e.values.status;
  return { ...e, values: { ...e.values, ready: ready.join("\n"), status } };
}
const byDue = (a: Entry, b: Entry) =>
  (a.values.due || "9999").localeCompare(b.values.due || "9999");
export function openOpportunities(entries: Entry[], today: string) {
  const open = entries.filter((e) => e.kind === "opportunity" && !isClosed(e));
  const late = (e: Entry) => !!e.values.due && e.values.due < today;
  const pending = open.filter((e) => !isSent(e)).sort(byDue);
  return {
    pending: pending.filter((e) => !late(e)),
    sent: open.filter(isSent).sort(byDue),
    late: pending.filter(late),
  };
}
/** Las que cierran en una semana y todavía no envías. */
export const soonOpportunities = (entries: Entry[], today: string) =>
  openOpportunities(entries, today).pending.filter(
    (e) => e.values.due && daysBetween(today, e.values.due) <= 7,
  );
export function closingText(due: string, today: string, short: string) {
  if (!due) return "Sin fecha límite";
  const days = daysBetween(today, due);
  if (days < 0) return `Cerró el ${short}`;
  if (days === 0) return "Cierra hoy";
  return days === 1 ? "Cierra mañana" : `Cierra en ${days} días, ${short}`;
}
