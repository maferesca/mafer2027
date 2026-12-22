import type { Data } from "./data.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  emptyData,
  addVersion,
  dayBlocks,
  parseBackup,
  backupText,
  validDate,
} from "./data.ts";
const block = { id: "one", title: "Prueba", time: "09:00", days: [1] };
test("las versiones respetan fechas anteriores y días de repetición", () => {
  let data = addVersion(emptyData(), "2027-01-04", [block], "2027-01-01");
  data = addVersion(
    data,
    "2027-01-11",
    [{ ...block, title: "Nueva" }],
    "2027-01-01",
  );
  assert.equal(dayBlocks(data, "2027-01-04")[0]?.title, "Prueba");
  assert.equal(dayBlocks(data, "2027-01-11")[0]?.title, "Nueva");
  assert.deepEqual(dayBlocks(data, "2027-01-05"), []);
  assert.throws(() => addVersion(data, "2027-01-04", [], "2027-01-01"));
  assert.throws(() => addVersion(data, "2026-12-31", [], "2027-01-01"));
});
test("un día libre conserva la plantilla y otros días", () => {
  const data = addVersion(emptyData(), "2027-01-04", [block], "2027-01-01");
  data.overrides.push({ date: "2027-01-04", blocks: [] });
  assert.deepEqual(dayBlocks(data, "2027-01-04"), []);
  assert.equal(dayBlocks(data, "2027-01-11").length, 1);
  assert.equal(data.versions[0].blocks.length, 1);
});
test("respaldo de ida y vuelta y rechazo de estructura desconocida", () => {
  const data = addVersion(emptyData(), "2027-01-04", [block], "2027-01-01");
  assert.deepEqual(parseBackup(backupText(data)), data);
  assert.throws(() => parseBackup("{"));
  assert.throws(() =>
    parseBackup(backupText(data).replace('"version": 3', '"version": 99')),
  );
  assert.throws(() => parseBackup(backupText(data).replace("09:00", "25:00")));
  assert.throws(() =>
    parseBackup(backupText(data).replace("2027-01-04", "2027-02-30")),
  );
  assert.equal(validDate("2027-02-29"), false);
  assert.equal(validDate("2028-02-29"), true);
});

test("los datos y respaldos anteriores migran sin perder la agenda", async () => {
  const { migrateData } = await import("./data.ts");
  const legacy = {
    versions: [{ id: "v1", from: "2027-01-01", blocks: [block] }],
    overrides: [],
  };
  const migrated = migrateData(legacy);
  assert.deepEqual(migrated.versions, legacy.versions);
  assert.deepEqual(migrated.habits, []);
  assert.deepEqual(
    parseBackup(
      JSON.stringify({
        app: "mafer2027",
        version: 1,
        exportedAt: "2027-01-01T00:00:00Z",
        data: legacy,
      }),
    ),
    migrated,
  );
  assert.throws(() => migrateData({ ...legacy, unknown: [] }));
});

test("sesiones: un registro por fecha, descansos y límites de semana", async () => {
  const { putHabitRecord, habitProgress } = await import("./data.ts");
  const habit = {
    id: "h1",
    name: "Ejemplo",
    kind: "sessions" as const,
    target: 4,
    unit: "sesiones",
    from: "2027-01-01",
  };
  let data: Data = { ...emptyData(), habits: [habit] };
  const put = (date: string, value: number, paused = false) => {
    data = putHabitRecord(
      data,
      { habitId: habit.id, date, value, paused },
      "2027-01-31",
    );
  };
  put("2027-01-04", 1);
  put("2027-01-04", 1);
  put("2027-01-05", 1);
  put("2027-01-06", 1, true);
  assert.equal(data.habitRecords.length, 3);
  assert.equal(habitProgress(data, habit, "2027-01-10").value, 2);
  put("2027-01-06", 1, false);
  assert.equal(habitProgress(data, habit, "2027-01-10").value, 3);
  assert.equal(habitProgress(data, habit, "2027-01-11").value, 0);
  assert.throws(() =>
    putHabitRecord(
      data,
      { habitId: "missing", date: "2027-01-04", value: 1, paused: false },
      "2027-01-31",
    ),
  );
  assert.throws(() =>
    putHabitRecord(
      data,
      { habitId: habit.id, date: "2027-02-01", value: 1, paused: false },
      "2027-01-31",
    ),
  );
});

