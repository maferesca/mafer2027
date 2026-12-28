import { Icon } from "../../components/Icon";
import { Grip } from "../../components/Drag";
import { localDate } from "../../lib/data";
import { shortDate } from "../../lib/format";
import { pendingTasks, rhythm, tasksOn } from "./home";
import type { Task } from "./home";
import type { Entry } from "./schema";
export const homeViews = { cleaning: "Semana", chores: "Tareas" };
interface Actions {
  busy: boolean;
  lifted: string;
  onToggle: (task: Task) => void;
  onGrip: (e: React.PointerEvent, task: Task) => void;
  onMove: (e: React.KeyboardEvent, task: Task) => void;
}
function Row({
  task,
  note,
  fixed = false,
  busy,
  lifted,
  onToggle,
  onGrip,
  onMove,
}: Actions & { task: Task; note?: string; fixed?: boolean }) {
  const { title } = task.chore.values;
  return (
    <li
      className={`${task.done ? "done" : ""} ${lifted === task.key ? "lifted" : ""}`}
      data-item={task.key}
    >
      <button
        className="check"
        disabled={busy}
        aria-pressed={!!task.done}
        aria-label={`Hecho: ${title}`}
        onClick={() => onToggle(task)}
      >
        <span>{task.done && <Icon name="check" />}</span>
      </button>
      <span className="check-text">
        <strong>{title}</strong>
        {note && <small>{note}</small>}
      </span>
      {!fixed && (
        <Grip
          title={title}
          disabled={busy}
          onStart={(e) => onGrip(e, task)}
          onKey={(e) => onMove(e, task)}
        />
      )}
    </li>
  );
}
export function CleaningWeek({
  entries,
  week,
  date,
  over,
  dayName,
  ...actions
}: Actions & {
  entries: Entry[];
  week: string[];
  date: string;
  /** Día bajo el dedo al arrastrar. */
  over: string;
  dayName: (date: string) => string;
}) {
  const today = localDate();
  const pending = pendingTasks(entries, today);
  const daily = tasksOn(entries, date).filter(
    (t) => rhythm(t.chore) === "Cada día",
  );
  const days = week.map((day) => ({
    day,
    tasks: tasksOn(entries, day).filter((t) => rhythm(t.chore) !== "Cada día"),
  }));
  function note(t: Task) {
    const late = t.done?.values.on;
    return [
      rhythm(t.chore) !== "Cada semana" && rhythm(t.chore),
      late && late !== t.on && `Hecho el ${shortDate(late)}`,
    ]
      .filter(Boolean)
      .join(" · ");
  }
  if (!entries.some((e) => e.kind === "chore"))
    return (
      <section className="panel-card">
        <h2>Tu casa, repartida en la semana</h2>
        <p className="muted">
          Agrega tareas como lavar ropa o cambiar sábanas y elige cada cuándo
          tocan.
        </p>
      </section>
    );
  return (
    <>
      {pending.length > 0 && (
        <section className="panel-card">
          <h2>Quedó pendiente</h2>
          <ul className="check-list chores">
            {pending.map((t) => (
              <Row
                key={t.key}
                task={t}
                note={`Era el ${shortDate(t.on)}`}
                {...actions}
              />
            ))}
          </ul>
        </section>
      )}
      {daily.length > 0 && (
        <section className="panel-card">
          <h2>
            {date === today ? "Todos los días" : `Diario, ${shortDate(date)}`}
          </h2>
          <ul className="check-list chores">
            {daily.map((t) => (
              <Row key={t.key} task={t} fixed {...actions} />
            ))}
          </ul>
        </section>
      )}
      <p className="drag-hint">
        Arrastra <Icon name="grip" /> para pasar una tarea a otro día.
      </p>
      {days.map(({ day, tasks }) => (
        <section
          key={day}
          data-day={day}
          className={`event-day ${over === day ? "over" : ""} ${day === date ? "selected" : ""}`}
        >
          <h3>{dayName(day)}</h3>
          {tasks.length ? (
            <ul className="records check-list chores">
              {tasks.map((t) => (
                <Row key={t.key} task={t} note={note(t)} {...actions} />
              ))}
            </ul>
          ) : (
            <p>Libre</p>
          )}
        </section>
      ))}
    </>
  );
}
