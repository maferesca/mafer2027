import {
  agendaItems,
  amountStep,
  habitStreak,
} from "../features/dashboard/metrics.ts";
import { addQuick, parseQuick } from "../features/dashboard/quick.ts";
import type { Data } from "./data.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  emptyData,
  mergeData,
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
    parseBackup(backupText(data).replace('"version": 6', '"version": 99')),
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
  const { plans, entries, vision, ...old } = emptyData();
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
        version: 5,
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

test("módulos: centavos exactos, saldo planificado y ahorro neto separado", async () => {
  const { financeSummary, cents } =
    await import("../features/workspace/schema.ts");
  const budget = {
    id: "b",
    kind: "budget",
    values: {
      title: "Semana",
      week: "2027-01-04",
      personal: "2500",
      grocery: "1000",
      minimum: "500",
      ideal: "1000",
      notes: "",
    },
  };
  const movement = (
    id: string,
    type: string,
    amount: string,
    date = "2027-01-04",
  ) => ({
    id,
    kind: "movement",
    values: {
      title: id,
      date,
      account: "Personal",
      type,
      amount,
      category: "Otros",
      notes: "",
    },
  });
  const data = {
    ...emptyData(),
    entries: [
      budget,
      movement("g", "Gasto", "100.10"),
      movement("s", "Ahorro transferido", "500"),
      movement("r", "Retiro del ahorro", "100"),
      movement("future", "Gasto", "10", "2027-01-11"),
    ],
  };
  assert.equal(cents("0.29"), 29);
  const total = financeSummary(data.entries, "2027-01-04");
  assert.equal(total.personal, 199990);
  assert.equal(total.grocery, 100000);
  assert.equal(total.saving, 40000);
  assert.equal(total.expenses, 10010);
  assert.deepEqual(parseBackup(backupText(data)), data);
});
test("materias sin nota se excluyen y sustituciones del menú no cambian plantilla", async () => {
  const { weightedGrade, menuFor } =
    await import("../features/workspace/schema.ts");
  const subject = (id: string, grade: string, credits: string) => ({
    id,
    kind: "subject",
    values: {
      title: id,
      semester: "A",
      credits,
      grade,
      schedule: "",
      notes: "",
    },
  });
  assert.equal(
    weightedGrade(
      [
        subject("a", "100", "3"),
        subject("b", "80", "1"),
        subject("c", "", "5"),
      ],
      "A",
    ),
    95,
  );
  assert.equal(weightedGrade([subject("a", "0", "1")], "A"), 0);
  const menu = (id: string, date: string, title: string) => ({
    id,
    kind: "menu",
    values: {
      title,
      date,
      day: "Lunes",
      meal: "Comida",
      recipe: "",
      notes: "",
    },
  });
  const entries = [
    menu("master", "", "Base"),
    menu("override", "2027-01-04", "Cambio"),
  ];
  assert.equal(menuFor(entries, "2027-01-04")[0].values.title, "Cambio");
  assert.equal(menuFor(entries, "2027-01-11")[0].values.title, "Base");
});
test("registros de módulos rechazan referencias, enlaces y dinero inválidos", async () => {
  const { validateData } = await import("./data.ts");
  assert.throws(() =>
    validateData({
      ...emptyData(),
      entries: [{ id: "bad", kind: "unknown", values: {} }],
    }),
  );
  const movement = {
    id: "a",
    kind: "movement",
    values: {
      title: "Prueba",
      date: "2027-01-04",
      account: "Personal",
      type: "Gasto",
      amount: "1.001",
      category: "Otros",
      notes: "",
    },
  };
  assert.throws(() => validateData({ ...emptyData(), entries: [movement] }));
  const task = {
    id: "t",
    kind: "projectTask",
    values: {
      title: "Paso",
      project: "missing",
      date: "",
      status: "Hecho",
      notes: "",
    },
  };
  assert.throws(() => validateData({ ...emptyData(), entries: [task] }));
});
test("formato 3 migra metas y conserva los datos iniciales privados", () => {
  const { entries, vision, ...old } = emptyData();
  const migrated = parseBackup(
    JSON.stringify({
      app: "mafer2027",
      version: 3,
      exportedAt: "2027-01-01T00:00:00Z",
      data: old,
    }),
  );
  assert.deepEqual(migrated.entries, []);
});

test("activación por etapa y registros de tareas domésticas sin duplicados", async () => {
  const { moduleActive, validEntries } =
    await import("../features/workspace/schema.ts");
  const setting = (id: string, from: string, status: string) => ({
    id,
    kind: "moduleSetting",
    values: { title: "Etapa", module: "food", from, status, notes: "" },
  });
  const entries = [
    setting("pause", "2027-01-01", "Pausado"),
    setting("resume", "2027-02-05", "Activo"),
  ];
  assert.equal(moduleActive(entries, "food", "2027-01-31"), false);
  assert.equal(moduleActive(entries, "food", "2027-02-05"), true);
  assert.equal(moduleActive(entries, "projects", "2027-01-31"), true);
  assert.equal(
    validEntries([...entries, setting("duplicate", "2027-02-05", "Pausado")]),
    false,
  );
  const chore = {
    id: "chore",
    kind: "chore",
    values: { title: "Tarea", day: "Diario", notes: "" },
  };
  const done = {
    id: "done",
    kind: "choreDone",
    values: {
      title: "Registro",
      chore: "chore",
      date: "2027-01-04",
      notes: "",
    },
  };
  assert.equal(validEntries([chore, done]), true);
  assert.equal(
    validEntries([chore, done, { ...done, id: "duplicate" }]),
    false,
  );
});

