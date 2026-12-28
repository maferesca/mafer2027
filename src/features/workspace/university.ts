import { shiftDay } from "./cycle.ts";
import { daysBetween } from "./finance.ts";
import { weightedGrade } from "./schema.ts";
import type { Entry } from "./schema.ts";
const isDone = (e: Entry) => e.values.status === "Hecho";
/** Un examen que ya pasó no está atrasado: solo falta su calificación. */
const isPast = (e: Entry, today: string) =>
  e.values.type === "Examen" && e.values.due < today;
export const isOpen = (e: Entry, today: string) =>
  !isDone(e) && !isPast(e, today);
const byDue = (a: Entry, b: Entry) =>
  `${a.values.due}${a.values.time || "99"}`.localeCompare(
    `${b.values.due}${b.values.time || "99"}`,
  );
/** Primero lo pendiente, de lo más cercano a lo más lejano; luego lo demás. */
export function sortDeadlines(list: Entry[], today: string) {
  const open = list.filter((e) => isOpen(e, today)).sort(byDue);
  const rest = list
    .filter((e) => !isOpen(e, today))
    .sort(byDue)
    .reverse();
  return [...open, ...rest];
}
/** Lo que conviene ver en Hoy: exámenes a siete días y lo demás a tres. */
export function soonDeadlines(entries: Entry[], today: string) {
  return sortDeadlines(
    entries.filter(
      (e) =>
        e.kind === "exam" &&
        isOpen(e, today) &&
        e.values.due <= shiftDay(today, e.values.type === "Examen" ? 7 : 3),
    ),
    today,
  );
}
export function deadlineText(e: Entry, today: string, short: string) {
  const days = daysBetween(today, e.values.due);
  const hour = e.values.time ? `, ${e.values.time}` : "";
  if (isDone(e)) return short;
  if (isPast(e, today)) return `Fue el ${short}`;
  if (days < 0) return `Atrasado, era el ${short}`;
  if (days === 0) return `Hoy${hour}`;
  return days === 1 ? `Mañana${hour}` : `En ${days} días, ${short}${hour}`;
}
/** Lo que llevas en una materia y lo que falta para la meta. */
export function gradeSummary(entries: Entry[], subject: Entry) {
  const items = entries.filter(
    (e) =>
      e.kind === "exam" &&
      e.values.subject === subject.id &&
      // Una tarea sin porcentaje no cuenta como evaluación.
      (Number(e.values.weight) > 0 || e.values.type !== "Tarea"),
  );
  const weight = (list: Entry[]) =>
    list.reduce((s, e) => s + Number(e.values.weight), 0);
  const graded = items.filter((e) => e.values.grade !== "");
  const total = weight(items);
  const used = weight(graded);
  const points = graded.reduce(
    (s, e) => s + (Number(e.values.weight) * Number(e.values.grade)) / 100,
    0,
  );
  const rest = 100 - used;
  // Tolerancia para porcentajes como 33.33 + 33.33 + 33.34.
  const closed = rest < 0.05;
  const goal = subject.values.goal ? Number(subject.values.goal) : null;
  return {
    items: [...items].sort(byDue),
    total,
    excess: total > 100.05,
    used,
    /** Promedio de lo ya calificado. */
    current: used ? (points / used) * 100 : null,
    closed,
    goal,
    /** Lo que se necesita, en promedio, en lo que falta por calificar. */
    needed:
      goal === null || closed
        ? null
        : Math.max(0, ((goal - points) / rest) * 100),
    /** Lo máximo que todavía se puede alcanzar. */
    best: Math.min(100, points + Math.max(0, rest)),
  };
}
/** Un decimal como mucho, redondeado hacia arriba para no quedarse corto. */
export const gradeText = (n: number, up = false) =>
  String(up ? Math.ceil(n * 10 - 1e-6) / 10 : Math.round(n * 10) / 10);

/* Historial */
export const semesterKey = (name: string) => name.trim().toLowerCase();
const ordinals = [
  "primer",
  "segundo",
  "tercer",
  "cuarto",
  "quinto",
  "sexto",
  "s[eé]ptimo",
  "octavo",
  "noveno",
  "d[eé]cimo",
];
/** «Primer semestre» se ordena como «1 semestre». */
const sortable = (name: string) =>
  ordinals.reduce(
    (s, word, i) => s.replace(new RegExp(`^${word}o?(?![a-zé])`), `${i + 1}`),
    semesterKey(name),
  );
export function semesterNames(entries: Entry[]) {
  const names = new Map<string, string>();
  for (const e of entries) {
    const name =
      e.kind === "subject"
        ? e.values.semester
        : e.kind === "semester"
          ? e.values.title
          : "";
    if (name && !names.has(semesterKey(name)))
      names.set(semesterKey(name), name.trim());
  }
  return [...names.values()].sort((a, b) =>
    sortable(a).localeCompare(sortable(b), "es", { numeric: true }),
  );
}
export function semesterSummary(entries: Entry[], name: string) {
  const key = semesterKey(name);
  const subjects = entries.filter(
    (e) => e.kind === "subject" && semesterKey(e.values.semester) === key,
  );
  const direct =
    entries.find(
      (e) => e.kind === "semester" && semesterKey(e.values.title) === key,
    ) ?? null;
  const graded = subjects.filter((e) => e.values.grade !== "").length;
  const sum = subjects.reduce((s, e) => s + Number(e.values.credits), 0);
  return {
    name,
    subjects,
    graded,
    direct,
    /** El promedio anotado manda sobre el calculado con las materias. */
    average: direct
      ? Number(direct.values.average)
      : weightedGrade(
          subjects.map((e) => ({
            ...e,
            values: { ...e.values, semester: key },
          })),
          key,
        ),
    credits: Number(direct?.values.credits) || sum || null,
    complete: !!direct || graded === subjects.length,
  };
}
/** Promedio general: solo cuentan los semestres terminados. */
export function universityHistory(entries: Entry[]) {
  const semesters = semesterNames(entries).map((name) =>
    semesterSummary(entries, name),
  );
  const closed = semesters.filter((s) => s.complete && s.average !== null);
  // Si a uno le faltan créditos, no se puede ponderar: todos pesan igual.
  const weighted = closed.every((s) => s.credits);
  const weight = (s: (typeof closed)[number]) => (weighted ? s.credits! : 1);
  const total = closed.reduce((n, s) => n + weight(s), 0);
  return {
    semesters,
    closed: closed.length,
    weighted,
    credits: closed.reduce((n, s) => n + (s.credits ?? 0), 0),
    average: total
      ? closed.reduce((n, s) => n + weight(s) * s.average!, 0) / total
      : null,
  };
}
/** Hasta dos decimales, como suele venir en una boleta. */
export const averageText = (n: number) => String(Math.round(n * 100) / 100);
