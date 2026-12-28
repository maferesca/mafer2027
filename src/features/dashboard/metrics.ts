import { habitArea } from "../habits/areas.ts";
import type { HabitArea } from "../habits/areas.ts";
import {
  dayBlocks,
  habitProgress,
  localDate,
  weekStart,
} from "../../lib/data.ts";
import type { Data, Habit } from "../../lib/data.ts";
import { financeSummary, menuFor, weightedGrade } from "../workspace/schema.ts";
import {
  averageText,
  semesterSummary,
  universityHistory,
} from "../workspace/university.ts";
export function dailyHabits(data: Data, date: string, area?: HabitArea) {
  const habits = data.habits
    .filter((h) => !area || habitArea(h) === area)
    .filter((h) => h.from <= date && h.kind !== "sessions")
    .filter((h) => !habitProgress(data, h, date).paused);
  return {
    value: habits.filter((h) => {
      const p = habitProgress(data, h, date);
      return p.value >= p.target;
    }).length,
    target: habits.length,
  };
}
export function areaMetric(
  data: Data,
  id: string,
  date: string,
): { value: number; target?: number; label: string; detail: string } {
  const e = data.entries;
  if (id === "health") {
    const n = e.filter(
      (x) => x.kind === "health" && x.values.date === date,
    ).length;
    return {
      value: n,
      label: "registros hoy",
      detail: "Registros de salud de esta fecha",
    };
  }
  if (id === "learning") {
    const n = e
      .filter(
        (x) =>
          x.kind === "language" && weekStart(x.values.date) === weekStart(date),
      )
      .reduce((s, x) => s + Number(x.values.minutes), 0);
    const semester = e.filter((x) => x.kind === "subject").at(-1)
      ?.values.semester;
    const grade = semester ? weightedGrade(e, semester) : null;
    return {
      value: n,
      label: "min esta semana",
      detail:
        grade !== null
          ? `Promedio ${semester}: ${grade.toFixed(1)}`
          : "Idiomas y universidad",
    };
  }
  if (id === "projects") {
    const tasks = e.filter((x) => x.kind === "projectTask");
    return {
      value: tasks.filter((x) => x.values.status === "Hecho").length,
      target: tasks.length,
      label: "actividades hechas",
      detail: `${e.filter((x) => x.kind === "project").length} proyectos`,
    };
  }
  if (id === "finances") {
    const f = financeSummary(e, weekStart(date));
    return {
      value: f.saving / 100,
      target: f.hasBudget && f.ideal > 0 ? f.ideal / 100 : undefined,
      label: "MXN ahorro neto",
      detail: f.hasBudget
        ? `Meta semanal $${f.ideal / 100}`
        : "Sin meta semanal configurada",
    };
  }
  if (id === "food")
    return {
      value: menuFor(e, date).length,
      target: 3,
      label: "comidas planeadas",
      detail: "Menú para esta fecha",
    };
  if (id === "home") {
    const day = [
      "Domingo",
      "Lunes",
      "Martes",
      "Miércoles",
      "Jueves",
      "Viernes",
      "Sábado",
    ][new Date(`${date}T12:00:00`).getDay()];
    const chores = e.filter(
      (x) =>
        x.kind === "chore" &&
        (x.values.day === "Diario" || x.values.day === day),
    );
    return {
      value: chores.filter((c) =>
        e.some(
          (x) =>
            x.kind === "choreDone" &&
            x.values.chore === c.id &&
            x.values.date === date,
        ),
      ).length,
      target: chores.length,
      label: "tareas hechas",
      detail: "Tareas programadas para esta fecha",
    };
  }
  const open = e.filter(
    (x) =>
      x.kind === "opportunity" &&
      !["No aceptada", "Cerrada"].includes(x.values.status),
  ).length;
  return {
    value: open,
    label: "en seguimiento",
    detail: "Convocatorias y experiencias",
  };
}
const money = (n: number) =>
  n.toLocaleString("es-MX", {
    style: "currency",
    currency: "MXN",
    maximumFractionDigits: 0,
  });