test("panel visual usa datos reales y excluye pausas del día", async () => {
  const { dailyHabits, areaMetric, nextActivity } =
    await import("../features/dashboard/metrics.ts");
  const habit = {
    id: "h",
    name: "Prueba",
    kind: "check" as const,
    target: 1,
    unit: "vez",
    from: "2027-01-01",
  };
  const data = {
    ...emptyData(),
    habits: [habit],
    habitRecords: [
      { habitId: "h", date: "2027-01-04", value: 1, paused: true },
    ],
  };
  assert.deepEqual(dailyHabits(data, "2027-01-04"), { value: 0, target: 0 });
  assert.deepEqual(
    dailyHabits(
      { ...data, habitRecords: [{ ...data.habitRecords[0], paused: false }] },
      "2027-01-04",
    ),
    { value: 1, target: 1 },
  );
  assert.equal(areaMetric(data, "finances", "2027-01-04").target, undefined);
  assert.equal(areaMetric(data, "learning", "2027-01-04").value, 0);
  const activity = {
    id: "v",
    from: "2027-01-01",
    blocks: [
      { id: "am", title: "Temprano", time: "09:00", days: [1] },
      { id: "pm", title: "Después", time: "15:00", days: [1] },
    ],
  };
  assert.equal(
    nextActivity({ ...data, versions: [activity] }, "2027-01-04", "10:00")?.id,
    "pm",
  );
  assert.equal(
    nextActivity({ ...data, versions: [activity] }, "2027-01-04", "16:00"),
    null,
  );
});

test("captura rápida genera conceptos sin alterar títulos existentes", async () => {
  const { completeEntry } = await import("../features/workspace/capture.ts");
  const expense = {
    id: "x",
    kind: "movement",
    values: {
      title: "",
      date: "2027-01-04",
      account: "Personal",
      type: "Gasto",
      amount: "100",
      category: "Transporte",
      notes: "",
    },
  };
  assert.equal(completeEntry(expense, []).values.title, "Transporte");
  assert.equal(expense.values.title, "");
  assert.equal(
    completeEntry(
      { ...expense, values: { ...expense.values, title: "Taxi" } },
      [],
    ).values.title,
    "Taxi",
  );
  const saving = completeEntry(
    { ...expense, values: { ...expense.values, type: "Ahorro transferido" } },
    [],
  );
  assert.equal(saving.values.title, "Ahorro transferido");
  assert.equal(saving.values.category, "Otros");
});

test("vista horaria conserva minutos exactos y huecos sin inventar actividades", async () => {
  const { hourlyRows } = await import("../features/routines/hours.ts");
  const blocks = [
    { id: "a", title: "Prueba", time: "09:30", days: [1] },
    { id: "b", title: "Otra", time: "11:15", days: [1] },
  ];
  const hourly = hourlyRows(blocks, 60);
  assert.equal(hourly.find((r) => r.time === "09:00")?.blocks[0].time, "09:30");
  assert.equal(hourly.find((r) => r.time === "10:00")?.blocks.length, 0);
  assert.equal(
    hourlyRows(blocks, 30).find((r) => r.time === "11:00")?.blocks[0].time,
    "11:15",
  );
  assert.equal(hourlyRows([], 60).length, 15);
});

test("medias horas incluye inicios del último tramo nocturno", async () => {
  const { hourlyRows } = await import("../features/routines/hours.ts");
  const rows = hourlyRows(
    [{ id: "late", title: "Último bloque", time: "23:45", days: [1] }],
    30,
  );
  assert.equal(rows.at(-1)?.time, "23:30");
  assert.equal(rows.at(-1)?.blocks[0].time, "23:45");
});

test("actualizar semanas conserva registros y excepciones existentes", async () => {
  const { updateRoutineVersions } = await import("./data.ts");
  const old = addVersion(emptyData(), "2027-01-04", [block], "2027-01-01");
  old.overrides.push({ date: "2027-01-05", blocks: [] });
  const incoming = addVersion(
    emptyData(),
    "2027-01-04",
    [{ ...block, title: "Detalle nuevo" }],
    "2027-01-01",
  );
  const next = updateRoutineVersions(old, incoming);
  assert.equal(next.versions.length, 1);
  assert.equal(next.versions[0].blocks[0].title, "Detalle nuevo");
  assert.deepEqual(next.overrides, old.overrides);
  assert.equal(old.versions[0].blocks[0].title, "Prueba");
});

test("elegir alternativa modifica solo la fecha y conserva opciones", async () => {
  const { chooseBlock } = await import("./data.ts");
  const base = {
    ...block,
    title: "Opción A",
    choices: ["Opción A", "Opción B"],
  };
  const data = addVersion(emptyData(), "2027-01-04", [base], "2027-01-01");
  const next = chooseBlock(data, "2027-01-04", "one", "Opción B");
  assert.equal(dayBlocks(next, "2027-01-04")[0].title, "Opción B");
  assert.equal(dayBlocks(next, "2027-01-11")[0].title, "Opción A");
  assert.deepEqual(next.versions, data.versions);
  assert.deepEqual(parseBackup(backupText(next)), next);
  assert.throws(() =>
    chooseBlock(data, "2027-01-04", "one", "Fuera de este ámbito"),
  );
});

test("alternativas vacías o campos desconocidos se rechazan", () => {
  const data = addVersion(emptyData(), "2027-01-04", [block], "2027-01-01");
  assert.throws(() =>
    parseBackup(
      backupText(data).replace(
        '"title": "Prueba"',
        '"title": "Prueba", "choices": []',
      ),
    ),
  );
  assert.throws(() =>
    parseBackup(
      backupText(data).replace(
        '"title": "Prueba"',
        '"title": "Prueba", "unknown": []',
      ),
    ),
  );
});

