import { useState } from "react";
import { Icon } from "../../components/Icon";
import { localDate } from "../../lib/data";
import { shortDate } from "../../lib/format";
import { isFinished, nextStage, projectSummary } from "./projects";
import type { Entry } from "./schema";
export const projectViews = { board: "Proyectos", steps: "Todos los pasos" };
interface Props {
  entries: Entry[];
  busy: boolean;
  onStep: (step: Entry) => void;
  onAdd: (project: Entry, title: string) => Promise<boolean>;
  onStage: (project: Entry, stage: string) => void;
  onEdit: (entry: Entry) => void;
  onDelete: (project: Entry) => void;
}
function Step({
  step,
  next = false,
  busy,
  onStep,
  onEdit,
}: Pick<Props, "busy" | "onStep" | "onEdit"> & {
  step: Entry;
  next?: boolean;
}) {
  const { title, date, status } = step.values;
  const done = status === "Hecho";
  const late = !done && !!date && date < localDate();
  const note = [
    next && "Sigue",
    status === "En curso" && status,
    date && (late ? `Era para el ${shortDate(date)}` : shortDate(date)),
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <li className={done ? "done" : late ? "late" : ""}>
      <button
        className="check"
        disabled={busy}
        aria-pressed={done}
        aria-label={`Hecho: ${title}`}
        onClick={() => onStep(step)}
      >
        <span>{done && <Icon name="check" />}</span>
      </button>
      <button
        className="check-text"
        disabled={busy}
        aria-label={`Editar ${title}`}
        onClick={() => onEdit(step)}
      >
        <strong>{title}</strong>
        {note && <small>{note}</small>}
      </button>
    </li>
  );
}
function ProjectCard({
  project,
  entries,
  busy,
  onAdd,
  onStage,
  onDelete,
  ...step
}: Props & { project: Entry }) {
  const [title, setTitle] = useState("");
  const { open, done, total } = projectSummary(entries, project);
  const { stage, users, indicator, due, notes } = project.values;
  const next = nextStage(project);
  return (
    <section className="panel-card project-card" data-item={project.id}>
      <h2>{project.values.title}</h2>
      <p className="muted">
        {[stage, due && `Próxima fecha, ${shortDate(due)}`]
          .filter(Boolean)
          .join(" · ")}
      </p>
      {total > 0 && (
        <div className="bars">
          <div className="bar">
            <div style={{ width: `${(done.length / total) * 100}%` }} />
          </div>
          <p className="muted">
            {done.length} de {total} {total === 1 ? "paso" : "pasos"}
          </p>
        </div>
      )}
      {open.length > 0 && (
        <ul className="check-list chores">
          {open.map((e, i) => (
            <Step
              key={e.id}
              step={e}
              next={i === 0 && !isFinished(project)}
              busy={busy}
              {...step}
            />
          ))}
        </ul>
      )}
      {!isFinished(project) && (
        <form
          className="add-line"
          onSubmit={async (e) => {
            e.preventDefault();
            if (title.trim() && (await onAdd(project, title.trim())))
              setTitle("");
          }}
        >
          <input
            aria-label={`Nuevo paso de ${project.values.title}`}
            placeholder={total ? "Agregar un paso" : "¿Cuál es el primer paso?"}
            maxLength={200}
            enterKeyHint="done"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <button disabled={busy || !title.trim()}>Agregar</button>
        </form>
      )}
      {done.length > 0 && (
        <details>
          <summary>Pasos hechos ({done.length})</summary>
          <ul className="check-list chores">
            {done.map((e) => (
              <Step key={e.id} step={e} busy={busy} {...step} />
            ))}
          </ul>
        </details>
      )}
      <details>
        <summary>Más del proyecto</summary>
        {indicator && (
          <p>
            <strong>Impacto: </strong>
            {indicator}
          </p>
        )}
        {Number(users) > 0 && (
          <p>
            <strong>Usuarios validados: </strong>
            {users}
          </p>
        )}
        {notes && <p className="notes">{notes}</p>}
        <div className="actions">
          {next && (
            <button disabled={busy} onClick={() => onStage(project, next)}>
              Pasar a {next}
            </button>
          )}
          <button disabled={busy} onClick={() => step.onEdit(project)}>
            Editar
          </button>
          <button disabled={busy} onClick={() => onDelete(project)}>
            Eliminar
          </button>
        </div>
      </details>
    </section>
  );
}
export function ProjectsBoard(props: Props) {
  const projects = props.entries.filter((e) => e.kind === "project");
  const active = projects.filter((e) => !isFinished(e));
  const finished = projects.filter(isFinished);
  return (
    <>
      {!active.length && (
        <section className="panel-card">
          <h2>{finished.length ? "Todo terminado" : "Tus proyectos"}</h2>
          <p className="muted">
            Agrega un proyecto y divídelo en pasos pequeños para saber siempre
            qué sigue.
          </p>
        </section>
      )}
      {active.map((p) => (
        <ProjectCard key={p.id} project={p} {...props} />
      ))}
      {finished.length > 0 && (
        <details>
          <summary>Finalizados ({finished.length})</summary>
          {finished.map((p) => (
            <ProjectCard key={p.id} project={p} {...props} />
          ))}
        </details>
      )}
    </>
  );
}
/** Un paso con fecha cercana, para Hoy. */
export function StepRow({
  entries,
  step,
  busy,
  onDone,
}: {
  entries: Entry[];
  step: Entry;
  busy: boolean;
  onDone: () => void;
}) {
  const today = localDate();
  const { title, date, project } = step.values;
  return (
    <li className={date < today ? "late" : ""}>
      <button
        className="check"
        disabled={busy}
        aria-pressed={false}
        aria-label={`Hecho: ${title}`}
        onClick={onDone}
      >
        <span />
      </button>
      <span className="check-text">
        <strong>{title}</strong>
        <small>
          {entries.find((e) => e.id === project)?.values.title} ·{" "}
          {date < today
            ? `Era para el ${shortDate(date)}`
            : date === today
              ? "Hoy"
              : "Mañana"}
        </small>
      </span>
    </li>
  );
}
