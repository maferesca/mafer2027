export type Field = {
  key: string;
  label: string;
  type?: "text" | "textarea" | "number" | "date" | "url" | "select";
  required?: boolean;
  options?: string[];
  min?: number;
  max?: number;
  ref?: string;
  /** Puede faltar en registros anteriores a que existiera el campo. */
  optional?: boolean;
  /** Lo llena la app; no se muestra en el formulario. */
  hidden?: boolean;
};
export type Spec = { name: string; module: string; fields: Field[] };
const text = (key: string, label: string, required = false): Field => ({
  key,
  label,
  required,
});
const date = (key: string, label: string): Field => ({
  key,
  label,
  type: "date",
});
const note: Field = { key: "notes", label: "Notas", type: "textarea" };
const pick = (key: string, label: string, options: string[]): Field => ({
  key,
  label,
  type: "select",
  options,
  required: true,
});
const num = (
  key: string,
  label: string,
  min = 0,
  max = 1000000,
  required = true,
): Field => ({ key, label, type: "number", min, max, required });
const ref = (key: string, label: string, kind: string): Field => ({
  key,
  label,
  ref: kind,
});
const accounts = pick("account", "Dinero de", ["Personal", "Despensa"]);
const categories = pick("category", "Categoría", [
  "Despensa",
  "Transporte",
  "Comida fuera / delivery",
  "Salidas",
  "Compras personales",
  "Suscripciones",
  "Renta y servicios",
  "Otros",
]);
export const specs: Record<string, Spec> = {
  moduleSetting: {
    name: "Activación de módulo",
    module: "settings",
    fields: [
      text("title", "Nombre", true),
      pick("module", "Módulo", [
        "projects",
        "finances",
        "university",
        "languages",
        "opportunities",
        "food",
        "home",
        "calendar",
      ]),
      { ...date("from", "Desde"), required: true },
      pick("status", "Disponibilidad", ["Activo", "Pausado"]),
      note,
    ],
  },
  health: {
    name: "Registro de salud",
    module: "health",
    fields: [
      text("title", "Qué registras", true),
      { ...date("date", "Fecha"), required: true },
      num("value", "Valor", 0, 1000000),
      text("unit", "Unidad", true),
      note,
    ],
  },
  period: {
    name: "Periodo",
    module: "health",
    fields: [
      text("title", "Nombre", true),
      { ...date("from", "Empezó"), required: true },
      date("to", "Terminó"),
      note,
    ],
  },
  workout: {
    name: "Rutina",
    module: "health",
    fields: [
      text("title", "Nombre", true),
      {
        key: "exercises",
        label: "Ejercicios (uno por línea)",
        type: "textarea",
      },
      pick("status", "Estado", ["Activa", "Pausada"]),
      note,
    ],
  },
  workoutDone: {
    name: "Rutina hecha",
    module: "health",
    fields: [
      text("title", "Rutina", true),
      { ...ref("workout", "Rutina", "workout"), required: true },
      { ...date("date", "Fecha"), required: true },
      note,
    ],
  },
  project: {
    name: "Proyecto",
    module: "projects",
    fields: [
      text("title", "Nombre", true),
      pick("stage", "Etapa", [
        "Por definir",
        "Idea",
        "Validación",
        "Desarrollo",
        "En campo",
        "Finalizado",
      ]),
      text("indicator", "Indicador de impacto"),
      num("users", "Usuarios validados", 0, 1000000, false),
      date("due", "Próxima fecha"),
      note,
    ],
  },
  projectTask: {
    name: "Paso",
    module: "projects",
    fields: [
      text("title", "¿Qué hay que hacer?", true),
      { ...ref("project", "Proyecto", "project"), required: true },
      date("date", "Fecha"),
      pick("status", "Estado", ["Pendiente", "En curso", "Hecho"]),
      note,
    ],
  },
  subject: {
    name: "Materia",
    module: "university",
    fields: [
      text("title", "Materia", true),
      text("semester", "Semestre", true),
      num("credits", "Créditos", 0.01),
      num("grade", "Calificación final (0–100)", 0, 100, false),
      { ...num("goal", "Mi meta (0–100)", 0, 100, false), optional: true },
      text("schedule", "Horario"),
      note,
    ],
  },
  semester: {
    name: "Semestre",
    module: "university",
    fields: [
      text("title", "Semestre", true),
      num("average", "Promedio final (0–100)", 0, 100),
      num("credits", "Créditos del semestre", 0.01, 1000, false),
      note,
    ],
  },
  exam: {
    name: "Tarea o examen",
    module: "university",
    fields: [
      text("title", "Nombre", true),
      pick("type", "Tipo", ["Tarea", "Examen", "Proyecto"]),
      ref("subject", "Materia", "subject"),
      { ...date("due", "¿Para cuándo?"), required: true },
      { key: "time", label: "Hora", type: "text" },
      num("weight", "Vale (% de la materia)", 0, 100, false),
      num("grade", "Calificación (0–100)", 0, 100, false),
      pick("status", "Estado", ["Pendiente", "Hecho"]),
      note,
    ],
  },
  language: {
    name: "Sesión de idioma",
    module: "languages",
    fields: [
      text("title", "Idioma", true),
      { ...date("date", "Fecha"), required: true },
      num("minutes", "Minutos", 1, 1440),
      text("resource", "Recurso o curso"),
      text("level", "Nivel / habilidad"),
      note,
    ],
  },
  word: {
    name: "Palabra",
    module: "languages",
    fields: [
      text("title", "Palabra", true),
      text("meaning", "Qué significa", true),
      text("language", "Idioma", true),
      note,
      { ...num("box", "Nivel", 0, 5, false), optional: true, hidden: true },
      { ...date("next", "Próximo repaso"), optional: true, hidden: true },
    ],
  },
  wordDay: {
    name: "Repaso de palabras",
    module: "languages",
    fields: [
      text("title", "Idioma", true),
      { ...date("date", "Fecha"), required: true },
      num("count", "Palabras repasadas", 1),
    ],
  },
  opportunity: {
    name: "Oportunidad",
    module: "opportunities",
    fields: [
      text("title", "Nombre", true),
      { key: "url", label: "Enlace oficial", type: "url" },
      date("due", "Fecha límite verificada"),
      {
        key: "requirements",
        label: "Requisitos (uno por línea)",
        type: "textarea",
      },
      // Los requisitos ya marcados, uno por línea.
      { key: "ready", label: "Listos", optional: true, hidden: true },
      num("cost", "Costo MXN", 0, 10000000, false),
      pick("status", "Estado", [
        "Por revisar",
        "En espera",
        "Preparando",
        "Enviada",
        "Aceptada",
        "No aceptada",
        "Cerrada",
      ]),
      text("benefits", "Beneficios"),
      note,
    ],
  },
  recipe: {
    name: "Receta",
    module: "food",
    fields: [
      text("title", "Nombre", true),
      {
        key: "ingredients",
        label: "Ingredientes y cantidades (uno por línea)",
        type: "textarea",
        required: true,
      },
      { key: "preparation", label: "Preparación", type: "textarea" },
      note,
    ],
  },
  menu: {
    name: "Comida en el menú",
    module: "food",
    fields: [
      text("title", "Platillo", true),
      pick("day", "Día", [
        "Lunes",
        "Martes",
        "Miércoles",
        "Jueves",
        "Viernes",
        "Sábado",
        "Domingo",
      ]),
      pick("meal", "Comida", ["Desayuno", "Comida", "Cena"]),
      ref("recipe", "Receta", "recipe"),
      date("date", "Solo para una fecha"),
      note,
      // Una fecha en la que se quitó lo de cada semana.
      { ...text("skip", "Sin planear"), optional: true, hidden: true },
    ],
  },
  shopping: {
    name: "Artículo de despensa",
    module: "food",
    fields: [
      text("title", "Artículo / cantidad", true),
      pick("status", "Estado", ["Por comprar", "Comprado"]),
      note,
    ],
  },
  chore: {
    name: "Tarea del hogar",
    module: "home",
    fields: [
      text("title", "Tarea", true),
      {
        ...pick("every", "¿Cada cuándo?", [
          "Cada día",
          "Cada semana",
          "Cada 2 semanas",
          "Cada mes",
        ]),
        optional: true,
      },
      pick("day", "¿Qué día?", [
        "Lunes",
        "Martes",
        "Miércoles",
        "Jueves",
        "Viernes",
        "Sábado",
        "Domingo",
        "Diario",
      ]),
      { ...date("from", "Primera vez"), optional: true },
      note,
    ],
  },
  // Una vez de la tarea que se pasó a otro día.
  choreMove: {
    name: "Cambio de día",
    module: "home",
    fields: [
      text("title", "Nombre", true),
      { ...ref("chore", "Tarea", "chore"), required: true },
      { ...date("date", "Tocaba"), required: true },
      { ...date("to", "Se hace"), required: true },
    ],
  },
  choreDone: {
    name: "Registro de limpieza",
    module: "home",
    fields: [
      text("title", "Registro", true),
      { ...ref("chore", "Tarea", "chore"), required: true },
      { ...date("date", "Fecha realizada"), required: true },
      note,
      { ...date("on", "Se hizo"), optional: true, hidden: true },
    ],
  },
  budget: {
    name: "Presupuesto semanal",
    module: "finances",
    fields: [
      text("title", "Nombre", true),
      { ...date("week", "Lunes de la semana"), required: true },
      num("personal", "Presupuesto personal MXN"),
      num("grocery", "Presupuesto de despensa MXN"),
      num("minimum", "Ahorro mínimo MXN"),
      num("ideal", "Ahorro ideal MXN"),
      note,
    ],
  },
  movement: {
    name: "Movimiento",
    module: "finances",
    fields: [
      text("title", "Concepto", true),
      { ...date("date", "Fecha"), required: true },
      accounts,
      pick("type", "Tipo", [
        "Ingreso extra",
        "Gasto",
        "Ahorro transferido",
        "Retiro del ahorro",
      ]),
      num("amount", "Monto MXN", 0.01, 10000000),
      categories,
      { ...ref("pot", "Frasco", "saving"), optional: true },
      { ...ref("bill", "Pago fijo", "bill"), optional: true, hidden: true },
      { ...date("billDate", "Fecha del pago"), optional: true, hidden: true },
      note,
    ],
  },
  saving: {
    name: "Frasco de ahorro",
    module: "finances",
    fields: [
      text("title", "¿Para qué ahorras?", true),
      num("target", "¿Cuánto necesitas? MXN", 0.01, 10000000),
      date("due", "¿Para cuándo?"),
      num("start", "Ya tengo ahorrado MXN", 0, 10000000, false),
      pick("status", "Estado", ["En curso", "Terminado"]),
      note,
    ],
  },
  bill: {
    name: "Pago fijo",
    module: "finances",
    fields: [
      text("title", "Qué pagas", true),
      num("amount", "Monto MXN", 0.01, 10000000),
      { ...date("from", "Próximo pago"), required: true },
      pick("every", "Se repite", ["Semanal", "Mensual", "Bimestral", "Anual"]),
      categories,
      accounts,
      pick("status", "Estado", ["Activo", "Pausado"]),
      note,
    ],
  },
  event: {
    name: "Evento",
    module: "calendar",
    fields: [
      text("title", "Evento", true),
      { ...date("date", "Fecha"), required: true },
      text("time", "Hora (HH:MM)"),
      text("place", "Lugar"),
      note,
    ],
  },
};
export interface Entry {
  id: string;
  kind: string;
  values: Record<string, string>;
}
export function validEntries(value: unknown): value is Entry[] {
  if (!Array.isArray(value) || value.length > 20000) return false;
  const ids = new Set<string>();
  for (const e of value) {
    if (
      !e ||
      typeof e !== "object" ||
      Object.keys(e).sort().join(",") !== "id,kind,values" ||
      typeof e.id !== "string" ||
      !e.id ||
      e.id.length > 100 ||
      ids.has(e.id) ||
      !Object.hasOwn(specs, e.kind) ||
      !e.values ||
      typeof e.values !== "object" ||
      Array.isArray(e.values)
    )
      return false;
    ids.add(e.id);
    const spec = specs[e.kind];
    if (
      !Object.keys(e.values).every((k) => spec.fields.some((f) => f.key === k))
    )
      return false;
    for (const f of spec.fields) {
      if (f.optional && !Object.hasOwn(e.values, f.key)) continue;
      const v = e.values[f.key];
      if (typeof v !== "string" || v.length > 4000 || (f.required && !v.trim()))
        return false;
      if (!v) continue;
      if (f.type === "select" && !f.options?.includes(v)) return false;
      if (
        f.type === "number" &&
        (!Number.isFinite(Number(v)) ||
          Number(v) < (f.min ?? 0) ||
          Number(v) > (f.max ?? 1000000))
      )
        return false;
      if (f.type === "date") {
        const d = new Date(`${v}T12:00:00`);
        if (
          !/^\d{4}-\d{2}-\d{2}$/.test(v) ||
          !Number.isFinite(d.getTime()) ||
          d.getFullYear() !== Number(v.slice(0, 4)) ||
          d.getMonth() + 1 !== Number(v.slice(5, 7)) ||
          d.getDate() !== Number(v.slice(8))
        )
          return false;
      }
      if (f.type === "url") {
        try {
          if (!["https:", "http:"].includes(new URL(v).protocol)) return false;
        } catch {
          return false;
        }
      }
      if (
        [
          "amount",
          "personal",
          "grocery",
          "minimum",
          "ideal",
          "cost",
          "target",
          "start",
        ].includes(f.key) &&
        !/^\d+(\.\d{1,2})?$/.test(v)
      )
        return false;
      if (f.ref && !value.some((x) => x.id === v && x.kind === f.ref))
        return false;
    }
    if (e.kind === "budget") {
      if (
        new Date(`${e.values.week}T12:00:00`).getDay() !== 1 ||
        Number(e.values.ideal) < Number(e.values.minimum)
      )
        return false;
    }
    if (
      e.kind === "chore" &&
      ["Cada 2 semanas", "Cada mes"].includes(e.values.every) &&
      !e.values.from
    )
      return false;
    if (e.kind === "period" && e.values.to && e.values.to < e.values.from)
      return false;
    if (
      ["event", "exam"].includes(e.kind) &&
      e.values.time &&
      !/^([01]\d|2[0-3]):[0-5]\d$/.test(e.values.time)
    )
      return false;
  }
  const budgets = value.filter((e) => e.kind === "budget");
  if (new Set(budgets.map((e) => e.values.week)).size !== budgets.length)
    return false;
  const settings = value.filter((e) => e.kind === "moduleSetting");
  if (
    new Set(settings.map((e) => `${e.values.module}|${e.values.from}`)).size !==
    settings.length
  )
    return false;
  const menus = value.filter((e) => e.kind === "menu");
  if (
    new Set(
      menus.map((e) => `${e.values.date || e.values.day}|${e.values.meal}`),
    ).size !== menus.length
  )
    return false;
  const done = value.filter((e) => e.kind === "choreDone");
  if (
    new Set(done.map((e) => `${e.values.chore}|${e.values.date}`)).size !==
    done.length
  )
    return false;
  return true;
}
export const cents = (value: string) => {
  const [whole, fraction = ""] = value.split(".");
  return Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
};
export function financeSummary(entries: Entry[], week: string) {
  const end = new Date(`${week}T12:00:00`);
  end.setDate(end.getDate() + 7);
  const endString = `${end.getFullYear()}-${String(end.getMonth() + 1).padStart(2, "0")}-${String(end.getDate()).padStart(2, "0")}`;
  const budget = entries.find(
    (e) => e.kind === "budget" && e.values.week === week,
  );
  const result = {
    personal: cents(budget?.values.personal ?? "0"),
    grocery: cents(budget?.values.grocery ?? "0"),
    saving: 0,
    expenses: 0,
    minimum: cents(budget?.values.minimum ?? "0"),
    ideal: cents(budget?.values.ideal ?? "0"),
    hasBudget: !!budget,
  };
  for (const e of entries.filter(
    (e) =>
      e.kind === "movement" &&
      e.values.date >= week &&
      e.values.date < endString,
  )) {
    const v = e.values;
    const amount = cents(v.amount);
    const account = v.account === "Personal" ? "personal" : "grocery";
    if (v.type === "Gasto") {
      result[account] -= amount;
      result.expenses += amount;
    }
    if (v.type === "Ingreso extra") result[account] += amount;
    if (v.type === "Ahorro transferido") {
      result[account] -= amount;
      result.saving += amount;
    }
    if (v.type === "Retiro del ahorro") {
      result[account] += amount;
      result.saving -= amount;
    }
  }
  return result;
}
export function weightedGrade(entries: Entry[], semester: string) {
  const subjects = entries.filter(
    (e) =>
      e.kind === "subject" &&
      e.values.semester === semester &&
      e.values.grade !== "",
  );
  const credits = subjects.reduce((s, e) => s + Number(e.values.credits), 0);
  return credits
    ? subjects.reduce(
        (s, e) => s + Number(e.values.credits) * Number(e.values.grade),
        0,
      ) / credits
    : null;
}
export function menuFor(entries: Entry[], date: string) {
  const d = new Date(`${date}T12:00:00`);
  const day = [
    "Domingo",
    "Lunes",
    "Martes",
    "Miércoles",
    "Jueves",
    "Viernes",
    "Sábado",
  ][d.getDay()];
  return ["Desayuno", "Comida", "Cena"]
    .map(
      (meal) =>
        entries.find(
          (e) =>
            e.kind === "menu" &&
            e.values.meal === meal &&
            e.values.date === date,
        ) ??
        entries.find(
          (e) =>
            e.kind === "menu" &&
            e.values.meal === meal &&
            e.values.day === day &&
            !e.values.date,
        ),
    )
    .filter((e): e is Entry => !!e && !e.values.skip);
}

export function moduleActive(
  entries: Entry[],
  module: string,
  date: string,
): boolean {
  const setting = entries
    .filter(
      (e) =>
        e.kind === "moduleSetting" &&
        e.values.module === module &&
        e.values.from <= date,
    )
    .sort((a, b) => b.values.from.localeCompare(a.values.from))[0];
  return !setting || setting.values.status === "Activo";
}