test("bloques antiguos y días personalizados reciben opciones sin perder actividad", async () => {
  const { attachChoices } =
    await import("../features/routines/alternatives.ts");
  const data = addVersion(emptyData(), "2027-01-04", [block], "2027-01-01");
  const custom = {
    ...data,
    overrides: [
      { date: "2027-01-04", blocks: [{ ...block, title: "Mi cambio" }] },
    ],
  };
  const next = attachChoices(custom, "2027-01-04", "one", ["Opción nueva"]);
  assert.equal(dayBlocks(next, "2027-01-04")[0].title, "Mi cambio");
  assert.deepEqual(dayBlocks(next, "2027-01-04")[0].choices, ["Opción nueva"]);
  assert.equal(dayBlocks(next, "2027-01-11")[0].choices, undefined);
  assert.deepEqual(next.versions, data.versions);
});
test("la captura rápida entiende fechas y horas en español", () => {
  const today = "2026-12-28"; // lunes
  const read = (text: string) => parseQuick(text, "2027-02-01", today);
  const cases: [string, string, string, string][] = [
    ["dentista martes 4pm", "Dentista", "2026-12-29", "16:00"],
    [
      "Examen de química el viernes a las 10:30",
      "Examen de química",
      "2027-01-01",
      "10:30",
    ],
    ["cine hoy 7 p.m.", "Cine", "2026-12-28", "19:00"],
    ["cena mañana a las 8 de la noche", "Cena", "2026-12-29", "20:00"],
    ["café pasado mañana 9 de la mañana", "Café", "2026-12-30", "09:00"],
    ["viaje 15 de enero", "Viaje", "2027-01-15", ""],
    ["junta 3/2/2027 a las 5", "Junta", "2027-02-03", "17:00"],
    ["comprar 3 libretas", "Comprar 3 libretas", "2027-02-01", ""],
    ["correr en la mañana", "Correr en la mañana", "2027-02-01", ""],
    ["yoga lunes 12am", "Yoga", "2026-12-28", "00:00"],
    ["comida sábado mediodía", "Comida", "2027-01-02", "12:00"],
  ];
  for (const [text, title, date, time] of cases)
    assert.deepEqual(read(text), { title, date, time }, text);
  assert.equal(read("mañana 4pm"), null);
  assert.equal(read("pagar 31/2")?.title, "Pagar 31/2");
});
test("con hora crea un evento y sin hora un pendiente", () => {
  const event = addQuick(emptyData(), {
    title: "Cine",
    date: "2027-01-02",
    time: "19:00",
  });
  assert.equal(agendaItems(event, "2027-01-02")[0].title, "Cine");
  const task = addQuick(emptyData(), {
    title: "Pagar",
    date: "2027-01-02",
    time: "",
  });
  assert.equal(task.plans[0].due, "2027-01-02");
  assert.equal(task.entries.length, 0);
});
test("la racha respeta pausas y no se corta por el día abierto", () => {
  const habit = {
    id: "h",
    name: "Leer",
    kind: "check" as const,
    target: 1,
    unit: "vez",
    from: "2027-01-01",
  };
  const record = (date: string, value: number, paused = false) => ({
    habitId: "h",
    date,
    value,
    paused,
  });
  const data = {
    ...emptyData(),
    habits: [habit],
    habitRecords: [
      record("2027-01-01", 1),
      record("2027-01-03", 1),
      record("2027-01-04", 0, true),
      record("2027-01-05", 1),
    ],
  };
  assert.equal(habitStreak(data, habit, "2027-01-05").days, 2);
  assert.equal(habitStreak(data, habit, "2027-01-06").days, 2);
  assert.equal(habitStreak(data, habit, "2027-01-07").days, 0);
  assert.equal(amountStep(8), 1);
  assert.equal(amountStep(2000), 250);
});

test("las horas vacías se agrupan hasta la siguiente actividad", async () => {
  const { compactRows, hourlyRows } =
    await import("../features/routines/hours.ts");
  const rows = compactRows(
    hourlyRows([{ id: "a", title: "Clase", time: "12:30", days: [1] }], 60),
  );
  assert.deepEqual(
    rows.map((r) => [r.time, r.end, r.blocks.length]),
    [
      ["09:00", "12:30", 0],
      ["12:00", "13:00", 1],
      ["13:00", "23:00", 0],
    ],
  );
});
test("los registros rápidos de salud se actualizan sin duplicarse", async () => {
  const { healthValue, putHealth } =
    await import("../features/workspace/health.ts");
  const { validEntries } = await import("../features/workspace/schema.ts");
  const one = putHealth([], "water", "2027-01-04", 1);
  const two = putHealth(one, "water", "2027-01-04", 2);
  assert.equal(two.length, 1);
  assert.equal(healthValue(two, "water", "2027-01-04"), 2);
  assert.equal(healthValue(two, "water", "2027-01-05"), null);
  assert.equal(validEntries(two), true);
});

test("siete días dan un pase que cubre una falta", () => {
  const habit = {
    id: "h",
    name: "Leer",
    kind: "check" as const,
    target: 1,
    unit: "vez",
    from: "2027-01-01",
  };
  const on = (days: number[]) => ({
    ...emptyData(),
    habits: [habit],
    habitRecords: days.map((d) => ({
      habitId: "h",
      date: `2027-01-${String(d).padStart(2, "0")}`,
      value: 1,
      paused: false,
    })),
  });
  const week = [1, 2, 3, 4, 5, 6, 7];
  assert.equal(habitStreak(on(week), habit, "2027-01-07").passes, 1);
  // El día 8 sigue abierto: el pase todavía no se usa.
  assert.equal(habitStreak(on(week), habit, "2027-01-08").passes, 1);
  assert.deepEqual(habitStreak(on([...week, 9]), habit, "2027-01-09"), {
    days: 8,
    passes: 0,
    covered: ["2027-01-08"],
    left: 6,
  });
  // Dos faltas seguidas con un solo pase sí cortan la racha.
  assert.equal(habitStreak(on([...week, 10]), habit, "2027-01-10").days, 1);
  assert.equal(
    habitStreak(on([1, 2, 3, 5, 6, 7, 8]), habit, "2027-01-08").passes,
    0,
  );
});
test("el tablero se migra, se respalda y se une sin duplicados", async () => {
  const { moveItem } = await import("../features/vision/board.ts");
  const { vision: _, ...old } = emptyData();
  const previous = JSON.stringify({
    app: "mafer2027",
    version: 5,
    exportedAt: "2027-01-01T00:00:00.000Z",
    data: old,
  });
  assert.deepEqual(parseBackup(previous), emptyData());
  const photo = { id: "a", image: "data:image/jpeg;base64,AAAA", text: "" };
  const phrase = { id: "b", image: null, text: "Mañanas lentas" };
  const data = { ...emptyData(), vision: [photo, phrase] };
  assert.deepEqual(parseBackup(backupText(data)), data);
  assert.equal(mergeData(data, data).vision.length, 2);
  assert.deepEqual(
    moveItem(data.vision, "b", -1).map((v) => v.id),
    ["b", "a"],
  );
  for (const bad of [
    { ...phrase, text: " " },
    { ...photo, image: "https://example.com/a.jpg" },
    { ...photo, image: "data:image/svg+xml;base64,AAAA" },
  ])
    assert.throws(() => backupText({ ...emptyData(), vision: [bad] }));
});