test("cantidades y pausas sobreviven al respaldo y se rechazan valores inválidos", async () => {
  const { putHabitRecord, habitProgress } = await import("./data.ts");
  const habit = {
    id: "h2",
    name: "Ejemplo cuantitativo",
    kind: "amount" as const,
    target: 20,
    unit: "min",
    from: "2027-01-01",
  };
  let data: Data = { ...emptyData(), habits: [habit] };
  data = putHabitRecord(
    data,
    { habitId: "h2", date: "2027-01-04", value: 25.5, paused: true },
    "2027-01-31",
  );
  const restored = parseBackup(backupText(data));
  assert.deepEqual(restored, data);
  assert.deepEqual(habitProgress(restored, habit, "2027-01-04"), {
    value: 25.5,
    target: 20,
    paused: true,
  });
  assert.throws(() =>
    putHabitRecord(
      data,
      { habitId: "h2", date: "2027-01-04", value: -1, paused: false },
      "2027-01-31",
    ),
  );
  assert.throws(() =>
    parseBackup(backupText(data).replace('"target": 20', '"target": 0')),
  );
});

test("metas: completar, reabrir y eliminar conserva pendientes", async () => {
  const { putPlan, removePlan, validateData } = await import("./data.ts");
  const goal = {
    id: "goal",
    kind: "goal" as const,
    title: "Meta de prueba",
    notes: "",
    goalId: null,
    priority: "normal" as const,
    due: null,
    status: "todo" as const,
  };
  const task = {
    ...goal,
    id: "task",
    kind: "task" as const,
    goalId: "goal",
    title: "Paso de prueba",
    due: "2027-01-04",
  };
  let data = putPlan(putPlan(emptyData(), goal), task);
  data = putPlan(data, { ...task, status: "done" });
  assert.equal(data.plans.find((p) => p.id === "task")?.status, "done");
  data = putPlan(data, { ...task, status: "todo" });
  const removed = removePlan(data, "goal");
  assert.equal(removed.plans.length, 1);
  assert.equal(removed.plans[0].goalId, null);
  assert.equal(data.plans.length, 2);
  assert.throws(() =>
    validateData({ ...data, plans: [{ ...task, goalId: "unknown" }] }),
  );
  assert.throws(() => putPlan(data, { ...task, due: "2027-02-30" }));
  assert.throws(() => putPlan(data, { ...goal, goalId: "goal" }));
});

test("pendientes de hoy excluyen completados, futuros y metas", async () => {
  const { putPlan, dueTasks } = await import("./data.ts");
  const task = {
    id: "t",
    kind: "task" as const,
    title: "Prueba",
    notes: "",
    goalId: null,
    priority: "high" as const,
    due: "2027-01-04",
    status: "todo" as const,
  };
  let data = putPlan(emptyData(), task);
  data = putPlan(data, { ...task, id: "late", due: "2027-01-03" });
  data = putPlan(data, { ...task, id: "future", due: "2027-01-05" });
  data = putPlan(data, { ...task, id: "done", status: "done" });
  data = putPlan(data, { ...task, id: "goal", kind: "goal" });
  assert.deepEqual(
    dueTasks(data, "2027-01-04").map((p) => p.id),
    ["late", "t"],
  );
  assert.deepEqual(parseBackup(backupText(data)), data);
});

test("respaldo v2 preserva hábitos al añadir metas vacías", () => {
  const { plans, ...old } = emptyData();
  const migrated = parseBackup(
    JSON.stringify({
      app: "mafer2027",
      version: 2,
      exportedAt: "2027-01-01T00:00:00Z",
      data: old,
    }),
  );
  assert.deepEqual(migrated, emptyData());
  assert.throws(() =>
    parseBackup(
      JSON.stringify({
        app: "mafer2027",
        version: 3,
        exportedAt: "2027-01-01T00:00:00Z",
        data: old,
      }),
    ),
  );
});

test("carga aditiva conserva registros y no duplica el mismo archivo", async () => {
  const { mergeData, putPlan, putHabitRecord } = await import("./data.ts");
  const plan = {
    id: "goal",
    kind: "goal" as const,
    title: "Meta",
    notes: "",
    goalId: null,
    priority: "normal" as const,
    due: null,
    status: "todo" as const,
  };
  const incoming = putPlan(emptyData(), plan);
  const current = putPlan(emptyData(), { ...plan, status: "done" });
  const merged = mergeData(current, incoming);
  assert.equal(merged.plans[0].status, "done");
  assert.deepEqual(mergeData(merged, incoming), merged);
  const h = {
    id: "h",
    name: "Hábito",
    kind: "check" as const,
    target: 1,
    unit: "vez",
    from: "2027-01-01",
  };
  const withHabit = { ...emptyData(), habits: [h] };
  const recorded = putHabitRecord(
    withHabit,
    { habitId: "h", date: "2027-01-02", value: 1, paused: false },
    "2027-01-03",
  );
  assert.deepEqual(
    mergeData(recorded, withHabit).habitRecords,
    recorded.habitRecords,
  );
});
