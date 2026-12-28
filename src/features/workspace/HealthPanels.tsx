import { Icon } from "../../components/Icon";
import { localDate } from "../../lib/data";
import { shortDate } from "../../lib/format";
import {
  cycleSummary,
  endable,
  endPeriod,
  monthGrid,
  shiftDay,
  startPeriod,
} from "./cycle";
import { monthOf } from "./finance";
import { healthValue } from "./health";
import { Face, MoodCard, moods, weekDays } from "./Panels";
import type { Props } from "./Panels";
import type { Entry } from "./schema";
import { workoutsOn } from "./workouts";
export const healthViews = {
  day: "Día",
  workouts: "Ejercicio",
  cycle: "Ciclo",
  moods: "Ánimo",
};
const letters = ["L", "M", "X", "J", "V", "S", "D"];
const longDay = (date: string) =>
  new Date(`${date}T12:00:00`).toLocaleDateString("es-MX", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
function Month({
  date,
  onPick,
  day,
}: {
  date: string;
  onPick: (date: string) => void;
  day: (date: string) => {
    className?: string;
    label: string;
    content?: React.ReactNode;
  };
}) {
  const today = localDate();
  return (
    <div className="month-grid">
      {letters.map((x) => (
        <small key={x} aria-hidden="true">
          {x}
        </small>
      ))}
      {monthGrid(monthOf(date)).map((d, i) => {
        if (!d) return <span key={i} />;
        const { className = "", label, content } = day(d);
        return (
          <button
            key={d}
            className={`${className} ${d === today ? "today-cell" : ""}`}
            aria-pressed={d === date}
            aria-label={`${longDay(d)}${label ? `: ${label}` : ""}`}
            onClick={() => onPick(d)}
          >
            <span>{Number(d.slice(8))}</span>
            {content}
          </button>
        );
      })}
    </div>
  );
}
export function MoodsPanel({
  entries,
  date,
  busy,
  save,
  onDate,
}: Props & { onDate: (date: string) => void }) {
  const values = monthGrid(monthOf(date)).flatMap((d) => {
    const value = d && healthValue(entries, "mood", d);
    return value ? [value] : [];
  });
  return (
    <>
      <section className="panel-card">
        <h2>Tu mes en caritas</h2>
        <Month
          date={date}
          onPick={onDate}
          day={(d) => {
            const mood = healthValue(entries, "mood", d);
            return {
              className: "mood-day",
              label: mood ? (moods[mood - 1] ?? "") : "",
              content:
                mood && moods[mood - 1] ? <Face mood={mood - 1} /> : <i />,
            };
          }}
        />
        {values.length > 0 && (
          <ul className="mood-count">
            {moods.map((name, i) => (
              <li key={name}>
                <Face mood={i} />
                <strong>{values.filter((v) => v === i + 1).length}</strong>
                <small>{name}</small>
              </li>
            ))}
          </ul>
        )}
      </section>
      <MoodCard
        title={
          date === localDate()
            ? "¿Cómo te sientes hoy?"
            : `¿Cómo te sentiste el ${shortDate(date)}?`
        }
        entries={entries}
        date={date}
        busy={busy}
        save={save}
      />
    </>
  );
}
export function CyclePanel({
  entries,
  date,
  busy,
  save,
  onDate,
}: Props & { onDate: (date: string) => void }) {
  const today = localDate();
  const c = cycleSummary(entries, today);
  const during = (d: string) => c.spans.find((s) => d >= s.from && d <= s.to);
  const expected = (d: string) =>
    !!c.next &&
    d > today &&
    d >= c.next.date &&
    d <= shiftDay(c.next.date, c.length - 1);
  const future = date > today;
  const ending = endable(entries, date);
  const when = date === today ? "hoy" : `el ${shortDate(date)}`;
  return (
    <>
      <section className="panel-card">
        <h2>{c.current ? "En tu periodo" : "Tu ciclo"}</h2>
        {c.day === null ? (
          <p className="muted">
            Toca en el calendario el día en que empezó tu último periodo y luego
            «Empezó».
          </p>
        ) : (
          <>
            {c.next && <p className="big-number">Día {c.day}</p>}
            <p>
              {!c.next
                ? "Anota tu periodo más reciente para volver a estimar."
                : c.next.date < today
                  ? `Se esperaba alrededor del ${shortDate(c.next.date)}.`
                  : `El siguiente, alrededor del ${shortDate(c.next.date)} (entre el ${shortDate(c.next.from)} y el ${shortDate(c.next.to)}).`}
            </p>
            {c.next && (
              <p className="muted">
                {c.learned
                  ? `Tu ciclo dura unos ${c.cycle} días.`
                  : "Uso 28 días mientras conozco tu ciclo."}
              </p>
            )}
          </>
        )}
        <Month
          date={date}
          onPick={onDate}
          day={(d) =>
            during(d)
              ? { className: "period-day", label: "periodo" }
              : expected(d)
                ? { className: "expected-day", label: "periodo estimado" }
                : { label: "" }
          }
        />
        <div className="cycle-key">
          <span className="period-day">Periodo</span>
          <span className="expected-day">Estimado</span>
        </div>
        <div className="actions">
          <button
            disabled={busy || future || !!during(date)}
            onClick={() => save(startPeriod(entries, date))}
          >
            Empezó {when}
          </button>
          <button
            disabled={busy || future || !ending || ending.values.to === date}
            onClick={() => save(endPeriod(entries, date))}
          >
            Terminó {when}
          </button>
        </div>
      </section>
      <p className="status-note">
        Es una estimación con tus registros. No sirve como método anticonceptivo
        ni para saber si hay embarazo.
      </p>
    </>
  );
}
export function WorkoutsPanel({
  entries,
  date,
  busy,
  onToggle,
}: Omit<Props, "save"> & { onToggle: (workout: Entry) => void }) {
  const days = weekDays(date);
  const active = days.filter((d) => workoutsOn(entries, d).length).length;
  const done = workoutsOn(entries, date);
  const routines = entries.filter(
    (e) =>
      e.kind === "workout" &&
      (e.values.status === "Activa" ||
        done.some((x) => x.values.workout === e.id)),
  );
  return (
    <section className="panel-card">
      <h2>Tu semana en movimiento</h2>
      <p className="big-number">
        {active} {active === 1 ? "día" : "días"}
      </p>
      <div className="workout-week">
        {days.map((d, i) => {
          const list = workoutsOn(entries, d);
          return (
            <div key={d} className={list.length ? "active" : ""}>
              <small>{letters[i]}</small>
              <span>{list.length > 0 && <Icon name="check" />}</span>
            </div>
          );
        })}
      </div>
      {!routines.length && (
        <p className="muted">
          Crea tu primera rutina, como pierna o yoga, y márcala cuando la hagas.
        </p>
      )}
      <ul className="check-list">
        {routines.map((w) => {
          const marked = done.some((x) => x.values.workout === w.id);
          const steps = w.values.exercises.split("\n").filter((x) => x.trim());
          return (
            <li key={w.id} className={marked ? "done" : ""}>
              <button
                className="check"
                disabled={busy || date > localDate()}
                aria-pressed={marked}
                aria-label={`Hecha: ${w.values.title}`}
                onClick={() => onToggle(w)}
              >
                <span>{marked && <Icon name="check" />}</span>
              </button>
              {steps.length ? (
                <details className="workout">
                  <summary>
                    <strong>{w.values.title}</strong>
                    <small>
                      {steps.length === 1
                        ? "1 ejercicio"
                        : `${steps.length} ejercicios`}
                    </small>
                  </summary>
                  <ol>
                    {steps.map((x, i) => (
                      <li key={i}>{x.trim()}</li>
                    ))}
                  </ol>
                </details>
              ) : (
                <strong className="workout">{w.values.title}</strong>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