test("mover actividades cambia hora, orden o día sin tocar la semana base", async () => {
  const { moveActivity } = await import("../features/routines/move.ts");
  const { agendaItems } = await import("../features/dashboard/metrics.ts");
  const all = [0, 1, 2, 3, 4, 5, 6];
  const data: Data = {
    ...emptyData(),
    versions: [
      {
        id: "v",
        from: "2027-01-01",
        blocks: [
          { id: "a", title: "Leer", time: "10:00", days: all },
          { id: "b", title: "Gimnasio", time: "19:00", days: all },
        ],
      },
    ],
    entries: [
      {
        id: "e",
        kind: "event",
        values: {
          title: "Dentista",
          date: "2027-01-04",
          time: "16:00",
          place: "",
          notes: "",
        },
      },
    ],
  };
  const list = (d: Data, date: string) =>
    agendaItems(d, date).map((x) => `${x.time} ${x.title}`);
  const day = "2027-01-04";
  assert.deepEqual(list(moveActivity(data, day, "b", { time: "12:00" }), day), [
    "10:00 Leer",
    "12:00 Gimnasio",
    "16:00 Dentista",
  ]);
  const swapped = moveActivity(data, day, "b", { swap: "e" });
  assert.deepEqual(list(swapped, day), [
    "10:00 Leer",
    "16:00 Gimnasio",
    "19:00 Dentista",
  ]);
  assert.deepEqual(swapped.versions, data.versions);
  // La rutina se repite mañana: se conservan las dos con identificador propio.
  const later = moveActivity(data, day, "b", { date: "2027-01-05" });
  assert.deepEqual(list(later, day), ["10:00 Leer", "16:00 Dentista"]);
  assert.deepEqual(list(later, "2027-01-05"), [
    "10:00 Leer",
    "19:00 Gimnasio",
    "19:00 Gimnasio",
  ]);
  assert.equal(list(later, "2027-01-06").length, 2);
  const event = moveActivity(data, day, "e", { date: "2027-01-06" });
  assert.ok(list(event, "2027-01-06").includes("16:00 Dentista"));
  assert.deepEqual(event.overrides, []);
  assert.equal(moveActivity(data, day, "b", { date: day }), data);
});

test("los hábitos viven en una página y los anteriores conservan sus datos", async () => {
  const { habitArea, waterHabit } = await import("../features/habits/areas.ts");
  const { validateData } = await import("./data.ts");
  const habit = (name: string, extra = {}) => ({
    id: name,
    name,
    kind: "check" as const,
    target: 1,
    unit: "vez",
    from: "2027-01-01",
    ...extra,
  });
  const areas = {
    "Tomar agua": "health",
    "Estudiar alemán": "languages",
    "Estudiar cálculo": "university",
    "Regar las plantas": "home",
    "Ahorrar 20 pesos": "finances",
    Skincare: "health",
  };
  for (const [name, area] of Object.entries(areas))
    assert.equal(habitArea(habit(name)), area);
  const water = habit("Tomar agua", { kind: "amount", target: 8 });
  const data = {
    ...emptyData(),
    habits: [water, habit("Leer", { area: "projects" })],
  } as Data;
  assert.deepEqual(parseBackup(backupText(data)), data);
  assert.equal(habitArea(data.habits[1]), "projects");
  assert.equal(waterHabit(data, "2027-01-02")?.id, "Tomar agua");
  assert.equal(waterHabit(data, "2026-12-31"), undefined);
  assert.throws(() =>
    validateData({ ...data, habits: [habit("x", { area: "otra" })] }),
  );
});

