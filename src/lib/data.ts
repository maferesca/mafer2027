import { validEntries } from "../features/workspace/schema.ts";
import { isHabitArea } from "../features/habits/areas.ts";
import type { HabitArea } from "../features/habits/areas.ts";
import { validVision } from "../features/vision/board.ts";
import type { VisionItem } from "../features/vision/board.ts";
import type { Entry } from "../features/workspace/schema.ts";
export interface Block {
  id: string;
  title: string;
  time: string;
  days: number[];
  choices?: string[];
}
export interface RoutineVersion {
  id: string;
  from: string;
  blocks: Block[];
}
export interface Habit {
  id: string;
  name: string;
  kind: "check" | "amount" | "sessions";
  target: number;
  unit: string;
  from: string;
  /** Página donde vive; si falta, se sugiere por el nombre. */
  area?: HabitArea;
}
export interface HabitRecord {
  habitId: string;
  date: string;
  value: number;
  paused: boolean;
}
export interface PlanItem {
  id: string;
  kind: "goal" | "task";
  title: string;
  notes: string;
  goalId: string | null;
  priority: "high" | "normal" | "low";
  due: string | null;
  status: "todo" | "doing" | "done";
}
export interface Data {
  vision: VisionItem[];
  entries: Entry[];
  plans: PlanItem[];
  habits: Habit[];
  habitRecords: HabitRecord[];
  versions: RoutineVersion[];
  overrides: { date: string; blocks: Block[] }[];
}
export interface Stored {
  revision: number;
  data: Data;
}
export const emptyData = (): Data => ({
  vision: [],
  entries: [],
  plans: [],
  versions: [],
  overrides: [],
  habits: [],
  habitRecords: [],
});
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
        (obj(b, ["id", "title", "time", "days"]) ||
          obj(b, ["id", "title", "time", "days", "choices"])) &&
        (!Object.hasOwn(b, "choices") ||
          (Array.isArray(b.choices) &&
            b.choices.length > 0 &&
            b.choices.length <= 12 &&
            b.choices.every(
              (c) =>
                typeof c === "string" && c.trim().length > 0 && c.length <= 120,
            ) &&
            unique(b.choices))) &&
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
    !obj(v, [
      "versions",
      "overrides",
      "habits",
      "habitRecords",
      "plans",
      "entries",
      "vision",
    ]) ||
    !validVision(v.vision) ||
    !validEntries(v.entries) ||
    !validPlans(v.plans) ||
    !validHabits(v.habits, v.habitRecords) ||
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
      "No se pudieron validar los datos. Revisa fechas, importes, campos obligatorios y vínculos.",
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
      version: 6,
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
    (v.version !== 1 &&
      v.version !== 2 &&
      v.version !== 3 &&
      v.version !== 4 &&
      v.version !== 5 &&
      v.version !== 6) ||
    typeof v.exportedAt !== "string" ||
    !Number.isFinite(Date.parse(v.exportedAt))
  )
    throw new Error("Este respaldo no es compatible con la app.");
  if (v.version === 6) return validateData(v.data);
  // El formato 5 ya era completo: solo le falta el tablero.
  if (v.version === 5)
    return validateData({ ...(v.data as object | null), vision: [] });
  return migrateData(v.data);
}

function validHabits(habits: unknown, records: unknown): boolean {
  if (
    !Array.isArray(habits) ||
    habits.length > 500 ||
    !Array.isArray(records) ||
    records.length > 100000
  )
    return false;
  if (
    !habits.every(
      (h) =>
        (obj(h, ["id", "name", "kind", "target", "unit", "from"]) ||
          (obj(h, ["id", "name", "kind", "target", "unit", "from", "area"]) &&
            isHabitArea(h.area))) &&
        id(h.id) &&
        typeof h.name === "string" &&
        h.name.trim().length > 0 &&
        h.name.length <= 80 &&
        ["check", "amount", "sessions"].includes(h.kind as string) &&
        typeof h.target === "number" &&
        Number.isFinite(h.target) &&
        h.target > 0 &&
        h.target <= 1000000 &&
        (h.kind !== "check" || h.target === 1) &&
        (h.kind !== "sessions" ||
          (Number.isInteger(h.target) && h.target <= 7)) &&
        typeof h.unit === "string" &&
        h.unit.trim().length > 0 &&
        h.unit.length <= 24 &&
        validDate(h.from),
    ) ||
    !unique(habits.map((h) => h.id))
  )
    return false;
  return (
    records.every((r) => {
      if (
        !obj(r, ["habitId", "date", "value", "paused"]) ||
        !validDate(r.date) ||
        typeof r.value !== "number" ||
        !Number.isFinite(r.value) ||
        r.value < 0 ||
        r.value > 1000000 ||
        typeof r.paused !== "boolean"
      )
        return false;
      const h = habits.find((h) => h.id === r.habitId);
      return (
        h &&
        r.date >= h.from &&
        (h.kind === "amount" || r.value === 0 || r.value === 1)
      );
    }) && unique(records.map((r) => `${r.habitId}|${r.date}`))
  );
}
// Compatibility is explicit: unknown fields are never discarded.
export function migrateData(value: unknown): Data {
  const keys = ["versions", "overrides"];
  const added = [
    ["habits", "habitRecords"],
    ["plans"],
    ["entries"],
    ["vision"],
  ];
  for (let i = 0; i < added.length; i++) {
    if (obj(value, keys))
      return validateData({
        ...value,
        ...Object.fromEntries(
          added
            .slice(i)
            .flat()
            .map((k) => [k, []]),
        ),
      });
    keys.push(...added[i]);
  }
  return validateData(value);
}
export function weekStart(date: string): string {
  const d = new Date(`${date}T12:00:00`);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return localDate(d);
}
export function habitProgress(
  data: Data,
  habit: Habit,
  date: string,
): { value: number; target: number; paused: boolean } {
  const record = data.habitRecords.find(
    (r) => r.habitId === habit.id && r.date === date,
  );
  if (habit.kind === "sessions") {
    const start = weekStart(date);
    // A session counts once per date; future entries are not allowed through the UI.
    const value = data.habitRecords.filter(
      (r) =>
        r.habitId === habit.id &&
        weekStart(r.date) === start &&
        !r.paused &&
        r.value > 0,
    ).length;
    return { value, target: habit.target, paused: record?.paused ?? false };
  }
  return {
    value: record?.value ?? 0,
    target: habit.target,
    paused: record?.paused ?? false,
  };
}
export function putHabitRecord(
  data: Data,
  record: HabitRecord,
  today = localDate(),
): Data {
  if (record.date > today)
    throw new Error("Los registros se guardan para hoy o fechas anteriores.");
  return validateData({
    ...data,
    habitRecords: [
      ...data.habitRecords.filter(
        (r) => r.habitId !== record.habitId || r.date !== record.date,
      ),
      record,
    ],
  });
}

