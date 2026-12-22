import { EntryEditor } from "./EntryEditor";
import { useState } from "react";
import { localDate, validateData, weekStart } from "../../lib/data";
import type { Data } from "../../lib/data";
import { specs, financeSummary, weightedGrade, menuFor } from "./schema";
import type { Entry } from "./schema";
const money = (n: number) =>
  new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" }).format(
    n / 100,
  );
export function Workspace({
  module,
  data,
  busy,
  commit,
}: {
  module: string;
  data: Data;
  busy: boolean;
  commit: (data: Data) => Promise<boolean>;
}) {
  const kinds = Object.keys(specs).filter((k) => specs[k].module === module);
  const [draft, setDraft] = useState<Entry | null>(null);
  const [error, setError] = useState("");
  const [date, setDate] = useState(localDate());
  const [semester, setSemester] = useState("");
  const [filter, setFilter] = useState("all");
  const entries = data.entries.filter((e) => specs[e.kind].module === module);
  const moduleNames: Record<string, string> = {
    health: "Registros de salud",
    settings: "Ajustes de módulos",
    projects: "Proyectos",
    finances: "Finanzas",
    university: "Universidad",
    languages: "Idiomas",
    opportunities: "Oportunidades",
    food: "Alimentación",
    home: "Mi departamento",
    calendar: "Eventos",
  };
  const summary = financeSummary(data.entries, weekStart(date));
  function create(kind: string, preset: Record<string, string> = {}) {
    const values: Record<string, string> = {};
    for (const f of specs[kind].fields)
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
    if (kind === "language") {
      values.minutes = "30";
      values.title =
        data.entries.filter((e) => e.kind === "language").at(-1)?.values
          .title ?? "";
    }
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
    try {
      return await commit(validateData(next));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Revisa los datos.");
      return false;
    }
  }
  async function shopping() {
    const added: Entry[] = [];
    for (let offset = 0; offset < 7; offset++) {
      const d = new Date(`${date}T12:00:00`);
      d.setDate(d.getDate() + offset);
      const actual = localDate(d);
      for (const menu of menuFor(data.entries, actual)) {
        const recipe = data.entries.find((e) => e.id === menu.values.recipe);
        if (!recipe) continue;
        recipe.values.ingredients
          .split("\n")
          .filter((s) => s.trim())
          .forEach((line, i) =>
            added.push({
              id: `shop-${menu.id}-${actual}-${i}`,
              kind: "shopping",
              values: {
                title: `${line.trim()} · ${actual} ${menu.values.meal}`,
                status: "Por comprar",
                notes: `Para ${menu.values.title}`,
              },
            }),
          );
      }
    }
    if (!added.length) {
      setError("Primero vincula recetas con ingredientes al menú.");
      return;
    }
    await persist({
      ...data,
      entries: [
        ...data.entries,
        ...added.filter((e) => !data.entries.some((c) => c.id === e.id)),
      ],
    });
  }
  return (
    <section className="workspace-panel">
      <p className="eyebrow">TU ESPACIO</p>
      <h1 className="shared-area-title">{moduleNames[module]}</h1>
      {["finances", "food", "home", "calendar", "languages"].includes(
        module,
      ) && (
        <label>
          Fecha de consulta
          <input
            type="date"
            required
            value={date}
            onChange={(e) => {
              if (e.target.value) setDate(e.target.value);
            }}
          />
        </label>
      )}
      {module === "finances" && (
        <section className="summary-card">
          <h2>Semana del {weekStart(date)}</h2>
          {!summary.hasBudget && (
            <button
              disabled={busy}
              onClick={() => {
                const previous = data.entries
                  .filter(
                    (e) =>
                      e.kind === "budget" && e.values.week < weekStart(date),
                  )
                  .sort((a, b) =>
                    b.values.week.localeCompare(a.values.week),
                  )[0];
                if (!previous) {
                  setError("Crea primero un presupuesto semanal.");
                  return;
                }
                void persist({
                  ...data,
                  entries: [
                    ...data.entries,
                    {
                      ...previous,
                      id: crypto.randomUUID(),
                      values: { ...previous.values, week: weekStart(date) },
                    },
                  ],
                });
              }}
            >
              Copiar presupuesto anterior
            </button>
          )}
          <p>
            Disponible planificado personal:{" "}
            <strong>{money(summary.personal)}</strong>
          </p>
          <p>
            Disponible planificado despensa:{" "}
            <strong>{money(summary.grocery)}</strong>
          </p>
          <p>
            Gastos: {money(summary.expenses)} · Ahorro neto transferido:{" "}
            {money(summary.saving)}
          </p>
          <p>
            Meta mínima: {money(summary.minimum)} · ideal:{" "}
            {money(summary.ideal)}
          </p>
          <details className="inline-help">
            <summary>Cómo funciona</summary>
            <p className="status-note">
              {summary.hasBudget
                ? "El presupuesto es una planificación, no un ingreso recibido."
                : "Sin presupuesto para esta semana: el disponible solo refleja movimientos registrados."}{" "}
              El saldo no gastado no se cuenta como ahorro. Los retiros restan
              al ahorro transferido de la semana.
            </p>
          </details>
        </section>
      )}
      {module === "university" && (
        <section className="summary-card">
          <label>
            Semestre para promedio
            <select
              value={semester}
              onChange={(e) => setSemester(e.target.value)}
            >
              <option value="">Selecciona</option>
              {[...new Set(entries.map((e) => e.values.semester))].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <p>
            Promedio ponderado:{" "}
            {semester
              ? (weightedGrade(entries, semester)?.toFixed(2) ??
                "Sin calificaciones")
              : "—"}
          </p>
          <p className="status-note">
            Se pondera por créditos. Las materias sin nota se excluyen; una nota
            de cero sí cuenta.
          </p>
        </section>
      )}
      {module === "languages" && (
        <section className="summary-card">
          <h2>Semana del {weekStart(date)}</h2>
          {[...new Set(entries.map((e) => e.values.title))].map((name) => (
            <p key={name}>
              {name}:{" "}
              {entries
                .filter(
                  (e) =>
                    e.values.title === name &&
                    weekStart(e.values.date) === weekStart(date),
                )
                .reduce((s, e) => s + Number(e.values.minutes), 0)}{" "}
              min
            </p>
          ))}
          <p className="status-note">
            Estas sesiones son un registro de aprendizaje independiente de los
            hábitos; no se suman dos veces automáticamente.
          </p>
        </section>
      )}
      {module === "projects" && (
        <section className="summary-card">
          <h2>Avances</h2>
          {entries
            .filter((e) => e.kind === "project")
            .map((p) => {
              const tasks = entries.filter(
                (t) => t.kind === "projectTask" && t.values.project === p.id,
              );
              return (
                <p key={p.id}>
                  {p.values.title}:{" "}
                  {tasks.filter((t) => t.values.status === "Hecho").length} /{" "}
                  {tasks.length} actividades · {p.values.users || 0} usuarios
                  validados
                </p>
              );
            })}
        </section>
      )}
      {module === "food" && (
        <section className="summary-card">
          <h2>Menú del {date}</h2>
          {menuFor(entries, date).map((e) => (
            <p key={e.id}>
              {e.values.meal}: {e.values.title}
            </p>
          ))}
          <details className="inline-help">
            <summary>Cómo funciona</summary>
            <p className="status-note">
              Un menú con fecha sustituye solo esa comida ese día. Sin fecha se
              repite cada semana. Las cantidades de ingredientes se conservan
              como las escribiste.
            </p>
          </details>
          <button disabled={busy} onClick={() => void shopping()}>
            Generar despensa para 7 días
          </button>
        </section>
      )}
      {module === "home" && (
        <section className="summary-card">
          <h2>Hoy en casa</h2>
          {entries
            .filter(
              (e) =>
                e.kind === "chore" &&
                (e.values.day === "Diario" ||
                  e.values.day ===
                    [
                      "Domingo",
                      "Lunes",
                      "Martes",
                      "Miércoles",
                      "Jueves",
                      "Viernes",
                      "Sábado",
                    ][new Date(`${date}T12:00:00`).getDay()]),
            )
            .map((e) => {
              const done = entries.find(
                (d) =>
                  d.kind === "choreDone" &&
                  d.values.chore === e.id &&
                  d.values.date === date,
              );
              return (
                <p key={e.id}>
                  {e.values.title}{" "}
                  <button
                    disabled={busy}
                    onClick={() =>
                      void persist({
                        ...data,
                        entries: done
                          ? data.entries.filter((x) => x.id !== done.id)
                          : [
                              ...data.entries,
                              {
                                id: crypto.randomUUID(),
                                kind: "choreDone",
                                values: {
                                  title: e.values.title,
                                  chore: e.id,
                                  date,
                                  notes: "",
                                },
                              },
                            ],
                      })
                    }
                  >
                    {done ? "Desmarcar" : "Marcar hecha"}
                  </button>
                </p>
              );
            })}
        </section>
      )}
      <div className="capture-shortcuts">
        {module === "finances" ? (
          <>
            <button
              disabled={busy}
              onClick={() => create("movement", { type: "Gasto" })}
            >
              <span aria-hidden="true">−</span>Registrar gasto
            </button>
            <button
              disabled={busy}
              onClick={() => create("movement", { type: "Ahorro transferido" })}
            >
              <span aria-hidden="true">+</span>Apartar ahorro
            </button>
            <button disabled={busy} onClick={() => create("budget")}>
              Presupuesto semanal
            </button>
          </>
        ) : module === "languages" ? (
          <button disabled={busy} onClick={() => create("language")}>
            + Registrar sesión
          </button>
        ) : (
          kinds
            .filter((k) => k !== "choreDone")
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
          onSave={(entry) =>
            persist({
              ...data,
              entries: [
                ...data.entries.filter((x) => x.id !== entry.id),
                entry,
              ],
            })
          }
        />
      )}
      {error && <p role="alert">{error}</p>}
      <label>
        Mostrar registros
        <select value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="all">Todos</option>
          {kinds.map((k) => (
            <option value={k} key={k}>
              {specs[k].name}
            </option>
          ))}
        </select>
      </label>
      {!entries.length && (
        <p className="status-note">
          Aún no hay registros. Añade el primero cuando quieras.
        </p>
      )}
      <div className="plan-list">
        {entries
          .filter(
            (e) =>
              (filter === "all" || e.kind === filter) &&
              (module !== "calendar" || e.values.date === date),
          )
          .map((e) => (
            <article className="plan-card" key={e.id}>
              <span className="tag">{specs[e.kind].name}</span>
              <h2>{e.values.title}</h2>
              <details className="entry-details">
                <summary>Detalles</summary>
                {specs[e.kind].fields
                  .filter((f) => f.key !== "title" && e.values[f.key])
                  .map((f) => (
                    <p className="entry-field" key={f.key}>
                      <strong>{f.label}: </strong>
                      {f.type === "url" ? (
                        <a
                          href={e.values[f.key]}
                          target="_blank"
                          rel="noreferrer"
                        >
                          Abrir enlace oficial
                        </a>
                      ) : f.ref ? (
                        data.entries.find((x) => x.id === e.values[f.key])
                          ?.values.title
                      ) : (
                        e.values[f.key]
                      )}
                    </p>
                  ))}
              </details>
              <div className="actions">
                {["movement", "language", "health", "event"].includes(
                  e.kind,
                ) && (
                  <button
                    disabled={busy}
                    onClick={() => {
                      setDraft({
                        ...structuredClone(e),
                        id: crypto.randomUUID(),
                        values: { ...e.values, date },
                      });
                      setError("");
                      requestAnimationFrame(() =>
                        document
                          .querySelector(".guided-form")
                          ?.scrollIntoView({ block: "start" }),
                      );
                    }}
                  >
                    Repetir
                  </button>
                )}
                {e.kind === "shopping" && (
                  <button
                    disabled={busy}
                    aria-pressed={e.values.status === "Comprado"}
                    onClick={() =>
                      void persist({
                        ...data,
                        entries: data.entries.map((x) =>
                          x.id === e.id
                            ? {
                                ...x,
                                values: {
                                  ...x.values,
                                  status:
                                    x.values.status === "Comprado"
                                      ? "Por comprar"
                                      : "Comprado",
                                },
                              }
                            : x,
                        ),
                      })
                    }
                  >
                    {e.values.status === "Comprado"
                      ? "✓ Comprado"
                      : "Marcar comprado"}
                  </button>
                )}
                {e.kind === "projectTask" && (
                  <button
                    disabled={busy}
                    aria-pressed={e.values.status === "Hecho"}
                    onClick={() =>
                      void persist({
                        ...data,
                        entries: data.entries.map((x) =>
                          x.id === e.id
                            ? {
                                ...x,
                                values: {
                                  ...x.values,
                                  status:
                                    x.values.status === "Hecho"
                                      ? "Pendiente"
                                      : "Hecho",
                                },
                              }
                            : x,
                        ),
                      })
                    }
                  >
                    {e.values.status === "Hecho" ? "✓ Hecho" : "Completar"}
                  </button>
                )}
                <button
                  disabled={busy}
                  onClick={() => {
                    setDraft(structuredClone(e));
                    setError("");
                    window.scrollTo({ top: 0 });
                  }}
                >
                  Editar registro
                </button>
                <button
                  disabled={busy}
                  onClick={() => {
                    const linked = data.entries.some((x) =>
                      specs[x.kind].fields.some(
                        (f) => f.ref && x.values[f.key] === e.id,
                      ),
                    );
                    if (linked) {
                      setError(
                        "Este registro tiene elementos vinculados. Edita o elimina esos vínculos antes de borrarlo.",
                      );
                      return;
                    }
                    if (window.confirm("¿Eliminar este registro?"))
                      void persist({
                        ...data,
                        entries: data.entries.filter((x) => x.id !== e.id),
                      });
                  }}
                >
                  Eliminar registro
                </button>
              </div>
            </article>
          ))}
      </div>
    </section>
  );
}