test("frascos, pagos fijos y meses se calculan sin tocar registros anteriores", async () => {
  const f = await import("../features/workspace/finance.ts");
  const { completeEntry } = await import("../features/workspace/capture.ts");
  const { validEntries } = await import("../features/workspace/schema.ts");
  let n = 0;
  const move = (
    date: string,
    type: string,
    amount: string,
    extra: Record<string, string> = {},
  ) => ({
    id: `m${n++}`,
    kind: "movement",
    values: {
      title: "x",
      date,
      account: "Personal",
      type,
      amount,
      category: "Otros",
      notes: "",
      ...extra,
    },
  });
  const pot = {
    id: "pot",
    kind: "saving",
    values: {
      title: "Viaje",
      target: "1000",
      due: "2027-03-29",
      start: "100",
      status: "En curso",
      notes: "",
    },
  };
  const save = "Ahorro transferido";
  const entries = [
    pot,
    move("2027-02-15", save, "150", { pot: "pot" }),
    move("2027-02-22", save, "100", { pot: "pot" }),
    move("2027-02-28", "Retiro del ahorro", "50", { pot: "pot" }),
    move("2027-02-20", save, "70"),
  ];
  assert.equal(validEntries(entries), true);
  assert.equal(
    validEntries([move("2027-02-15", save, "1", { pot: "no" })]),
    false,
  );
  assert.equal(
    validEntries([move("2027-02-15", save, "1", { otro: "" })]),
    false,
  );
  const p = f.potSummary(entries, pot, "2027-03-01");
  assert.equal(p.saved, 30000);
  assert.equal(p.left, 70000);
  assert.equal(p.weekly, 17500);
  assert.ok(p.eta! > "2027-04-01" && p.eta! < "2027-05-01");
  assert.equal(f.looseSavings(entries), 7000);
  // Al cambiar a gasto se suelta el frasco.
  const spent = completeEntry(
    move("2027-02-15", "Gasto", "1", { pot: "pot" }),
    entries,
  );
  assert.equal("pot" in spent.values, false);

  assert.equal(f.addMonths("2027-01-31", 1), "2027-02-28");
  assert.equal(f.addMonths("2027-01-31", 2), "2027-03-31");
  assert.equal(f.addMonths("2026-12-15", 1), "2027-01-15");
  const bill = {
    id: "b",
    kind: "bill",
    values: {
      title: "Renta",
      amount: "3000",
      from: "2027-01-31",
      every: "Mensual",
      category: "Renta y servicios",
      account: "Personal",
      status: "Activo",
      notes: "",
    },
  };
  let list = [bill] as Data["entries"];
  const dates = (month: string, today: string) =>
    f.monthPayments(list, month, today).items.map((x) => x.date);
  assert.deepEqual(dates("2027-02", "2027-02-10"), [
    "2027-01-31",
    "2027-02-28",
  ]);
  assert.deepEqual(dates("2027-01", "2027-02-10"), ["2027-01-31"]);
  assert.equal(f.soonPayments(list, "2027-01-27").length, 0);
  assert.equal(f.soonPayments(list, "2027-01-28").length, 1);
  list = f.togglePayment(
    list,
    f.soonPayments(list, "2027-01-30")[0],
    "2027-01-30",
  );
  assert.equal(validEntries(list), true);
  assert.equal(list[1].values.billDate, "2027-01-31");
  assert.equal(f.soonPayments(list, "2027-02-01").length, 0);
  assert.deepEqual(dates("2027-02", "2027-02-10"), ["2027-02-28"]);
  const paid = f.monthPayments(list, "2027-01", "2027-02-10").items[0];
  assert.deepEqual(f.togglePayment(list, paid, "2027-02-10"), [bill]);

  const spending = [
    move("2027-02-05", "Gasto", "80"),
    move("2027-01-05", "Gasto", "100"),
    move("2027-01-25", "Gasto", "500"),
  ];
  const now = f.compareMonths(spending, "2027-02-10", "2027-02-10");
  assert.deepEqual([now.total, now.before], [8000, 10000]);
  const past = f.compareMonths(spending, "2027-02-01", "2027-03-10");
  assert.equal(past.before, 60000);
});

test("el ciclo se estima con los registros y se detiene si faltan", async () => {
  const c = await import("../features/workspace/cycle.ts");
  const { validEntries } = await import("../features/workspace/schema.ts");
  let list: Data["entries"] = [];
  assert.equal(c.cycleSummary(list, "2027-01-10").next, null);
  list = c.endPeriod(c.startPeriod(list, "2027-01-04"), "2027-01-07");
  let s = c.cycleSummary(list, "2027-01-10");
  assert.deepEqual([s.day, s.learned, s.next?.date], [7, false, "2027-02-01"]);
  assert.deepEqual([s.next?.from, s.next?.to], ["2027-01-30", "2027-02-03"]);
  list = c.startPeriod(list, "2027-02-03");
  s = c.cycleSummary(list, "2027-02-04");
  assert.deepEqual(
    [s.cycle, s.learned, s.next?.date],
    [30, true, "2027-03-05"],
  );
  assert.equal(s.current?.to, "2027-02-04");
  // Un inicio anterior cercano corrige el periodo en vez de duplicarlo.
  list = c.startPeriod(list, "2027-02-02");
  assert.equal(c.periodsOf(list).length, 2);
  assert.equal(c.periodsOf(list)[1].values.from, "2027-02-02");
  assert.equal(c.endable(list, "2027-02-20"), null);
  // Sin registros por mucho tiempo ya no se inventa una fecha.
  assert.equal(c.cycleSummary(list, "2027-05-01").next, null);
  assert.equal(validEntries(list), true);
  const bad = { ...list[0], values: { ...list[0].values, to: "2027-01-01" } };
  assert.equal(validEntries([bad]), false);
  assert.equal(c.monthGrid("2027-02").filter(Boolean).length, 28);
  assert.equal(c.monthGrid("2027-05").indexOf("2027-05-01"), 5);
});
test("marcar una rutina marca una sola vez el hábito de ejercicio", async () => {
  const { toggleWorkout } = await import("../features/workspace/workouts.ts");
  const workout = (id: string) => ({
    id,
    kind: "workout",
    values: { title: id, exercises: "", status: "Activa", notes: "" },
  });
  const day = "2027-01-05";
  const value = (d: Data) =>
    d.habitRecords.find((r) => r.date === day)?.value ?? 0;
  let data: Data = {
    ...emptyData(),
    entries: [workout("pierna"), workout("yoga")],
    habits: [
      {
        id: "h",
        name: "Hacer ejercicio",
        kind: "sessions",
        target: 3,
        unit: "sesiones",
        from: "2027-01-01",
      },
    ],
  };
  const tap = (i: number) =>
    (data = toggleWorkout(data, data.entries[i], day, day));
  tap(0);
  tap(1);
  assert.deepEqual([data.entries.length, value(data)], [4, 1]);
  tap(0);
  assert.equal(value(data), 1);
  tap(1);
  assert.deepEqual([data.entries.length, value(data)], [2, 0]);
  assert.deepEqual(parseBackup(backupText(data)), data);
});

