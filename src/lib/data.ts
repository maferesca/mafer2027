export interface Block {
  id: string;
  title: string;
  time: string;
  days: number[];
}
export interface RoutineVersion {
  id: string;
  from: string;
  blocks: Block[];
}
export interface Data {
  versions: RoutineVersion[];
  overrides: { date: string; blocks: Block[] }[];
}
export interface Stored {
  revision: number;
  data: Data;
}
export const emptyData = (): Data => ({ versions: [], overrides: [] });
export function localDate(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
export function validDate(v: unknown): v is string {
  return (
    typeof v === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(v) &&
    Number.isFinite(new Date(`${v}T12:00:00`).getTime()) &&
    localDate(new Date(`${v}T12:00:00`)) === v
  );
}
function obj(v: unknown, keys: string[]): v is Record<string, unknown> {
  return (
    !!v &&
    typeof v === "object" &&
    !Array.isArray(v) &&
    Object.keys(v).length === keys.length &&
    keys.every((k) => Object.hasOwn(v, k))
  );
}
function id(v: unknown): v is string {
  return typeof v === "string" && v.length > 0 && v.length <= 100;
}
function unique(v: unknown[]) {
  return new Set(v).size === v.length;
}
function blocks(v: unknown): v is Block[] {
  return (
    Array.isArray(v) &&
    v.length <= 500 &&
    v.every(
      (b) =>
        obj(b, ["id", "title", "time", "days"]) &&
        id(b.id) &&
        typeof b.title === "string" &&
        b.title.trim().length > 0 &&
        b.title.length <= 120 &&
        typeof b.time === "string" &&
        /^([01]\d|2[0-3]):[0-5]\d$/.test(b.time) &&
        Array.isArray(b.days) &&
        b.days.length > 0 &&
        b.days.every((d) => Number.isInteger(d) && d >= 0 && d <= 6) &&
        unique(b.days),
    ) &&
    unique(v.map((b) => b.id))
  );
}
export function validateData(v: unknown): Data {
  if (
    !obj(v, ["versions", "overrides"]) ||
    !Array.isArray(v.versions) ||
    !Array.isArray(v.overrides) ||
    v.versions.length > 2000 ||
    v.overrides.length > 10000 ||
    !v.versions.every(
      (x) =>
        obj(x, ["id", "from", "blocks"]) &&
        id(x.id) &&
        validDate(x.from) &&
        blocks(x.blocks),
    ) ||
    !v.overrides.every(
      (x) =>
        obj(x, ["date", "blocks"]) && validDate(x.date) && blocks(x.blocks),
    ) ||
    !unique(v.versions.map((x) => x.from)) ||
    !unique(v.versions.map((x) => x.id)) ||
    !unique(v.overrides.map((x) => x.date))
  )
    throw new Error(
      "La estructura de los datos no es válida. Revisa actividades, horas y días.",
    );
  return structuredClone(v) as unknown as Data;
}
export function templateAt(data: Data, date: string) {
  return data.versions
    .filter((v) => v.from <= date)
    .sort((a, b) => b.from.localeCompare(a.from))[0];
}
export function dayBlocks(data: Data, date: string): Block[] {
  const override = data.overrides.find((o) => o.date === date);
  const day = new Date(`${date}T12:00:00`).getDay();
  return [
    ...(override?.blocks ??
      templateAt(data, date)?.blocks.filter((b) => b.days.includes(day)) ??
      []),
  ].sort((a, b) => a.time.localeCompare(b.time));
}
export function addVersion(
  data: Data,
  from: string,
  items: Block[],
  today = localDate(),
): Data {
  if (!validDate(from) || from < today)
    throw new Error("La nueva versión debe empezar hoy o después.");
  if (data.versions.some((v) => v.from === from))
    throw new Error(
      "Ya hay una versión que empieza ese día. Elige otra fecha.",
    );
  return validateData({
    ...data,
    versions: [
      ...data.versions,
      { id: crypto.randomUUID(), from, blocks: items },
    ],
  });
}
export function backupText(data: Data) {
  return JSON.stringify(
    {
      app: "mafer2027",
      version: 1,
      exportedAt: new Date().toISOString(),
      data: validateData(data),
    },
    null,
    2,
  );
}
export function parseBackup(text: string): Data {
  let v: unknown;
  try {
    v = JSON.parse(text);
  } catch {
    throw new Error("No se pudo leer el JSON.");
  }
  if (
    !obj(v, ["app", "version", "exportedAt", "data"]) ||
    v.app !== "mafer2027" ||
    v.version !== 1 ||
    typeof v.exportedAt !== "string" ||
    !Number.isFinite(Date.parse(v.exportedAt))
  )
    throw new Error("Este respaldo no es compatible con la app.");
  return validateData(v.data);
}
