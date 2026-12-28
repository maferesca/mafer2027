import { shiftDay } from "./cycle.ts";
import type { Entry } from "./schema.ts";
import { menuFor } from "./schema.ts";
export const meals = ["Desayuno", "Comida", "Cena"];
const dayNames = [
  "Domingo",
  "Lunes",
  "Martes",
  "Miércoles",
  "Jueves",
  "Viernes",
  "Sábado",
];
export const dayOf = (date: string) =>
  dayNames[new Date(`${date}T12:00:00`).getDay()];
/** Un espacio del menú, como «2027-01-04|Cena». */
export interface Slot {
  date: string;
  meal: string;
}
export const slotKey = ({ date, meal }: Slot) => `${date}|${meal}`;
export function parseSlot(key: string): Slot {
  const [date, meal] = key.split("|");
  return { date, meal };
}
export const mealAt = (entries: Entry[], { date, meal }: Slot) =>
  menuFor(entries, date).find((e) => e.values.meal === meal) ?? null;
/** Lo que toca cada semana en ese espacio, sin contar cambios de fecha. */
export const weeklyAt = (entries: Entry[], { date, meal }: Slot) =>
  entries.find(
    (e) =>
      e.kind === "menu" &&
      !e.values.date &&
      e.values.meal === meal &&
      e.values.day === dayOf(date),
  ) ?? null;
const isChange = (e: Entry, slot: Slot) =>
  e.kind === "menu" &&
  e.values.date === slot.date &&
  e.values.meal === slot.meal;
/** Quita el cambio de una fecha; vuelve lo de cada semana, si hay. */
export const resetSlot = (entries: Entry[], slot: Slot) =>
  entries.filter((e) => !isChange(e, slot));
const same = (a: Entry, b: Entry) =>
  ["title", "recipe", "notes"].every((k) => a.values[k] === b.values[k]);
/** Pone algo (o nada) en un espacio, solo para esa fecha. */
export function setSlot(
  entries: Entry[],
  slot: Slot,
  content: Entry | null,
): Entry[] {
  const rest = resetSlot(entries, slot);
  const weekly = weeklyAt(entries, slot);
  if (content ? weekly && same(weekly, content) : !weekly) return rest;
  const { title, recipe, notes } = content?.values ?? {
    title: "Sin planear",
    recipe: "",
    notes: "",
  };
  return [
    ...rest,
    {
      id: crypto.randomUUID(),
      kind: "menu",
      values: {
        title,
        day: dayOf(slot.date),
        meal: slot.meal,
        recipe,
        date: slot.date,
        notes,
        ...(content ? {} : { skip: "Sí" }),
      },
    },
  ];
}
/** Mueve una comida; si el destino está ocupado, se intercambian. */
export function moveMeal(entries: Entry[], from: Slot, to: Slot) {
  const moved = mealAt(entries, from);
  if (!moved || slotKey(from) === slotKey(to)) return entries;
  const other = mealAt(entries, to);
  return setSlot(setSlot(entries, to, moved), from, other);
}
/** Guarda una comida del formulario sobre un espacio que se había vaciado. */
export const saveMeal = (entries: Entry[], entry: Entry) =>
  entries.filter(
    (e) =>
      !(
        entry.values.date &&
        e.values.skip &&
        e.id !== entry.id &&
        isChange(e, { date: entry.values.date, meal: entry.values.meal })
      ),
  );
/* Compras */
const generated = /^shop-.+-(\d{4}-\d{2}-\d{2})-\d+$/;
/**
 * Lista de siete días a partir de las recetas. Al repetirla quita lo pendiente
 * que ya no está en el menú y no vuelve a pedir lo comprado.
 */
export function shoppingList(entries: Entry[], from: string): Entry[] | null {
  const days = Array.from({ length: 7 }, (_, i) => shiftDay(from, i));
  const wanted = days.flatMap((date) =>
    menuFor(entries, date).flatMap((menu) => {
      const recipe = entries.find((e) => e.id === menu.values.recipe);
      return (recipe?.values.ingredients ?? "")
        .split("\n")
        .filter((line) => line.trim())
        .map((line, i): Entry => ({
          id: `shop-${menu.id}-${date}-${i}`,
          kind: "shopping",
          values: {
            title: line.trim(),
            status: "Por comprar",
            notes: `Para ${menu.values.title}`,
          },
        }));
    }),
  );
  if (!wanted.length) return null;
  const inRange = (e: Entry) =>
    e.kind === "shopping" && days.includes(generated.exec(e.id)?.[1] ?? "");
  const ids = new Set(wanted.map((e) => e.id));
  const kept = entries.filter(
    (e) => !inRange(e) || e.values.status === "Comprado" || ids.has(e.id),
  );
  const keptIds = new Set(kept.map((e) => e.id));
  // Lo comprado para un platillo que cambió de día cuenta en su día nuevo.
  const bought = kept.filter((e) => inRange(e) && !ids.has(e.id));
  const added = wanted.filter((e) => {
    if (keptIds.has(e.id)) return false;
    const i = bought.findIndex(
      (b) =>
        b.values.notes === e.values.notes &&
        (b.values.title === e.values.title ||
          b.values.title.startsWith(`${e.values.title} · 20`)),
    );
    if (i < 0) return true;
    bought.splice(i, 1);
    return false;
  });
  return [...kept, ...added];
}