test("entregas y calificación necesaria", async () => {
  const u = await import("../features/workspace/university.ts");
  const { validEntries } = await import("../features/workspace/schema.ts");
  const { completeEntry } = await import("../features/workspace/capture.ts");
  const subject = (extra: Record<string, string> = {}) => ({
    id: "s",
    kind: "subject",
    values: {
      title: "Cálculo",
      semester: "2027-1",
      credits: "8",
      grade: "",
      schedule: "",
      notes: "",
      ...extra,
    },
  });
  const exam = (id: string, extra: Record<string, string> = {}) => ({
    id,
    kind: "exam",
    values: {
      title: id,
      type: "Examen",
      subject: "s",
      due: "2027-02-10",
      time: "",
      weight: "",
      grade: "",
      status: "Pendiente",
      notes: "",
      ...extra,
    },
  });
  const s = subject({ goal: "90" });
  const need = (...list: ReturnType<typeof exam>[]) =>
    u.gradeSummary([s, ...list], s);
  // Los registros anteriores no tienen meta y siguen siendo válidos.
  assert.equal(validEntries([subject()]), true);
  assert.equal(
    validEntries([s, exam("a", { weight: "30", grade: "80" })]),
    true,
  );
  assert.equal(validEntries([s, exam("a", { subject: "otra" })]), false);
  assert.equal(validEntries([s, exam("a", { weight: "101" })]), false);
  assert.equal(validEntries([s, exam("a", { time: "25:00" })]), false);
  // Sin porcentaje se muestra, pero no cambia el cálculo.
  const blank = need(exam("a", { grade: "50" }), exam("b", { type: "Tarea" }));
  assert.deepEqual(
    [blank.items.length, blank.current, blank.needed],
    [1, null, 90],
  );
  // (90 - 24) / 70 = 94.28…, redondeado hacia arriba.
  const one = need(
    exam("a", { weight: "30", grade: "80" }),
    exam("b", { weight: "70" }),
  );
  assert.equal(u.gradeText(one.needed!, true), "94.3");
  assert.equal(one.current, 80);
  const lost = need(exam("a", { weight: "50", grade: "60" }));
  assert.ok(lost.needed! > 100);
  assert.equal(lost.best, 80);
  const sure = need(exam("a", { weight: "95", grade: "100" }));
  assert.equal(sure.needed, 0);
  const thirds = need(
    ...["33.33", "33.33", "33.34"].map((weight, i) =>
      exam(`t${i}`, { weight, grade: "90" }),
    ),
  );
  assert.deepEqual([thirds.closed, thirds.excess], [true, false]);
  assert.equal(u.gradeText(thirds.current!), "90");
  assert.equal(
    need(exam("a", { weight: "60" }), exam("b", { weight: "60" })).excess,
    true,
  );
  assert.equal(
    completeEntry(exam("a", { grade: "0" }), []).values.status,
    "Hecho",
  );

  const today = "2027-02-05";
  const list = [
    exam("lejos", { type: "Tarea", due: "2027-02-09" }),
    exam("examen", { due: "2027-02-12" }),
    exam("tarea", { type: "Tarea", due: "2027-02-08" }),
    exam("atrasada", { type: "Tarea", due: "2027-02-01" }),
    exam("pasado", { due: "2027-02-01" }),
    exam("hecha", { due: "2027-02-06", status: "Hecho" }),
  ];
  const ids = (x: { id: string }[]) => x.map((e) => e.id);
  assert.deepEqual(ids(u.soonDeadlines(list, today)), [
    "atrasada",
    "tarea",
    "examen",
  ]);
  assert.deepEqual(ids(u.sortDeadlines(list, today)), [
    "atrasada",
    "tarea",
    "lejos",
    "examen",
    "hecha",
    "pasado",
  ]);
  assert.equal(u.deadlineText(list[1], today, "12 feb"), "En 7 días, 12 feb");
  assert.equal(u.deadlineText(list[4], today, "1 feb"), "Fue el 1 feb");
});

test("el historial combina semestres por materias y promedios anotados", async () => {
  const u = await import("../features/workspace/university.ts");
  const { validEntries } = await import("../features/workspace/schema.ts");
  let n = 0;
  const subject = (semester: string, credits: string, grade: string) => ({
    id: `s${n++}`,
    kind: "subject",
    values: { title: "x", semester, credits, grade, schedule: "", notes: "" },
  });
  const direct = (title: string, average: string, credits = "") => ({
    id: `d${n++}`,
    kind: "semester",
    values: { title, average, credits, notes: "" },
  });
  const first = direct("Primer semestre", "90", "40");
  const list = [
    subject("Tercer semestre", "8", ""),
    subject("Tercer semestre", "8", "100"),
    subject("Segundo semestre", "10", "80"),
    subject("segundo semestre ", "30", "100"),
    first,
  ];
  assert.equal(validEntries(list), true);
  assert.equal(validEntries([direct("1", "")]), false);
  const h = u.universityHistory(list);
  assert.deepEqual(
    h.semesters.map((s) => s.name),
    ["Primer semestre", "Segundo semestre", "Tercer semestre"],
  );
  assert.deepEqual(
    h.semesters.map((s) => [s.average, s.complete]),
    [
      [90, true],
      [95, true],
      [100, false],
    ],
  );
  // El tercero sigue en curso: (90 × 40 + 95 × 40) / 80.
  assert.deepEqual([h.average, h.credits, h.weighted], [92.5, 80, true]);
  // Sin créditos en uno, todos pesan igual.
  const equal = u.universityHistory([
    direct("1", "80"),
    direct("2", "90", "50"),
  ]);
  assert.deepEqual([equal.average, equal.weighted], [85, false]);
  // El promedio anotado manda sobre las materias.
  const both = u.semesterSummary(
    [...list, direct("Tercer semestre", "97")],
    "tercer semestre",
  );
  assert.deepEqual([both.average, both.complete, both.credits], [97, true, 16]);
  assert.equal(u.universityHistory([]).average, null);
  assert.deepEqual(u.semesterNames([direct("10", "1"), direct("2", "1")]), [
    "2",
    "10",
  ]);
});

