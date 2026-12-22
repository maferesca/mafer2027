import type { Entry } from "./schema";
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
      values.title = values.type === "Gasto" ? values.category : values.type;
    if (entry.kind === "budget") values.title = `Semana del ${values.week}`;
    if (entry.kind === "moduleSetting")
      values.title = moduleLabels[values.module] ?? values.module;
    if (entry.kind === "choreDone")
      values.title =
        entries.find((e) => e.id === values.chore)?.values.title ?? "";
  }
  if (entry.kind === "movement" && values.type !== "Gasto")
    values.category = "Otros";
  return { ...entry, values };
}
