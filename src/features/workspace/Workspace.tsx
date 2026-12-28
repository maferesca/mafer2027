import { EntryEditor } from "./EntryEditor";
import { useState } from "react";
import {
  localDate,
  putHabitRecord,
  validateData,
  weekStart,
} from "../../lib/data";
import type { Data } from "../../lib/data";
import { specs } from "./schema";
import {
  BillsPanel,
  MonthNav,
  MonthsPanel,
  PotsPanel,
  WeekPanel,
  financeViews,
} from "./FinancePanels";
import {
  CyclePanel,
  MoodsPanel,
  WorkoutsPanel,
  healthViews,
} from "./HealthPanels";
import { toggleWorkout } from "./workouts";
import {
  DeadlinesPanel,
  HistoryPanel,
  SubjectsPanel,
  universityViews,
} from "./UniversityPanels";
import { deadlineText, sortDeadlines } from "./university";
import { StreakPanel, WordsPanel, languageViews } from "./LanguagePanels";
import { MenuWeek, ShoppingPanel, foodViews } from "./FoodPanels";
import {
  dayOf,
  mealAt,
  meals,
  moveMeal,
  parseSlot,
  resetSlot,
  saveMeal,
  setSlot,
  shoppingList,
  slotKey,
} from "./menu";
import type { Slot } from "./menu";
import { CleaningWeek, homeViews } from "./HomePanels";
import { findTask, moveTask, nextTask, rhythm, toggleTask } from "./home";
import type { Task } from "./home";
import { Habits } from "../habits/Habits";
import { isHabitArea, waterHabit } from "../habits/areas";
import { amountStep } from "../dashboard/metrics";
import { healthValue } from "./health";
import type { Water } from "./Panels";
import { DateStrip } from "../../components/DateStrip";
import { Icon } from "../../components/Icon";
import { money, shortDate } from "../../lib/format";
import { HealthPanel, LanguagesPanel } from "./Panels";
import { ProjectsBoard, projectViews } from "./ProjectPanels";
import { dropProject, newStep, sortSteps } from "./projects";
import { OpportunitiesBoard, opportunityViews } from "./OpportunityPanels";
import { isClosed } from "./opportunities";
import type { Entry } from "./schema";
import { DragGhost, Grip, UndoBar, useUndo } from "../../components/Drag";
import { moveActivity } from "../routines/move";
import type { Target } from "../routines/move";
import { useDrag } from "../routines/useDrag";
export function Workspace({
  module,
  data,
  busy,
  commit,
  initialView,
}: {
  module: string;
  initialView?: string;
  data: Data;
  busy: boolean;
  commit: (data: Data) => Promise<boolean>;
}) {
  const views = pageViews[module];
  const first = views ? Object.keys(views)[0] : "";
  const [view, setView] = useState(initialView ?? first);
  // La primera pestaña es la principal de cada página.
  const main = view === first;
  const health = module === "health";
  const finances = module === "finances";
  const kinds = views
    ? views[view].kinds
    : Object.keys(specs).filter((k) => specs[k].module === module);
  const [draft, setDraft] = useState<Entry | null>(null);
  const [error, setError] = useState("");
  const [date, setDate] = useState(localDate());
  const [filter, setFilter] = useState("all");
  const [limit, setLimit] = useState(10);
  const [undo, setUndo] = useUndo();
  const { dragging, ghost, start } = useDrag((id, _, target) => {
    if (view === "menu") void dropMeal(parseSlot(id), mealTarget(id, target));
    else if ("date" in target) {
      if (view === "cleaning") void dropTask(id, target.date);
      else void moveEvent(id, target.date);
    }
  });
  // Sobre la tira de días se conserva la misma comida.
  function mealTarget(id: string, target: Target): Slot {
    if ("time" in target) return parseSlot(target.time);
    const slot = parseSlot(id);
    return "date" in target ? { ...slot, date: target.date } : slot;
  }
  const calendar = module === "calendar";
  const target = dragging?.target;
  const over = target && "date" in target ? target.date : "";
  const from =
    view === "cleaning"
      ? dragging && findTask(data.entries, dragging.id)?.on
      : data.entries.find((e) => e.id === dragging?.id)?.values.date;
  function ghostText() {
    if (view !== "menu") {
      if (!over) return "Suelta en un día";
      return over === from
        ? "Se queda en este día"
        : `Pasar al ${dayName(over).toLowerCase()}`;
    }
    if (!dragging || !target) return "Suelta en una comida";
    const to = mealTarget(dragging.id, target);
    if (slotKey(to) === dragging.id) return "Se queda aquí";
    const other = mealAt(data.entries, to)?.values.title;
    return other ? `Cambiar por ${other}` : `Pasar a ${slotName(to)}`;
  }
  const entries = data.entries.filter((e) => kinds.includes(e.kind));
  const moduleNames: Record<string, string> = {
    health: "Salud",
    settings: "Activar ámbitos",
    projects: "Proyectos",
    finances: "Finanzas",
    university: "Universidad",
    languages: "Idiomas",
    opportunities: "Oportunidades",
    food: "Alimentación",
    home: "Hogar",
    calendar: "Eventos",
  };
  function create(kind: string, preset: Record<string, string> = {}) {
    const values: Record<string, string> = {};
    for (const f of specs[kind].fields)
      if (!f.optional)
        values[f.key] =
          f.type === "select"
            ? f.options![0]
            : f.key === "date"
              ? date
              : f.key === "week"
                ? weekStart(date)
                : "";
    if (kind === "movement") {
      values.type = "Gasto";
      values.category = "Otros";
    }
    if (kind === "bill") {
      values.from = localDate();
      values.every = "Mensual";
      values.category = "Renta y servicios";
    }
    if (kind === "chore") {
      values.every = "Cada semana";
      values.day = dayOf(date);
      values.from = localDate();
    }
    if (kind === "language") {
      values.minutes = "30";
      values.title =
        data.entries.filter((e) => e.kind === "language").at(-1)?.values
          .title ?? "";
    }
    if (kind === "subject")
      values.semester =
        data.entries.filter((e) => e.kind === "subject").at(-1)?.values
          .semester ?? "";
    const project = data.entries.filter((e) => e.kind === "project");
    if (kind === "projectTask" && project.length === 1)
      values.project = project[0].id;
    setDraft({
      id: crypto.randomUUID(),
      kind,
      values: { ...values, ...preset },
    });
    requestAnimationFrame(() =>
      document
        .querySelector(".guided-form")
        ?.scrollIntoView({ behavior: "smooth", block: "start" }),
    );
    setError("");
  }
  async function persist(next: Data) {
    setUndo(null);
    try {
      return await commit(validateData(next));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Revisa los datos.");
      return false;
    }
  }
  async function moveEvent(id: string, day: string) {
    const event = data.entries.find((e) => e.id === id);
    if (!event) return;
    const next = moveActivity(data, event.values.date, id, { date: day });
    if (next !== data && (await persist(next)))
      setUndo({
        before: data,
        text: `${event.values.title} pasó al ${shortDate(day)}`,
      });
  }
  function moveByKey(key: React.KeyboardEvent, e: Entry) {
    const step = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[
      key.key
    ];
    if (!step) return;
    key.preventDefault();
    void moveEvent(e.id, addDays(e.values.date, step));
  }
  async function shopping() {
    const next = shoppingList(data.entries, localDate());
    if (next) await persist({ ...data, entries: next });
    else
      setError(
        "Primero agrega recetas y elígelas en tu menú de los próximos 7 días.",
      );
  }
  /** Guarda un cambio de un toque; con texto, permite deshacerlo. */
  async function change(entries: Entry[], text?: string) {
    setError("");
    const saved = await persist({ ...data, entries });
    if (saved && text) setUndo({ before: data, text });
    return saved;
  }
  const replace = (entry: Entry) =>
    data.entries.map((x) => (x.id === entry.id ? entry : x));
  function removeProject(project: Entry) {
    const steps = data.entries.filter(
      (e) => e.kind === "projectTask" && e.values.project === project.id,
    ).length;
    if (
      window.confirm(
        steps
          ? `¿Eliminar este proyecto? También se ${steps === 1 ? "borra su paso" : `borran sus ${steps} pasos`}.`
          : "¿Eliminar este proyecto?",
      )
    )
      save(dropProject(data.entries, project.id));
  }
  async function dropTask(key: string, day: string) {
    const task = findTask(data.entries, key);
    if (!task || task.on === day) return;
    const next = moveTask(data.entries, task, day);
    if (await persist({ ...data, entries: next }))
      setUndo({
        before: data,
        text: `${task.chore.values.title} pasó al ${shortDate(day)}`,
      });
  }
  async function markTask(task: Task) {
    const next = toggleTask(data.entries, task, localDate());
    const { title } = task.chore.values;
    if (await persist({ ...data, entries: next }))
      setUndo({
        before: data,
        text: task.done ? `${title} sigue pendiente` : `${title}, listo`,
      });
  }
  /** Cambia una comida de lugar y permite deshacerlo. */
  async function dropMeal(from: Slot, to: Slot) {
    const title = mealAt(data.entries, from)?.values.title;
    const other = mealAt(data.entries, to)?.values.title;
    const next = moveMeal(data.entries, from, to);
    if (next !== data.entries && (await persist({ ...data, entries: next })))
      setUndo({
        before: data,
        text: other
          ? `${title} y ${other} cambiaron de lugar`
          : `${title} pasó a ${slotName(to)}`,
      });
  }
  function moveMealByKey(key: React.KeyboardEvent, slot: Slot) {
    const row = { ArrowUp: -1, ArrowDown: 1 }[key.key];
    const column = { ArrowLeft: -1, ArrowRight: 1 }[key.key];
    if (!row && !column) return;
    key.preventDefault();
    const meal = meals[meals.indexOf(slot.meal) + (row ?? 0)];
    if (meal)
      void dropMeal(slot, { date: addDays(slot.date, column ?? 0), meal });
  }
  function copyBudget() {
    const week = weekStart(date);
    const previous = data.entries
      .filter((e) => e.kind === "budget" && e.values.week < week)
      .sort((a, b) => b.values.week.localeCompare(a.values.week))[0];
    if (!previous) {
      setError("Crea primero un presupuesto semanal.");
      return;
    }
    save([
      ...data.entries,
      {
        ...previous,
        id: crypto.randomUUID(),
        values: { ...previous.values, week },
      },
    ]);
  }
  const save = (next: Entry[]) => {
    setError("");
    void persist({ ...data, entries: next });
  };
  const edit = (entry: Entry) => {
    setDraft(entry);
    setError("");
    requestAnimationFrame(() =>
      document
        .querySelector(".guided-form")
        ?.scrollIntoView({ block: "start" }),
    );
  };
  function remove(entry: Entry) {
    const links = data.entries.filter((x) =>
      specs[x.kind].fields.some((f) => f.ref && x.values[f.key] === entry.id),
    );
    // Lo que anota la app sola se va con su tarea.
    const own = links.filter((x) => automatic.includes(x.kind));
    const linked = links.length > own.length;
    if (linked) {
      setError(
        "Este registro tiene elementos vinculados. Edita o elimina esos vínculos antes de borrarlo.",
      );
      return;
    }
    if (
      window.confirm(
        own.length
          ? "¿Eliminar este registro? También se borra su historial."
          : "¿Eliminar este registro?",
      )
    )
      save(data.entries.filter((x) => x !== entry && !own.includes(x)));
  }
  const glass = module === "health" ? waterHabit(data, date) : undefined;
  function water(): Water | null {
    if (!glass) return null;
    const record = data.habitRecords.find(
      (r) => r.habitId === glass.id && r.date === date,
    );
    // Los vasos anotados antes de unirlos cuentan hasta el primer cambio.
    const noted = /^vasos?$/i.test(glass.unit)
      ? healthValue(data.entries, "water", date)
      : null;
    return {
      value: record?.value ?? noted ?? 0,
      target: glass.target,
      unit: glass.unit,
      step: amountStep(glass.target),
      put: (value) =>
        void persist(
          putHabitRecord(data, {
            habitId: glass.id,
            date,
            value,
            paused: record?.paused ?? false,
          }),
        ),
    };
  }
  const panel = { entries: data.entries, date, busy };
  const when = (e: Entry) =>
    e.values.date || e.values.week || e.values.due || e.values.from || "";
  const sorted = entries
    .filter((e) => filter === "all" || e.kind === filter)
    .filter((e) => view !== "results" || isClosed(e))
    .reverse()
    .sort((a, b) =>
      calendar
        ? a.values.time.localeCompare(b.values.time)
        : when(b).localeCompare(when(a)),
    );
  const shown =
    view === "due"
      ? sortDeadlines(sorted, localDate())
      : view === "steps"
        ? sortSteps(entries)
        : view === "shopping"
          ? // Lo pendiente primero; `sort` conserva el orden dentro de cada grupo.
            [...sorted].sort(
              (a, b) =>
                Number(a.values.status === "Comprado") -
                Number(b.values.status === "Comprado"),
            )
          : sorted;
  const week = Array.from({ length: 7 }, (_, i) => addDays(weekStart(date), i));
  const record = (e: Entry) => {
    const flag = doneFlags[e.kind];
    const done = flag && e.values.status === flag[1];
    return (
      <div
        className={`record ${done ? "done" : ""} ${dragging?.id === e.id ? "lifted" : ""}`}
        key={e.id}
        data-item={e.id}
      >
        {flag && (
          <button
            className="check"
            disabled={busy}
            aria-pressed={done}
            aria-label={`${flag[1]}: ${e.values.title}`}
            onClick={() =>
              save(
                data.entries.map((x) =>
                  x.id === e.id
                    ? {
                        ...x,
                        values: {
                          ...x.values,
                          status: done ? flag[0] : flag[1],
                        },
                      }
                    : x,
                ),
              )
            }
          >
            <span>{done && <Icon name="check" />}</span>
          </button>
        )}
        <details>
          <summary>
            <strong>{e.values.title}</strong>
            <small>{recordLine(e, data.entries)}</small>
          </summary>
          {specs[e.kind].fields
            .filter((f) => f.key !== "title" && !f.hidden && e.values[f.key])
            .map((f) => (
              <p className="entry-field" key={f.key}>
                <strong>{f.label}: </strong>
                {f.type === "url" ? (
                  <a href={e.values[f.key]} target="_blank" rel="noreferrer">
                    Abrir enlace oficial
                  </a>
                ) : f.ref ? (
                  data.entries.find((x) => x.id === e.values[f.key])?.values
                    .title
                ) : (
                  e.values[f.key]
                )}
              </p>
            ))}
          <div className="actions">
            <button disabled={busy} onClick={() => edit(structuredClone(e))}>
              Editar
            </button>
            {["movement", "language", "health", "event"].includes(e.kind) && (
              <button
                disabled={busy}
                onClick={() =>
                  edit({
                    ...e,
                    id: crypto.randomUUID(),
                    values: repeatable(e, date),
                  })
                }
              >
                Repetir
              </button>
            )}
            <button disabled={busy} onClick={() => remove(e)}>
              Eliminar
            </button>
          </div>
        </details>
        {calendar && (
          <Grip
            title={e.values.title}
            disabled={busy || !!draft}
            onStart={(event) => start(event, e.id, e.values.title)}
            onKey={(event) => moveByKey(event, e)}
          />
        )}
      </div>
    );
  };
  return (
    <section
      className={dragging ? "workspace-panel dragging" : "workspace-panel"}
    >
      {!calendar && (
        <h1 className="shared-area-title">{moduleNames[module]}</h1>
      )}
      {views && (
        <div
          className="segmented"
          aria-label={`Vista de ${moduleNames[module]}`}
        >
          {Object.entries(views).map(([id, { name }]) => (
            <button
              key={id}
              aria-pressed={view === id}
              onClick={() => {
                setView(id);
                setDate(localDate());
                setDraft(null);
                setFilter("all");
                setLimit(10);
                setError("");
              }}
            >
              {name}
            </button>
          ))}
        </div>
      )}
      {["bills", "months", "cycle", "moods"].includes(view) && (
        <MonthNav date={date} onChange={setDate} />
      )}
      {(views
        ? (main &&
            !["university", "projects", "opportunities"].includes(module)) ||
          view === "workouts"
        : ["food", "home", "calendar", "languages", "health"].includes(
            module,
          )) && (
        <DateStrip
          date={date}
          onChange={setDate}
          drop={dragging ? over : undefined}
        />
      )}
      {finances && view === "week" && (
        <WeekPanel {...panel} onCopyBudget={copyBudget} />
      )}
      {finances && view === "pots" && (
        <PotsPanel
          entries={data.entries}
          busy={busy}
          onSave={(pot) =>
            create("movement", { type: "Ahorro transferido", pot: pot.id })
          }
          onEdit={(pot) => edit(structuredClone(pot))}
        />
      )}
      {finances && view === "bills" && <BillsPanel {...panel} save={save} />}
      {finances && view === "months" && <MonthsPanel {...panel} />}
      {view === "due" && <DeadlinesPanel entries={data.entries} />}
      {view === "history" && (
        <HistoryPanel
          entries={data.entries}
          busy={busy}
          onAdd={create}
          onEdit={(entry) => edit(structuredClone(entry))}
        />
      )}
      {view === "subjects" && (
        <SubjectsPanel
          entries={data.entries}
          busy={busy}
          onAdd={(subject) =>
            create("exam", { type: "Examen", subject: subject.id })
          }
          onEdit={(entry) => edit(structuredClone(entry))}
          onFinal={(subject, grade) =>
            save(
              data.entries.map((x) =>
                x.id === subject.id
                  ? { ...x, values: { ...x.values, grade } }
                  : x,
              ),
            )
          }
        />
      )}
      {view === "practice" && (
        <>
          <StreakPanel
            entries={data.entries}
            onReview={() => setView("words")}
          />
          <LanguagesPanel {...panel} />
        </>
      )}
      {view === "words" && (
        <WordsPanel
          entries={data.entries}
          busy={busy}
          onSave={(entries) => persist({ ...data, entries })}
        />
      )}
      {view === "workouts" && (
        <WorkoutsPanel
          {...panel}
          onToggle={(workout) =>
            void persist(toggleWorkout(data, workout, date, localDate()))
          }
        />
      )}
      {view === "cycle" && (
        <CyclePanel {...panel} save={save} onDate={setDate} />
      )}
      {view === "moods" && (
        <MoodsPanel {...panel} save={save} onDate={setDate} />
      )}
      {health && main && <HealthPanel {...panel} save={save} water={water()} />}
      {view === "board" && (
        <ProjectsBoard
          entries={data.entries}
          busy={busy}
          onStep={(step) => {
            const done = step.values.status === "Hecho";
            void change(
              replace({
                ...step,
                values: {
                  ...step.values,
                  status: done ? "Pendiente" : "Hecho",
                },
              }),
              `${step.values.title}${done ? " sigue pendiente" : ", listo"}`,
            );
          }}
          onAdd={(project, title) =>
            change([...data.entries, newStep(project.id, title)])
          }
          onStage={(project, stage) =>
            void change(
              replace({ ...project, values: { ...project.values, stage } }),
              `${project.values.title} pasó a ${stage}`,
            )
          }
          onEdit={(entry) => edit(structuredClone(entry))}
          onDelete={removeProject}
        />
      )}
      {view === "tracking" && (
        <OpportunitiesBoard
          entries={data.entries}
          busy={busy}
          onChange={(entry, text) => void change(replace(entry), text)}
          onEdit={(entry) => edit(structuredClone(entry))}
          onDelete={remove}
        />
      )}
      {view === "results" && !shown.length && (
        <section className="panel-card">
          <h2>Aún sin resultados</h2>
          <p className="muted">
            Aquí quedan guardadas las que ya te contestaron o dejaste pasar.
          </p>
        </section>
      )}
      {view === "menu" && (
        <MenuWeek
          entries={data.entries}
          week={week}
          date={date}
          busy={busy}
          over={
            dragging && target ? slotKey(mealTarget(dragging.id, target)) : ""
          }
          lifted={dragging?.id ?? ""}
          dayName={dayName}
          onGrip={(e, slot, title) => start(e, slotKey(slot), title)}
          onMove={moveMealByKey}
          onAdd={(slot) => create("menu", { ...slot, day: dayOf(slot.date) })}
          onEdit={(entry) => edit(structuredClone(entry))}
          onEmpty={(slot) => save(setSlot(data.entries, slot, null))}
          onReset={(slot) => save(resetSlot(data.entries, slot))}
          onDelete={remove}
        />
      )}
      {view === "shopping" && (
        <ShoppingPanel
          entries={data.entries}
          busy={busy}
          onList={() => void shopping()}
          onClear={() => {
            if (window.confirm("¿Borrar de la lista lo ya comprado?"))
              save(
                data.entries.filter(
                  (e) =>
                    e.kind !== "shopping" || e.values.status !== "Comprado",
                ),
              );
          }}
        />
      )}
      {view === "cleaning" && (
        <CleaningWeek
          entries={data.entries}
          week={week}
          date={date}
          busy={busy}
          over={over}
          lifted={dragging?.id ?? ""}
          dayName={dayName}
          onToggle={(task) => void markTask(task)}
          onGrip={(e, task) => start(e, task.key, task.chore.values.title)}
          onMove={(key, task) => {
            const step = {
              ArrowLeft: -1,
              ArrowUp: -1,
              ArrowRight: 1,
              ArrowDown: 1,
            }[key.key];
            if (!step) return;
            key.preventDefault();
            void dropTask(task.key, addDays(task.on, step));
          }}
        />
      )}
      {isHabitArea(module) && main && (
        <Habits
          data={data}
          busy={busy}
          commit={persist}
          date={date}
          area={module}
          inGlass={glass?.id}
        />
      )}
      <div className="capture-shortcuts">
        {finances && view === "pots" ? (
          <button disabled={busy} onClick={() => create("saving")}>
            + Frasco
          </button>
        ) : finances && view === "bills" ? (
          <button disabled={busy} onClick={() => create("bill")}>
            + Pago fijo
          </button>
        ) : ["months", "cycle", "moods", "words", "menu", "results"].includes(
            view,
          ) ? null : finances ? (
          <>
            <button
              disabled={busy}
              onClick={() => create("movement", { type: "Gasto" })}
            >
              − Gasto
            </button>
            <button
              disabled={busy}
              onClick={() => create("movement", { type: "Ahorro transferido" })}
            >
              + Ahorro
            </button>
            <button disabled={busy} onClick={() => create("budget")}>
              Presupuesto
            </button>
          </>
        ) : view === "history" ? (
          <>
            <button disabled={busy} onClick={() => create("semester")}>
              + Promedio de semestre
            </button>
            <button disabled={busy} onClick={() => create("subject")}>
              + Materia
            </button>
          </>
        ) : module === "languages" ? (
          <button disabled={busy} onClick={() => create("language")}>
            + Sesión
          </button>
        ) : (
          (quickKinds[view] ?? kinds)
            // Un paso necesita un proyecto.
            .filter(
              (k) =>
                k !== "projectTask" ||
                data.entries.some((e) => e.kind === "project"),
            )
            .map((k) => (
              <button disabled={busy} key={k} onClick={() => create(k)}>
                + {specs[k].name}
              </button>
            ))
        )}
      </div>
      {draft && (
        <EntryEditor
          key={draft.id}
          initial={draft}
          entries={data.entries}
          busy={busy}
          onCancel={() => setDraft(null)}
          onSave={async (entry) => {
            const entries =
              entry.kind === "menu"
                ? saveMeal(data.entries, entry)
                : data.entries;
            const saved = await persist({
              ...data,
              // Editar conserva el lugar del registro.
              entries: entries.some((x) => x.id === entry.id)
                ? entries.map((x) => (x.id === entry.id ? entry : x))
                : [...entries, entry],
            });
            // Regresa a la comida que se acaba de planear.
            const { date: day, meal } = draft.values;
            if (saved && entry.kind === "menu" && day)
              requestAnimationFrame(() =>
                document
                  .querySelector(`[data-time="${day}|${meal}"]`)
                  ?.scrollIntoView({ block: "center" }),
              );
            return saved;
          }}
        />
      )}
      {error && <p role="alert">{error}</p>}
      {entries.length > 0 && !calendar && view !== "results" && (
        <div className="section-heading">
          <h2>
            {view === "due"
              ? "Tareas y exámenes"
              : view === "words"
                ? "Todas tus palabras"
                : view === "shopping"
                  ? "Tu lista"
                  : view === "recipes"
                    ? "Tus recetas"
                    : view === "chores"
                      ? "Tus tareas"
                      : view === "steps"
                        ? "Todos tus pasos"
                        : "Registros"}
          </h2>
          {kinds.length > 1 && (
            <select
              className="record-filter"
              aria-label="Mostrar registros"
              value={filter}
              onChange={(e) => {
                setFilter(e.target.value);
                setLimit(10);
              }}
            >
              <option value="all">Todos</option>
              {kinds.map((k) => (
                <option value={k} key={k}>
                  {specs[k].name}
                </option>
              ))}
            </select>
          )}
        </div>
      )}
      {!shown.length && !calendar && main && kinds.length > 0 && (
        <p className="muted">Aún no hay registros.</p>
      )}
      {calendar && shown.some((e) => week.includes(e.values.date)) && (
        <p className="drag-hint">
          Arrastra <Icon name="grip" /> para cambiar el evento de día.
        </p>
      )}
      {calendar ? (
        <div className="event-week">
          {week.map((day) => {
            const events = shown.filter((e) => e.values.date === day);
            return (
              <section
                key={day}
                data-day={day}
                className={`event-day ${over === day ? "over" : ""} ${day === date ? "selected" : ""}`}
              >
                <h3>{dayName(day)}</h3>
                {events.length ? (
                  <div className="records">{events.map(record)}</div>
                ) : (
                  <p>Sin eventos</p>
                )}
              </section>
            );
          })}
        </div>
      ) : (
        <div className="records">
          {(view === "shopping" ? shown : shown.slice(0, limit)).map(record)}
        </div>
      )}
      {!calendar && view !== "shopping" && shown.length > limit && (
        <button className="quiet-button" onClick={() => setLimit(limit + 20)}>
          Ver más ({shown.length - limit})
        </button>
      )}
      {dragging && (
        <DragGhost ref={ghost} title={dragging.title} below={dragging.onStrip}>
          {ghostText()}
        </DragGhost>
      )}
      {undo && !dragging && (
        <UndoBar
          undo={undo}
          busy={busy}
          onUndo={(before) => void persist(before)}
        />
      )}
    </section>
  );
}
/** Pestañas de una página y los registros que muestra cada una. */
const pageViews: Record<
  string,
  Record<string, { name: string; kinds: string[] }>