test("las palabras se repasan más seguido si se fallan y cuentan para la racha", async () => {
  const w = await import("../features/workspace/words.ts");
  const { validEntries } = await import("../features/workspace/schema.ts");
  const day = "2027-01-10";
  let list = w.addWord([], " schön ", "bonito", "Alemán");
  list = w.addWord(list, "schon", "ya", "aleman");
  assert.equal(w.findWord(list, "Schön", "ALEMÁN")?.id, list[0].id);
  assert.equal(w.findWord(list, "schön", "Inglés"), undefined);
  assert.deepEqual(w.languageNames(list), ["aleman"]);
  assert.equal(w.dueWords(w.wordsOf(list), day).length, 2);
  const first = () => list[0];
  // Cada acierto espera más: 1, 3, 7, 14 y 30 días.
  const waits = [
    "2027-01-11",
    "2027-01-14",
    "2027-01-21",
    "2027-02-04",
    "2027-03-06",
    "2027-04-05",
  ];
  let today = day;
  for (const next of waits) {
    list = w.answerWord(list, first(), true, today);
    assert.equal(first().values.next, next);
    today = next;
  }
  assert.equal(w.isLearned(first()), true);
  list = w.answerWord(list, first(), false, today);
  assert.deepEqual([first().values.box, first().values.next], ["0", today]);
  assert.equal(validEntries(list), true);
  // Seis aciertos y un fallo en días distintos; otra respuesta no suma día.
  list = w.answerWord(list, list[1], true, today);
  const days = list.filter((e) => e.kind === "wordDay");
  assert.equal(days.length, 7);
  assert.equal(days.at(-1)?.values.count, "2");
  const session = (date: string) => ({
    id: date,
    kind: "language",
    values: {
      title: "Alemán",
      date,
      minutes: "20",
      resource: "",
      level: "",
      notes: "",
    },
  });
  const all = [...list, session("2027-01-09"), session("2027-01-12")];
  assert.deepEqual(w.languageStreak(all, "Alemán", "2027-01-12"), {
    count: 4,
    done: true,
  });
  assert.deepEqual(w.languageStreak(all, "Alemán", "2027-01-13"), {
    count: 4,
    done: false,
  });
  assert.equal(w.languageStreak(all, "Alemán", "2027-01-16").count, 0);
  assert.equal(w.languageStreak(all, "Inglés", "2027-01-12").count, 0);
});

test("mover comidas solo cambia esas fechas y conserva el menú semanal", async () => {
  const m = await import("../features/workspace/menu.ts");
  const { validEntries, menuFor } =
    await import("../features/workspace/schema.ts");
  const menu = (
    id: string,
    title: string,
    day: string,
    meal: string,
    recipe = "",
  ) => ({
    id,
    kind: "menu",
    values: { title, day, meal, recipe, date: "", notes: "" },
  });
  const recipe = {
    id: "r",
    kind: "recipe",
    values: {
      title: "Sopa",
      ingredients: "2 papas\n\n1 cebolla",
      preparation: "",
      notes: "",
    },
  };
  const base = [
    recipe,
    menu("a", "Sopa", "Lunes", "Comida", "r"),
    menu("b", "Tacos", "Martes", "Comida"),
  ];
  const mon = { date: "2027-01-04", meal: "Comida" };
  const tue = { date: "2027-01-05", meal: "Comida" };
  const wed = { date: "2027-01-06", meal: "Cena" };
  const at = (list: Data["entries"], slot: typeof mon) =>
    m.mealAt(list, slot)?.values.title ?? null;
  // Intercambio.
  let list: Data["entries"] = m.moveMeal(base, mon, tue);
  assert.deepEqual([at(list, mon), at(list, tue)], ["Tacos", "Sopa"]);
  assert.equal(validEntries(list), true);
  assert.equal(at(list, { ...mon, date: "2027-01-11" }), "Sopa");
  // De regreso no quedan cambios guardados.
  assert.deepEqual(m.moveMeal(list, tue, mon), base);
  // A un espacio libre: el origen queda vacío solo esa semana.
  list = m.moveMeal(base, mon, wed);
  assert.deepEqual([at(list, mon), at(list, wed)], [null, "Sopa"]);
  assert.equal(menuFor(list, mon.date).length, 0);
  assert.equal(validEntries(list), true);
  assert.equal(at(m.resetSlot(list, mon), mon), "Sopa");
  assert.equal(m.moveMeal(base, wed, mon), base);
  // Planear algo donde se había vaciado no choca con la marca.
  const plan = {
    ...menu("c", "Pizza", "Lunes", "Comida"),
    values: { ...menu("c", "Pizza", "Lunes", "Comida").values, date: mon.date },
  };
  assert.equal(validEntries([...m.saveMeal(list, plan), plan]), true);

  // Compras: moverlo de día no duplica lo pendiente ni lo ya comprado.
  const items = (x: Data["entries"] | null) =>
    x!.filter((e) => e.kind === "shopping");
  let shop = m.shoppingList(base, "2027-01-04")!;
  assert.deepEqual(
    items(shop).map((e) => e.values.title),
    ["2 papas", "1 cebolla"],
  );
  assert.deepEqual(m.shoppingList(shop, "2027-01-04"), shop);
  shop = shop.map((e) =>
    e.values.title === "2 papas"
      ? { ...e, values: { ...e.values, status: "Comprado" } }
      : e,
  );
  shop = m.shoppingList(m.moveMeal(shop, mon, wed), "2027-01-04")!;
  assert.deepEqual(
    items(shop)
      .map((e) => [e.values.title, e.values.status])
      .sort(),
    [
      ["1 cebolla", "Por comprar"],
      ["2 papas", "Comprado"],
    ],
  );
  assert.equal(validEntries(shop), true);
  assert.equal(
    m.shoppingList([menu("b", "Tacos", "Martes", "Comida")], "2027-01-04"),
    null,
  );
});

