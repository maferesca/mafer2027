import { shiftDay } from "./cycle.ts";
import type { Entry } from "./schema.ts";
export const stages = [
  "Por definir",
  "Idea",
  "Validación",
  "Desarrollo",
  "En campo",
  "Finalizado",
];
const isDone = (e: Entry) => e.values.status === "Hecho";
export const isFinished = (project: Entry) =>
  project.values.stage === "Finalizado";
export const nextStage = (project: Entry): string | undefined =>
  stages[stages.indexOf(project.values.stage) + 1];
/** Primero lo pendiente: con fecha, por fecha; sin fecha, como se agregó. */
export function sortSteps(steps: Entry[]) {
  const open = steps
    .filter((e) => !isDone(e))
    .sort((a, b) =>
      (a.values.date || "9999").localeCompare(b.values.date || "9999"),
    );
  return [...open, ...steps.filter(isDone)];
}
export function projectSummary(entries: Entry[], project: Entry) {
  const steps = sortSteps(
    entries.filter(
      (e) => e.kind === "projectTask" && e.values.project === project.id,
    ),
  );
  const done = steps.filter(isDone);
  return { open: steps.filter((e) => !isDone(e)), done, total: steps.length };
}
/** Pasos para ver en Hoy. Los de hace más de una semana ya no se insisten. */
export function soonSteps(entries: Entry[], today: string) {
  const active = new Set(
    entries
      .filter((e) => e.kind === "project" && !isFinished(e))
      .map((e) => e.id),
  );
  return sortSteps(
    entries.filter(
      (e) =>
        e.kind === "projectTask" &&
        !isDone(e) &&
        active.has(e.values.project) &&
        e.values.date >= shiftDay(today, -7) &&
        e.values.date <= shiftDay(today, 1),
    ),
  );
}
export const newStep = (project: string, title: string): Entry => ({
  id: crypto.randomUUID(),
  kind: "projectTask",
  values: { title, project, date: "", status: "Pendiente", notes: "" },
});
/** Borra un proyecto junto con sus pasos. */
export const dropProject = (entries: Entry[], id: string) =>
  entries.filter(
    (e) =>
      e.id !== id && !(e.kind === "projectTask" && e.values.project === id),
  );