function validPlans(value: unknown): boolean {
  if (
    !Array.isArray(value) ||
    value.length > 10000 ||
    !unique(value.map((p) => p?.id))
  )
    return false;
  return value.every(
    (p) =>
      obj(p, [
        "id",
        "kind",
        "title",
        "notes",
        "goalId",
        "priority",
        "due",
        "status",
      ]) &&
      id(p.id) &&
      ["goal", "task"].includes(p.kind as string) &&
      typeof p.title === "string" &&
      p.title.trim().length > 0 &&
      p.title.length <= 120 &&
      typeof p.notes === "string" &&
      p.notes.length <= 2000 &&
      ["high", "normal", "low"].includes(p.priority as string) &&
      ["todo", "doing", "done"].includes(p.status as string) &&
      (p.due === null || validDate(p.due)) &&
      (p.goalId === null ||
        (p.kind === "task" &&
          value.some((g) => g?.id === p.goalId && g?.kind === "goal"))),
  );
}
export function putPlan(data: Data, item: PlanItem): Data {
  return validateData({
    ...data,
    plans: [...data.plans.filter((p) => p.id !== item.id), item],
  });
}
export function removePlan(data: Data, id: string): Data {
  return validateData({
    ...data,
    plans: data.plans
      .filter((p) => p.id !== id)
      .map((p) => (p.goalId === id ? { ...p, goalId: null } : p)),
  });
}
export function dueTasks(data: Data, date = localDate()): PlanItem[] {
  return data.plans
    .filter(
      (p) =>
        p.kind === "task" &&
        p.status !== "done" &&
        p.due !== null &&
        p.due <= date,
    )
    .sort((a, b) => a.due!.localeCompare(b.due!));
}

// Additive import: existing entries and date exceptions always win.
export function mergeData(current: Data, incoming: Data): Data {
  validateData(current);
  validateData(incoming);
  return validateData({
    vision: [
      ...current.vision,
      ...incoming.vision.filter(
        (v) => !current.vision.some((c) => c.id === v.id),
      ),
    ],
    entries: [
      ...current.entries,
      ...incoming.entries.filter(
        (e) =>
          !current.entries.some(
            (c) =>
              c.id === e.id ||
              (c.kind === "budget" &&
                e.kind === "budget" &&
                c.values.week === e.values.week),
          ),
      ),
    ],
    versions: [
      ...current.versions,
      ...incoming.versions.filter(
        (v) =>
          !current.versions.some((c) => c.id === v.id || c.from === v.from),
      ),
    ],
    overrides: [
      ...current.overrides,
      ...incoming.overrides.filter(
        (v) => !current.overrides.some((c) => c.date === v.date),
      ),
    ],
    habits: [
      ...current.habits,
      ...incoming.habits.filter(
        (v) => !current.habits.some((c) => c.id === v.id),
      ),
    ],
    habitRecords: [
      ...current.habitRecords,
      ...incoming.habitRecords.filter(
        (v) =>
          !current.habitRecords.some(
            (c) => c.habitId === v.habitId && c.date === v.date,
          ),
      ),
    ],
    plans: [
      ...current.plans,
      ...incoming.plans.filter(
        (v) => !current.plans.some((c) => c.id === v.id),
      ),
    ],
  });
}

export function updateRoutineVersions(current: Data, incoming: Data): Data {
  validateData(current);
  validateData(incoming);
  return validateData({
    ...current,
    versions: [
      ...current.versions.filter(
        (v) =>
          !incoming.versions.some((n) => n.id === v.id || n.from === v.from),
      ),
      ...incoming.versions,
    ],
  });
}

export function chooseBlock(
  data: Data,
  date: string,
  id: string,
  title: string,
): Data {
  const blocks = dayBlocks(data, date);
  const block = blocks.find((b) => b.id === id);
  if (!block || !block.choices?.includes(title))
    throw new Error("Elige una de las alternativas del bloque.");
  return validateData({
    ...data,
    overrides: [
      ...data.overrides.filter((d) => d.date !== date),
      { date, blocks: blocks.map((b) => (b.id === id ? { ...b, title } : b)) },
    ],
  });
}