const count = (n: number, one: string, many: string) =>
  `${n} ${n === 1 ? one : many}`;
/** Una frase corta por ámbito para la vista general. */
export function areaLine(data: Data, id: string, date: string): string {
  if (id === "university") {
    const subjects = data.entries.filter((e) => e.kind === "subject");
    const semester = subjects.at(-1)?.values.semester;
    const grade =
      (semester ? semesterSummary(data.entries, semester).average : null) ??
      universityHistory(data.entries).average;
    return grade !== null
      ? `Promedio ${averageText(grade)}`
      : count(subjects.length, "materia", "materias");
  }
  const { value, target } = areaMetric(
    data,
    id === "languages" ? "learning" : id,
    date,
  );
  switch (id) {
    case "health": {
      const habits = dailyHabits(data, date, "health");
      return habits.target
        ? `${habits.value} de ${count(habits.target, "hábito", "hábitos")} hoy`
        : count(value, "registro hoy", "registros hoy");
    }
    case "languages":
      return `${value} min esta semana`;
    case "projects":
      return target ? `${value} de ${target} avances` : "Sin avances aún";
    case "finances":
      return `${money(value)} de ahorro esta semana`;
    case "food":
      return `${value} de 3 comidas hoy`;
    case "home":
      return target ? `${value} de ${target} tareas hoy` : "Nada para hoy";
    default:
      return `${value} en seguimiento`;
  }
}
/** Rutina y eventos de una fecha, en orden. */
export function agendaItems(data: Data, date: string) {
  return [
    ...dayBlocks(data, date).map((x) => ({
      id: x.id,
      title: x.title,
      time: x.time,
      event: false,
    })),
    ...data.entries
      .filter((x) => x.kind === "event" && x.values.date === date)
      .map((x) => ({
        id: x.id,
        title: x.values.title,
        time: x.values.time || "",
        event: true,
      })),
  ].sort((a, b) => a.time.localeCompare(b.time));
}
export function nextActivity(data: Data, date: string, time: string) {
  return agendaItems(data, date).find((x) => x.time >= time) ?? null;
}
export const daysPerPass = 7;
const maxPasses = 2;
/**
 * Racha y pases de descanso de un hábito diario, calculados del historial.
 * Siete días cumplidos seguidos dan un pase; al fallar un día se usa solo.
 * Las pausas no cuentan y el último día sigue abierto.
 */
export function habitStreak(data: Data, habit: Habit, until: string) {
  const records = new Map(
    data.habitRecords
      .filter((r) => r.habitId === habit.id)
      .map((r) => [r.date, r]),
  );
  const covered: string[] = [];
  let days = 0;
  let passes = 0;
  let run = 0;
  const day = new Date(`${habit.from}T12:00:00`);
  for (let date = habit.from; date <= until; date = localDate(day)) {
    const record = records.get(date);
    if (record && !record.paused && record.value >= habit.target) {
      days++;
      run++;
      if (run === daysPerPass) {
        run = 0;
        passes = Math.min(maxPasses, passes + 1);
      }
    } else if (!record?.paused && date < until) {
      run = 0;
      if (passes) {
        passes--;
        covered.push(date);
      } else days = 0;
    }
    day.setDate(day.getDate() + 1);
  }
  return { days, passes, covered, left: daysPerPass - run };
}
/** Paso cómodo para sumar cantidades: 1 vaso, 5 min, 250 ml. */
export function amountStep(target: number): number {
  if (target <= 1) return target;
  const steps = [1, 2, 5, 10, 25, 50, 100, 250, 500, 1000];
  const ideal = target / 8;
  return steps.reduce((best, s) =>
    Math.abs(s - ideal) < Math.abs(best - ideal) ? s : best,
  );
}
