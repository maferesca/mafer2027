import { useState } from "react";
import { localDate, putPlan, removePlan } from "../../lib/data";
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
  const [filter, setFilter] = useState("active");
  const [kind, setKind] = useState("all");
  const [goalFilter, setGoalFilter] = useState("all");
  function create(kind: PlanItem["kind"]) {
    setError("");
    setDraft({
      id: crypto.randomUUID(),
      kind,
      title: "",
      notes: "",
      goalId: null,
      priority: "normal",
      due: null,
      status: "todo",
    });
  }
  const visible = data.plans
    .filter(
      (p) =>
        (kind === "all" || p.kind === kind) &&
        (filter === "all" ||
          (filter === "done" ? p.status === "done" : p.status !== "done")) &&
        (goalFilter === "all" ||
          p.id === goalFilter ||
          p.goalId === goalFilter),
    )
    .sort((a, b) => {
      const rank = { high: 0, normal: 1, low: 2 };
      return (
        rank[a.priority] - rank[b.priority] ||
        (a.due ?? "9999").localeCompare(b.due ?? "9999") ||
        a.title.localeCompare(b.title)
      );
    });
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
      <p className="eyebrow">PASO A PASO</p>
      <h1>
        Metas y <em>pendientes.</em>
      </h1>
      <p className="intro">
        Convierte una meta en pasos concretos o anota algo suelto. Tú eliges la
        prioridad y la fecha.
      </p>
      <div className="actions">
        <button disabled={busy} onClick={() => create("goal")}>
          Nueva meta
        </button>
        <button disabled={busy} onClick={() => create("task")}>
          Nuevo pendiente
        </button>
      </div>
      {draft && (
        <form onSubmit={submit}>
          <fieldset disabled={busy}>
            <legend>
              {data.plans.some((p) => p.id === draft.id) ? "Editar" : "Crear"}{" "}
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
              Notas
              <textarea
                maxLength={2000}
                rows={3}
                value={draft.notes}
                onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
              />
            </label>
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
              Fecha límite (opcional)
              <input
                type="date"
                value={draft.due ?? ""}
                onChange={(e) =>
                  setDraft({ ...draft, due: e.target.value || null })
                }
              />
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
            <div className="actions">
              <button type="submit">
                Guardar {kindNames[draft.kind].toLowerCase()}
              </button>
              <button type="button" onClick={() => setDraft(null)}>
                Cancelar
              </button>
            </div>
          </fieldset>
          {error && <p role="alert">{error}</p>}
        </form>
      )}
      <div className="plan-filters">
        <label>
          Mostrar
          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="active">Activos</option>
            <option value="done">Completados</option>
            <option value="all">Todos</option>
          </select>
        </label>
        <label>
          Tipo
          <select value={kind} onChange={(e) => setKind(e.target.value)}>
            <option value="all">Todo</option>
            <option value="goal">Metas</option>
            <option value="task">Pendientes</option>
          </select>
        </label>
        <label>
          Filtrar por meta
          <select
            value={goalFilter}
            onChange={(e) => setGoalFilter(e.target.value)}
          >
            <option value="all">Todas</option>
            {data.plans
              .filter((p) => p.kind === "goal")
              .map((g) => (
                <option key={g.id} value={g.id}>
                  {g.title}
                </option>
              ))}
          </select>
        </label>
      </div>
      <p className="status-note">
        Ordenados por prioridad y después por fecha. Completar una meta no
        cambia sus pendientes automáticamente.
      </p>
      {!visible.length && <p>No hay elementos en esta vista.</p>}
      <div className="plan-list">
        {visible.map((item) => {
          const tasks = data.plans.filter((p) => p.goalId === item.id);
          const completed = tasks.filter((p) => p.status === "done").length;
          const parent = data.plans.find((p) => p.id === item.goalId);
          return (
            <article className="plan-card" key={item.id}>
              <span className="tag">
                {kindNames[item.kind]} · {priorities[item.priority]}
              </span>
              <h2>{item.title}</h2>
              <p className="plan-status">
                {statuses[item.status]}
                {item.due ? ` · ${item.due}` : ""}
                {item.due && item.due < localDate() && item.status !== "done"
                  ? " · Fecha vencida"
                  : ""}
              </p>
              {parent && <p className="status-note">Meta: {parent.title}</p>}
              {item.notes && <p className="plan-notes">{item.notes}</p>}
              {item.kind === "goal" && (
                <p className="status-note">
                  {tasks.length
                    ? `${completed} de ${tasks.length} pendientes completados`
                    : "Sin pendientes vinculados."}
                </p>
              )}
              <div className="actions">
                <button
                  disabled={busy}
                  onClick={() => {
                    setError("");
                    setDraft({ ...item });
                    window.scrollTo({ top: 0 });
                  }}
                  aria-label={`Editar ${item.title}`}
                >
                  Editar
                </button>
                <button
                  disabled={busy}
                  onClick={() =>
                    void commit(
                      putPlan(data, {
                        ...item,
                        status: item.status === "done" ? "todo" : "done",
                      }),
                    )
                  }
                  aria-label={`${item.status === "done" ? "Reabrir" : "Completar"} ${item.title}`}
                >
                  {item.status === "done" ? "Reabrir" : "Completar"}
                </button>
                <button
                  disabled={busy}
                  onClick={() => {
                    if (
                      window.confirm(
                        item.kind === "goal"
                          ? "¿Eliminar esta meta? Sus pendientes se conservarán sin meta relacionada."
                          : "¿Eliminar este pendiente?",
                      )
                    ) {
                      void commit(removePlan(data, item.id));
                      if (draft?.id === item.id) setDraft(null);
                      if (goalFilter === item.id) setGoalFilter("all");
                    }
                  }}
                  aria-label={`Eliminar ${item.title}`}
                >
                  Eliminar
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