> = {
  finances: {
    week: { name: financeViews.week, kinds: ["movement", "budget"] },
    pots: { name: financeViews.pots, kinds: ["saving"] },
    bills: { name: financeViews.bills, kinds: ["bill"] },
    months: { name: financeViews.months, kinds: [] },
  },
  food: {
    menu: { name: foodViews.menu, kinds: [] },
    shopping: { name: foodViews.shopping, kinds: ["shopping"] },
    recipes: { name: foodViews.recipes, kinds: ["recipe"] },
  },
  home: {
    cleaning: { name: homeViews.cleaning, kinds: [] },
    chores: { name: homeViews.chores, kinds: ["chore"] },
  },
  projects: {
    board: { name: projectViews.board, kinds: [] },
    steps: { name: projectViews.steps, kinds: ["projectTask"] },
  },
  opportunities: {
    tracking: { name: opportunityViews.tracking, kinds: [] },
    results: { name: opportunityViews.results, kinds: ["opportunity"] },
  },
  languages: {
    practice: { name: languageViews.practice, kinds: ["language"] },
    words: { name: languageViews.words, kinds: ["word"] },
  },
  university: {
    due: { name: universityViews.due, kinds: ["exam"] },
    subjects: { name: universityViews.subjects, kinds: ["subject"] },
    history: { name: universityViews.history, kinds: ["semester"] },
  },
  health: {
    day: { name: healthViews.day, kinds: ["health"] },
    workouts: { name: healthViews.workouts, kinds: ["workout"] },
    cycle: { name: healthViews.cycle, kinds: ["period"] },
    moods: { name: healthViews.moods, kinds: [] },
  },
};
/** Lo que se agrega en las pestañas que no muestran la lista de registros. */
const quickKinds: Record<string, string[] | undefined> = {
  cleaning: ["chore"],
  board: ["project"],
  tracking: ["opportunity"],
};
/** Al repetir un gasto no se paga dos veces el mismo pago fijo. */
function repeatable(e: Entry, date: string) {
  const values: Record<string, string> = { ...e.values, date };
  delete values.bill;
  delete values.billDate;
  return values;
}
function addDays(date: string, days: number) {
  const day = new Date(`${date}T12:00:00`);
  day.setDate(day.getDate() + days);
  return localDate(day);
}
function dayName(date: string) {
  const name = new Date(`${date}T12:00:00`).toLocaleDateString("es-MX", {
    weekday: "long",
    day: "numeric",
  });
  return name[0].toUpperCase() + name.slice(1);
}
// Estados que se marcan con un toque: [pendiente, hecho].
const doneFlags: Record<string, [string, string] | undefined> = {
  shopping: ["Por comprar", "Comprado"],
  projectTask: ["Pendiente", "Hecho"],
  exam: ["Pendiente", "Hecho"],
};
const count = (n: number, one: string, many: string) =>
  `${n} ${n === 1 ? one : many}`;
