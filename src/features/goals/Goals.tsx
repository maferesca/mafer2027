import { useState } from "react";
import { localDate, putPlan, removePlan } from "../../lib/data";
import { Icon } from "../../components/Icon";
import { shortDate } from "../../lib/format";
import type { Data, PlanItem } from "../../lib/data";
type Props = {
  data: Data;
  busy: boolean;
  commit: (data: Data) => Promise<boolean>;
};
const statuses = { todo: "Por hacer", doing: "En curso", done: "Completado" };
const priorities = { high: "Alta", normal: "Normal", low: "Baja" };
const kindNames = { goal: "Meta", task: "Pendiente" };
export function Goals({ data, busy, commit }: Props) {
  const [draft, setDraft] = useState<PlanItem | null>(null);
  const [error, setError] = useState("");
  const [showDone, setShowDone] = useState(false);
  function reveal() {
    requestAnimationFrame(() =>
      document
        .querySelector(".guided-form")
        ?.scrollIntoView({ block: "start" }),
    );
  }
  function edit(item: PlanItem) {
    setError("");
    setDraft({ ...item });
    reveal();
  }
  function toggle(item: PlanItem) {
    void commit(
      putPlan(data, {
        ...item,
        status: item.status === "done" ? "todo" : "done",
      }),
    );
  }
  function create(kind: PlanItem["kind"], goalId: string | null = null) {
    setError("");
    setDraft({
      id: crypto.randomUUID(),
      kind,
      title: "",
      notes: "",
      goalId,
      priority: "normal",
      due: null,
      status: "todo",
    });
    reveal();
  }
  const rank = { high: 0, normal: 1, low: 2 };
  const sorted = [...data.plans].sort(
    (a, b) =>
      rank[a.priority] - rank[b.priority] ||
      (a.due ?? "9999").localeCompare(b.due ?? "9999") ||
      a.title.localeCompare(b.title),
  );
  const visible = sorted.filter((p) => (p.status === "done") === showDone);
  const goals = visible.filter((p) => p.kind === "goal");
  // Los pasos se ven dentro de su meta; aquí van los demás.
  const tasks = visible.filter(
    (p) => p.kind === "task" && !goals.some((g) => g.id === p.goalId),
  );
  const existing = draft && data.plans.find((p) => p.id === draft.id);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!draft) return;
    setError("");
    try {
      if (
        await commit(
          putPlan(data, {
            ...draft,
            title: draft.title.trim(),
            notes: draft.notes.trim(),
          }),
        )
      )
        setDraft(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Revisa los datos.");
    }
  }
  return (
    <section className="goals-panel">
      <h1>
        Mis <em>metas</em>
      </h1>
      <div className="segmented" aria-label="Mostrar">
        <button aria-pressed={!showDone} onClick={() => setShowDone(false)}>
          En camino
        </button>
        <button aria-pressed={showDone} onClick={() => setShowDone(true)}>
          Logradas
        </button>
      </div>
      <div className="capture-shortcuts">
        <button disabled={busy} onClick={() => create("goal")}>
          + Meta
        </button>
        <button disabled={busy} onClick={() => create("task")}>
          + Pendiente
        </button>
      </div>
      {draft && (
        <form className="guided-form" onSubmit={submit}>
          <fieldset disabled={busy}>
            <legend>
              {existing ? "Editar" : "Crear"}{" "}
              {kindNames[draft.kind].toLowerCase()}
            </legend>
            <label>
              Título
              <input
                required
                maxLength={120}
                value={draft.title}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
              />
            </label>
            <label>
              Fecha límite (opcional)
              <input
                type="date"
                value={draft.due ?? ""}
                onChange={(e) =>
                  setDraft({ ...draft, due: e.target.value || null })
                }
              />
            </label>
            {draft.kind === "task" && (
              <label>
                Meta relacionada
                <select
                  value={draft.goalId ?? ""}
                  onChange={(e) =>
                    setDraft({ ...draft, goalId: e.target.value || null })
                  }
                >
                  <option value="">Sin meta</option>
                  {data.plans
                    .filter((p) => p.kind === "goal")
                    .map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.title}
                      </option>
                    ))}
                </select>
              </label>
            )}
            <details className="optional-fields">
              <summary>Más detalles (opcional)</summary>
              <label>
                Prioridad
                <select
                  value={draft.priority}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      priority: e.target.value as PlanItem["priority"],
                    })
                  }
                >
                  {Object.entries(priorities).map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Estado
                <select
                  value={draft.status}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      status: e.target.value as PlanItem["status"],
                    })
                  }
                >
                  {Object.entries(statuses).map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Notas
                <textarea
                  maxLength={2000}
                  rows={3}
                  value={draft.notes}
                  onChange={(e) =>
                    setDraft({ ...draft, notes: e.target.value })
                  }
                />
              </label>
            </details>
            <div className="actions">
              <button type="submit">
                Guardar {kindNames[draft.kind].toLowerCase()}
              </button>
              <button type="button" onClick={() => setDraft(null)}>
                Cancelar
              </button>
              {existing && (
                <button
                  type="button"
                  onClick={async () => {
                    if (
                      window.confirm(
                        existing.kind === "goal"
                          ? "¿Eliminar esta meta? Sus pendientes se conservarán sin meta relacionada."
                          : "¿Eliminar este pendiente?",
                      ) &&
                      (await commit(removePlan(data, existing.id)))
                    )
                      setDraft(null);
                  }}
                >
                  Eliminar
                </button>
              )}
            </div>
          </fieldset>
          {error && <p role="alert">{error}</p>}
        </form>
      )}
      {!goals.length && !tasks.length && (
        <p className="muted">
          {showDone
            ? "Aquí aparecerá lo que vayas logrando."
            : "Escribe tu primera meta y divídela en pasos."}
        </p>
      )}
      {goals.map((goal) => {
        const steps = sorted.filter((p) => p.goalId === goal.id);
        const complete = steps.filter((p) => p.status === "done").length;
        return (
          <article className="goal-card" key={goal.id}>
            <button
              className="goal-title"
              aria-label={`Editar ${goal.title}`}
              disabled={busy}
              onClick={() => edit(goal)}
            >
              <h2>{goal.title}</h2>
              <small>
                {steps.length
                  ? `${complete} de ${steps.length} pasos`
                  : "Sin pasos todavía"}
                {goal.due ? ` · ${shortDate(goal.due)}` : ""}
              </small>
            </button>
            <GoalPath
              done={goal.status === "done" ? steps.length : complete}
              total={steps.length}
              arrived={goal.status === "done"}
            />
            <TaskList items={steps} {...{ busy, toggle, edit }} />
            <div className="actions">
              {!showDone && (
                <button disabled={busy} onClick={() => create("task", goal.id)}>
                  + Paso
                </button>
              )}
              <button disabled={busy} onClick={() => toggle(goal)}>
                {showDone ? "Retomar meta" : "Meta lograda"}
              </button>
            </div>
          </article>
        );
      })}
      {tasks.length > 0 && (
        <section>
          <div className="section-heading">
            <h2>Pendientes</h2>
          </div>
          <div className="goal-card">
            <TaskList items={tasks} {...{ busy, toggle, edit }} />
          </div>
        </section>
      )}
    </section>
  );
}
function TaskList({
  items,
  busy,
  toggle,
  edit,
}: {
  items: PlanItem[];
  busy: boolean;
  toggle: (item: PlanItem) => void;
  edit: (item: PlanItem) => void;
}) {
  return (
    <ul className="check-list">
      {items.map((t) => {
        const done = t.status === "done";
        const late = !done && t.due && t.due < localDate();
        return (
          <li key={t.id} className={done ? "done" : ""}>
            <button
              className="check"
              disabled={busy}
              aria-pressed={done}
              aria-label={`Completar ${t.title}`}
              onClick={() => toggle(t)}
            >
              <span>{done && <Icon name="check" />}</span>
            </button>
            <button
              className="check-text"
              disabled={busy}
              aria-label={`Editar ${t.title}`}
              onClick={() => edit(t)}
            >
              <strong>{t.title}</strong>
              {!done && (t.due || t.status === "doing") && (
                <small>
                  {[
                    late && "Atrasado",
                    t.status === "doing" && "En curso",
                    t.due && shortDate(t.due),
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </small>
              )}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
/** Caminito por la arena: una huella por paso y la bandera al final. */
function GoalPath({
  done,
  total,
  arrived,
}: {
  done: number;
  total: number;
  arrived: boolean;
}) {
  const point = (t: number) => ({
    x: 14 + t * 262,
    y: 42 - t * 12 + Math.sin(t * Math.PI * 3) * 9,
  });
  const path = (to: number) =>
    Array.from({ length: 41 }, (_, i) => {
      const { x, y } = point((i / 40) * to);
      return `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`;
    }).join("");
  const progress = arrived ? 1 : total ? done / (total + 1) : 0;
  const marks = Math.min(total, 10);
  return (
    <svg className="goal-path" viewBox="0 0 310 66" aria-hidden="true">
      <path d={path(1)} className="path-track" />
      {progress > 0 && <path d={path(progress)} className="path-done" />}
      <circle cx="14" cy="42" r="6" className="path-dot on" />
      {Array.from({ length: marks }, (_, i) => {
        const at = (i + 1) / (marks + 1);
        const { x, y } = point(at);
        return (
          <circle
            key={i}
            cx={x}
            cy={y}
            r="6"
            className={`path-dot ${at <= progress + 0.001 ? "on" : ""}`}
          />
        );
      })}
      <g className={`path-flag ${arrived ? "on" : ""}`}>
        <path d="M279 34V6" />
        <path d="M280 6l20 7-20 7z" />
      </g>
    </svg>
  );
}