test("las tareas del hogar se repiten, se mueven y quedan pendientes", async () => {
  const h = await import("../features/workspace/home.ts");
  const { validEntries } = await import("../features/workspace/schema.ts");
  const chore = (id: string, values: Record<string, string>) => ({
    id,
    kind: "chore",
    values: { title: id, day: "Lunes", notes: "", ...values },
  });
  const old = chore("ropa", {});
  const daily = chore("plantas", { day: "Diario" });
  const half = chore("sábanas", {
    every: "Cada 2 semanas",
    from: "2027-01-05",
    day: "Martes",
  });
  const month = chore("refri", {
    every: "Cada mes",
    from: "2027-01-31",
    day: "Domingo",
  });
  const base: Data["entries"] = [old, daily, half, month];
  assert.equal(validEntries(base), true);
  assert.equal(validEntries([chore("x", { every: "Cada mes" })]), false);
  const on = (list: Data["entries"], day: string) =>
    h.tasksOn(list, day).map((t) => t.chore.id);
  assert.deepEqual(on(base, "2027-01-04"), ["ropa", "plantas"]);
  assert.deepEqual(on(base, "2027-01-05"), ["plantas", "sábanas"]);
  assert.deepEqual(on(base, "2027-01-12"), ["plantas"]);
  assert.deepEqual(on(base, "2027-01-19"), ["plantas", "sábanas"]);
  // El 31 se recorta en febrero.
  assert.deepEqual(on(base, "2027-02-28"), ["plantas", "refri"]);

  // Mover solo cambia esa vez.
  const mon = h.findTask(base, h.taskKey("ropa", "2027-01-04"))!;
  let list = h.moveTask(base, mon, "2027-01-06");
  assert.equal(validEntries(list), true);
  assert.deepEqual(on(list, "2027-01-04"), ["plantas"]);
  assert.deepEqual(on(list, "2027-01-06"), ["ropa", "plantas"]);
  assert.deepEqual(on(list, "2027-01-11"), ["ropa", "plantas"]);
  const moved = h.findTask(list, mon.key)!;
  assert.deepEqual(h.moveTask(list, moved, "2027-01-04"), base);

  // Pendientes: una tarea anterior sin historial no debe nada.
  const late = (l: Data["entries"], today: string) =>
    h.pendingTasks(l, today).map((t) => [t.chore.id, t.on]);
  assert.deepEqual(late(base, "2027-01-08"), [["sábanas", "2027-01-05"]]);
  list = h.toggleTask(list, moved, "2027-01-07");
  assert.equal(validEntries(list), true);
  assert.equal(list.at(-1)!.values.on, "2027-01-07");
  assert.deepEqual(late(list, "2027-01-12"), [
    ["sábanas", "2027-01-05"],
    ["ropa", "2027-01-11"],
  ]);
  // Lo pasado a más adelante no está pendiente; al volver a tocar se olvida.
  const sheets = h.pendingTasks(list, "2027-01-12")[0];
  assert.deepEqual(late(h.moveTask(list, sheets, "2027-01-16"), "2027-01-12"), [
    ["ropa", "2027-01-11"],
  ]);
  assert.deepEqual(late(base, "2027-01-19"), []);
  assert.equal(h.nextTask(base, month, "2027-01-02"), "2027-01-31");
  const fresh = chore("nueva", { every: "Cada semana", from: "2027-01-06" });
  assert.deepEqual(late([fresh], "2027-01-06"), []);
  assert.deepEqual(late([fresh], "2027-01-12"), [["nueva", "2027-01-11"]]);
});

test("los pasos de un proyecto se ordenan y se borran con él", async () => {
  const p = await import("../features/workspace/projects.ts");
  const { validEntries, specs } =
    await import("../features/workspace/schema.ts");
  assert.deepEqual(
    specs.project.fields.find((f) => f.key === "stage")!.options,
    p.stages,
  );
  const project = (id: string, stage: string) => ({
    id,
    kind: "project",
    values: { title: id, stage, indicator: "", users: "", due: "", notes: "" },
  });
  const step = (id: string, on: string, date = "", status = "Pendiente") => {
    const e = p.newStep(on, id);
    return { ...e, id, values: { ...e.values, date, status } };
  };
  const list: Data["entries"] = [
    project("app", "Idea"),
    project("viejo", "Finalizado"),
    step("a", "app"),
    step("b", "app", "2027-01-20"),
    step("c", "app", "2027-01-10"),
    step("d", "app", "2027-01-09", "Hecho"),
    step("e", "viejo", "2027-01-10"),
    step("f", "app", "2026-12-01"),
  ];
  assert.equal(validEntries(list), true);
  const s = p.projectSummary(list, list[0]);
  assert.deepEqual(
    s.open.map((e) => e.id),
    ["f", "c", "b", "a"],
  );
  assert.deepEqual([s.done.length, s.total], [1, 5]);
  assert.equal(p.nextStage(list[0]), "Validación");
  assert.equal(p.nextStage(list[1]), undefined);
  assert.deepEqual(
    p.soonSteps(list, "2027-01-10").map((e) => e.id),
    ["c"],
  );
  const rest = p.dropProject(list, "app");
  assert.deepEqual(
    rest.map((e) => e.id),
    ["viejo", "e"],
  );
  assert.equal(validEntries(rest), true);
});
test("las oportunidades avisan antes de cerrar y guardan sus requisitos", async () => {
  const o = await import("../features/workspace/opportunities.ts");
  const { validEntries } = await import("../features/workspace/schema.ts");
  const make = (id: string, due: string, status = "Por revisar") => ({
    id,
    kind: "opportunity",
    values: {
      title: id,
      url: "",
      due,
      requirements: "INE\n Carta \n\nINE",
      cost: "",
      status,
      benefits: "",
      notes: "",
    },
  });
  const beca = make("beca", "2027-01-12");
  assert.equal(validEntries([beca]), true);
  const one = o.toggleRequirement(beca, "Carta");
  assert.equal(one.values.status, "Preparando");
  assert.equal(validEntries([one]), true);
  assert.deepEqual(o.requirementsOf(one), [
    { text: "INE", ready: false },
    { text: "Carta", ready: true },
  ]);
  assert.equal(o.toggleRequirement(one, "Carta").values.ready, "");
  const all = [
    make("sin fecha", ""),
    make("lejos", "2027-03-01"),
    beca,
    make("pasó", "2027-01-01"),
    make("enviada", "2027-01-11", "Enviada"),
    make("no", "2027-01-11", "No aceptada"),
  ];
  const g = o.openOpportunities(all, "2027-01-10");
  assert.deepEqual(
    g.pending.map((e) => e.id),
    ["beca", "lejos", "sin fecha"],
  );
  assert.deepEqual([g.sent[0].id, g.late[0].id], ["enviada", "pasó"]);
  assert.deepEqual(
    o.soonOpportunities(all, "2027-01-10").map((e) => e.id),
    ["beca"],
  );
  assert.equal(o.closingText("2027-01-10", "2027-01-10", ""), "Cierra hoy");
});