const slotName = ({ date, meal }: Slot) =>
  `${meal.toLowerCase()} del ${dayName(date).toLowerCase()}`;
/** Registros que la app crea sola y que no se ven en las listas. */
const automatic = ["choreDone", "choreMove"];
function nextChore(entries: Entry[], chore: Entry) {
  if (rhythm(chore) === "Cada día") return "";
  const next = nextTask(entries, chore, localDate());
  return next ? `Próxima, ${shortDate(next)}` : "";
}
function recordLine(e: Entry, entries: Entry[]): string {
  const v = e.values;
  const parts: Record<string, string[]> = {
    movement: [money(Math.round(Number(v.amount) * 100)), v.type],
    language: [`${v.minutes} min`],
    word: [v.meaning, v.language],
    health: [`${v.value} ${v.unit}`],
    event: [v.time, v.place],
    saving: [money(Math.round(Number(v.target) * 100)), v.status],
    period: [
      `${shortDate(v.from)} – ${v.to ? shortDate(v.to) : "sin final anotado"}`,
    ],
    workout: [v.status],
    bill: [money(Math.round(Number(v.amount) * 100)), v.every, v.status],
    exam: [
      entries.find((x) => x.id === v.subject)?.values.title ?? "",
      v.type,
      v.due && deadlineText(e, localDate(), shortDate(v.due)),
      v.grade && `Calificación ${v.grade}`,
    ],
    semester: [`Promedio ${v.average}`, v.credits && `${v.credits} créditos`],
    subject: [v.semester, v.grade && `Calificación ${v.grade}`],
    shopping: [v.notes.split("\n")[0]],
    recipe: [
      count(
        v.ingredients?.split("\n").filter((x) => x.trim()).length ?? 0,
        "ingrediente",
        "ingredientes",
      ),
    ],
    menu: [v.meal, v.date ? "" : v.day],
    chore: [
      rhythm(e),
      rhythm(e) === "Cada semana" ? v.day : "",
      nextChore(entries, e),
    ],
    project: [v.stage],
    projectTask: [
      entries.find((x) => x.id === v.project)?.values.title ?? "",
      v.status,
    ],
    opportunity: [v.status],
    moduleSetting: [v.status],
  };
  const day = v.date || v.due || v.week || v.from;
  return [
    ...(parts[e.kind] ?? [specs[e.kind].name]),
    !["event", "period", "exam", "chore"].includes(e.kind) && day
      ? shortDate(day)
      : "",
  ]
    .filter(Boolean)
    .join(" · ");
}
