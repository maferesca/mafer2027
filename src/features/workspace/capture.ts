import { localDate } from "../../lib/data.ts";
import { dayOf } from "./menu.ts";
import type { Entry } from "./schema.ts";
export const moduleLabels: Record<string, string> = {
  projects: "Proyectos",
  finances: "Finanzas",
  university: "Universidad",
  languages: "Idiomas",
  opportunities: "Oportunidades",
  food: "Alimentación",
  home: "Hogar",
  calendar: "Eventos",
};
export function completeEntry(entry: Entry, entries: Entry[]): Entry {
  const values = { ...entry.values };
  if (!values.title.trim()) {
    if (entry.kind === "movement")
      values.title =
        values.type === "Gasto"
          ? values.category
          : (entries.find((e) => e.id === values.pot)?.values.title ??
            values.type);
    if (entry.kind === "period") values.title = "Periodo";
    if (entry.kind === "budget") values.title = `Semana del ${values.week}`;
    if (entry.kind === "moduleSetting")
      values.title = moduleLabels[values.module] ?? values.module;
    if (entry.kind === "choreDone")
      values.title =
        entries.find((e) => e.id === values.chore)?.values.title ?? "";
  }
  if (entry.kind === "chore" && values.every) {
    const today = localDate();
    if (values.every === "Cada día") values.day = "Diario";
    else if (values.every === "Cada semana") {
      if (values.day === "Diario") values.day = dayOf(today);
    } else if (values.from) values.day = dayOf(values.from);
    // Sin fecha visible, una tarea nueva empieza hoy y no debe lo de antes.
    if (["Cada día", "Cada semana"].includes(values.every))
      if (values.from > today) values.from = today;
  }
  if (entry.kind === "movement" && values.type !== "Gasto")
    values.category = "Otros";
  // Si ya tiene calificación, ya se entregó.
  if (entry.kind === "exam" && values.grade) values.status = "Hecho";
  if (entry.kind === "movement") {
    // Solo el ahorro va a un frasco y solo un gasto paga un pago fijo.
    if (!values.pot || !/ahorro/i.test(values.type)) delete values.pot;
    if (values.type !== "Gasto") {
      delete values.bill;
      delete values.billDate;
    }
  }
  return { ...entry, values };
}
