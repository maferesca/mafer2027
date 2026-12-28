import type { Data, Habit } from "../../lib/data.ts";
/** Páginas donde puede vivir un hábito. */
export const habitAreas = {
  health: "Salud",
  finances: "Finanzas",
  languages: "Idiomas",
  university: "Universidad",
  projects: "Proyectos",
  food: "Alimentación",
  home: "Hogar",
  opportunities: "Oportunidades",
};
export type HabitArea = keyof typeof habitAreas;
export const isHabitArea = (value: unknown): value is HabitArea =>
  typeof value === "string" && Object.hasOwn(habitAreas, value);
const plain = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
const clues: [HabitArea, RegExp][] = [
  [
    "languages",
    /\b(idioma|ingles|aleman|frances|italiano|portugues|japones|coreano|chino|duolingo|vocabulario)/,
  ],
  ["finances", /\b(ahorr|gasto|dinero|presupuesto|finanza)/],
  [
    "home",
    /\b(limpi|orden|planta|regar|lavar (ropa|trastes|platos)|tender|barrer|trapear|trastes|casa\b)/,
  ],
  [
    "food",
    /\b(cocin|desayun|comer|comida|cenar|fruta|verdura|proteina|lonche)/,
  ],
  ["university", /\b(estudi|tarea|universidad|clase|repasar|examen)/],
  ["projects", /\b(proyecto|programar|codigo)/],
];
/** Página sugerida por el nombre; Salud si no hay pistas. */
export function guessArea(name: string): HabitArea {
  const text = plain(name);
  return clues.find(([, clue]) => clue.test(text))?.[0] ?? "health";
}
/** Los hábitos sin página elegida usan la sugerida. */
export const habitArea = (habit: Habit): HabitArea =>
  habit.area ?? guessArea(habit.name);
/** El hábito que se marca solo al hacer una rutina de ejercicio. */
export const exerciseHabit = (data: Data, date: string) =>
  data.habits.find(
    (h) =>
      h.kind !== "amount" &&
      h.from <= date &&
      habitArea(h) === "health" &&
      /\b(ejercicio|entren|gym\b|gimnasio)/.test(plain(h.name)),
  );
/** El hábito de cantidad de agua que comparte el vaso de Salud. */
export const waterHabit = (data: Data, date: string) =>
  data.habits.find(
    (h) =>
      h.kind === "amount" &&
      h.from <= date &&
      habitArea(h) === "health" &&
      /\bagua\b/.test(plain(h.name)),
  );
