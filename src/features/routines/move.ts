import { dayBlocks, validateData } from "../../lib/data.ts";
import type { Data } from "../../lib/data.ts";
import { agendaItems } from "../dashboard/metrics.ts";
/** Destino al soltar: otro día, una hora libre u otra actividad. */
export type Target = { date: string } | { time: string } | { swap: string };
const isEvent = (data: Data, id: string) =>
  data.entries.some((e) => e.id === id && e.kind === "event");
function setEvent(data: Data, id: string, values: Record<string, string>) {
  return {
    ...data,
    entries: data.entries.map((e) =>
      e.id === id ? { ...e, values: { ...e.values, ...values } } : e,
    ),
  };
}
function setBlocks(
  data: Data,
  date: string,
  blocks: Data["overrides"][number]["blocks"],
) {
  return {
    ...data,
    overrides: [
      ...data.overrides.filter((o) => o.date !== date),
      { date, blocks },
    ],
  };
}
function setTime(data: Data, date: string, id: string, time: string) {
  if (isEvent(data, id)) return setEvent(data, id, { time });
  return setBlocks(
    data,
    date,
    dayBlocks(data, date).map((b) => (b.id === id ? { ...b, time } : b)),
  );
}
/**
 * Mueve una actividad o evento de `date`. Las actividades de la rutina solo
 * cambian en esa fecha; la semana base se conserva.
 */
export function moveActivity(
  data: Data,
  date: string,
  id: string,
  target: Target,
): Data {
  const items = agendaItems(data, date);
  const item = items.find((x) => x.id === id);
  if (!item) return data;
  if ("time" in target)
    return item.time === target.time
      ? data
      : validateData(setTime(data, date, id, target.time));
  if ("swap" in target) {
    const other = items.find((x) => x.id === target.swap);
    if (!other?.time || other.time === item.time) return data;
    const moved = setTime(data, date, id, other.time);
    // Algo sin hora no tiene hora que dar a cambio.
    return validateData(
      item.time ? setTime(moved, date, other.id, item.time) : moved,
    );
  }
  if (target.date === date) return data;
  if (item.event)
    return validateData(setEvent(data, id, { date: target.date }));
  const block = dayBlocks(data, date).find((b) => b.id === id)!;
  const there = dayBlocks(data, target.date);
  const left = setBlocks(
    data,
    date,
    dayBlocks(data, date).filter((b) => b.id !== id),
  );
  return validateData(
    setBlocks(left, target.date, [
      ...there,
      {
        ...block,
        // La misma actividad puede repetirse ya en el día de destino.
        id: there.some((b) => b.id === id) ? crypto.randomUUID() : id,
        days: [new Date(`${target.date}T12:00:00`).getDay()],
      },
    ]),
  );
}
