import { useState } from "react";
import {
  habitProgress,
  localDate,
  putHabitRecord,
  validateData,
  weekStart,
} from "../../lib/data";
import { Icon } from "../../components/Icon";
import { Flower } from "../dashboard/Beach";
import { amountStep, habitStreak } from "../dashboard/metrics";
import { guessArea, habitArea, habitAreas } from "./areas";
import type { HabitArea } from "./areas";
import type { Data, Habit } from "../../lib/data";
type Props = {
  data: Data;
  busy: boolean;
  commit: (data: Data) => Promise<boolean>;
};
function HabitCard({
  habit,
  index,
  data,
  date,
  busy,
  commit,
  inGlass,
}: { habit: Habit; index: number; date: string; inGlass: boolean } & Props) {
  const record = data.habitRecords.find(
    (r) => r.habitId === habit.id && r.date === date,
  );
  const [amount, setAmount] = useState(String(record?.value ?? 0));
  const [error, setError] = useState("");
  const progress = habitProgress(data, habit, date);
  async function update(value: number, paused = record?.paused ?? false) {
    setError("");
    try {
      await commit(
        putHabitRecord(data, { habitId: habit.id, date, value, paused }),
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo guardar.");
    }
  }
  const weekly = habit.kind === "sessions";
  const paused = progress.paused;
  const value = record?.value ?? 0;
  const done = !paused && (weekly ? value > 0 : progress.value >= habit.target);
  const { days } = habitStreak(data, habit, date);
  // Los pases se cuentan hasta hoy aunque se consulte otra fecha.
  const pass = habitStreak(data, habit, localDate());
  const step = amountStep(habit.target);
  const round = (n: number) =>
    Math.min(1000000, Math.max(0, Math.round(n * 100) / 100));
  const status = paused
    ? "En pausa este día"
    : weekly
      ? `${progress.value} de ${progress.target} esta semana`
      : habit.kind === "amount"
        ? `${progress.value} de ${progress.target} ${habit.unit}`
        : done
          ? "Listo"
          : "Por hacer";
  const summary = (
    <>
      <span className="habit-check">{done && <Icon name="check" />}</span>
      <span className="habit-name">
        <strong>{habit.name}</strong>
        <small>
          {status}
          {!weekly && days > 1 ? ` · racha de ${days} días` : ""}
        </small>
      </span>
      <svg className="habit-flower" viewBox="-24 -76 48 80" aria-hidden="true">
        <Flower index={index} open={done} />
      </svg>
    </>
  );
  return (
    <article className={`habit-card tint-${index % 4} ${done ? "done" : ""}`}>
      {habit.kind === "amount" ? (
        <div className="habit-main">{summary}</div>
      ) : (
        <button
          className="habit-main"
          aria-pressed={done}
          disabled={busy || paused}
          onClick={() => void update(value ? 0 : 1)}
        >
          {summary}
        </button>
      )}
      {inGlass && <p className="pass-progress">Se suma con el vaso de agua</p>}
      {habit.kind === "amount" && !inGlass && (
        <div className="habit-amount">
          <button
            aria-label={`Quitar ${step} ${habit.unit}`}
            disabled={busy || paused || value <= 0}
            onClick={() => void update(round(value - step))}
          >
            −
          </button>
          <button
            aria-label={`Sumar ${step} ${habit.unit}`}
            disabled={busy || paused}
            onClick={() => void update(round(value + step))}
          >
            + {step} {habit.unit}
          </button>
        </div>
      )}
      <WeekDots
        habit={habit}
        data={data}
        date={date}
        covered={weekly ? [] : pass.covered}
      />
      {!weekly &&
        (pass.passes > 0 ? (
          <p className="rest-pass">
            <Icon name="night" />
            <span>
              <strong>
                {pass.passes === 1
                  ? "1 pase de descanso"
                  : `${pass.passes} pases de descanso`}
              </strong>
              <small>Si fallas un día, tu racha sigue</small>
            </span>
          </p>
        ) : (
          <p className="pass-progress">
            {pass.left === 1
              ? "Falta 1 día para tu pase de descanso"
              : `Faltan ${pass.left} días seguidos para tu pase de descanso`}
          </p>
        ))}
      <details className="habit-more">
        <summary>Más opciones</summary>
        <label>
          Página
          <AreaSelect
            value={habitArea(habit)}
            disabled={busy}
            onChange={(area) =>
              void commit(
                validateData({
                  ...data,
                  habits: data.habits.map((h) =>
                    h.id === habit.id ? { ...h, area } : h,
                  ),
                }),
              )
            }
          />
        </label>
        {habit.kind === "amount" && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void update(Number(amount));
            }}
          >
            <label>
              Cantidad exacta ({habit.unit})
              <input
                required
                type="number"
                min="0"
                max="1000000"
                step="any"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </label>
            <button disabled={busy} type="submit">
              Guardar cantidad
            </button>
          </form>
        )}
        <label className="pause-toggle">
          <input
            type="checkbox"
            disabled={busy}
            checked={paused}
            onChange={(e) => void update(value, e.target.checked)}
          />
          Pausar este día sin perder la racha
        </label>
        {record && (
          <button
            disabled={busy}
            onClick={() => {
              if (
                window.confirm(
                  "¿Borrar solo este registro? El hábito se conserva.",
                )
              )
                void commit({
                  ...data,
                  habitRecords: data.habitRecords.filter((r) => r !== record),
                });
            }}
          >
            Borrar registro del día
          </button>
        )}
      </details>
      {error && <p role="alert">{error}</p>}
    </article>
  );
}
function AreaSelect({
  value,
  disabled,
  onChange,
}: {
  value: HabitArea;
  disabled: boolean;
  onChange: (area: HabitArea) => void;
}) {
  return (
    <select
      value={value}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value as HabitArea)}
    >
      {Object.entries(habitAreas).map(([id, name]) => (
        <option key={id} value={id}>
          {name}
        </option>
      ))}
    </select>
  );
}
function WeekDots({
  habit,
  data,
  date,
  covered,
}: {
  habit: Habit;
  data: Data;
  date: string;
  covered: string[];
}) {
  const start = weekStart(date);
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(`${start}T12:00:00`);
    d.setDate(d.getDate() + i);
    const day = localDate(d);
    const record = data.habitRecords.find(
      (r) => r.habitId === habit.id && r.date === day,
    );
    const goal = habit.kind === "sessions" ? 1 : habit.target;
    return record?.paused
      ? "paused"
      : record && record.value >= goal
        ? "done"
        : covered.includes(day)
          ? "covered"
          : "";
  });
  return (
    <div
      className="week-dots"
      role="img"
      aria-label={`${days.filter((d) => d === "done").length} días cumplidos esta semana${days.includes("covered") ? ", con pase de descanso" : ""}`}
    >
      {days.map((state, i) => (
        <span key={i} className={state}>
          {state === "covered" ? (
            <Icon name="night" />
          ) : (
            ["L", "M", "X", "J", "V", "S", "D"][i]
          )}
        </span>
      ))}
    </div>
  );
}
/** Hábitos de una página, o todos cuando se editan desde Hoy. */
export function Habits({
  data,
  busy,
  commit,
  date,
  area,
  inGlass,
}: Props & { date: string; area?: HabitArea; inGlass?: string }) {
  const future = date > localDate();
  const [creating, setCreating] = useState(!area && !data.habits.length);
  // Sin elegir página, se sugiere una mientras se escribe el nombre.
  const [chosen, setChosen] = useState<HabitArea | null>(area ?? null);
  const [name, setName] = useState("");
  const [kind, setKind] = useState<Habit["kind"]>("check");
  const [target, setTarget] = useState("1");
  const [unit, setUnit] = useState("min");
  const [from, setFrom] = useState(localDate());
  const [error, setError] = useState("");
  const active = data.habits.filter(
    (h) => h.from <= date && (!area || habitArea(h) === area),
  );
  const daily = active.filter(
    (h) => h.kind !== "sessions" && !habitProgress(data, h, date).paused,
  );
  const complete = daily.filter((h) => {
    const p = habitProgress(data, h, date);
    return p.value >= p.target;
  }).length;
  async function create(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    try {
      const habit: Habit = {
        id: crypto.randomUUID(),
        name: name.trim(),
        kind,
        target: kind === "check" ? 1 : Number(target),
        unit:
          kind === "amount"
            ? unit.trim()
            : kind === "sessions"
              ? "sesiones"
              : "vez",
        from,
        area: chosen ?? guessArea(name),
      };
      const next = validateData({ ...data, habits: [...data.habits, habit] });
      if (await commit(next)) {
        setCreating(false);
        setName("");
        setChosen(area ?? null);
        setTarget("1");
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Revisa los datos del hábito.");
    }
  }
  return (
    <section className="habits-panel">
      <div className="section-heading">
        {area && <h2>Hábitos</h2>}
        <p className="habit-summary">
          {!daily.length
            ? ""
            : complete === daily.length
              ? "¡Todo en flor!"
              : `${complete} de ${daily.length} en flor`}
        </p>
        <button disabled={busy} onClick={() => setCreating(!creating)}>
          {creating ? "Cerrar" : "+ Nuevo"}
        </button>
      </div>
      {creating && (
        <form onSubmit={create}>
          <fieldset disabled={busy}>
            <legend>Nuevo hábito</legend>
            <label>
              Nombre
              <input
                required
                maxLength={80}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </label>
            <label>
              Página
              <AreaSelect
                value={chosen ?? guessArea(name)}
                disabled={busy}
                onChange={setChosen}
              />
            </label>
            <label>
              Tipo de seguimiento
              <select
                value={kind}
                onChange={(e) => {
                  setKind(e.target.value as Habit["kind"]);
                  setTarget("1");
                }}
              >
                <option value="check">Marcar realizado · diario</option>
                <option value="amount">Cantidad diaria</option>
                <option value="sessions">Sesiones por semana</option>
              </select>
            </label>
            {kind !== "check" && (
              <label>
                Objetivo
                <input
                  required
                  type="number"
                  min={kind === "sessions" ? 1 : 0.01}
                  max={kind === "sessions" ? 7 : 1000000}
                  step={kind === "sessions" ? 1 : "any"}
                  value={target}
                  onChange={(e) => setTarget(e.target.value)}
                />
              </label>
            )}
            {kind === "amount" && (
              <label>
                Unidad
                <input
                  required
                  maxLength={24}
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  placeholder="min, ml, páginas…"
                />
              </label>
            )}
            <label>
              Empieza el
              <input
                type="date"
                required
                value={from}
                onChange={(e) => setFrom(e.target.value)}
              />
            </label>
            <p className="status-note">
              El nombre y el objetivo no se pueden cambiar después.
            </p>
            <button type="submit">Guardar hábito</button>
          </fieldset>
          {error && <p role="alert">{error}</p>}
        </form>
      )}
      {!active.length && !creating && (
        <p className="muted">Agrega algo que quieras repetir.</p>
      )}
      <div className="habit-list">
        {active.map((h) => (
          <HabitCard
            key={`${h.id}-${date}-${data.habitRecords.find((r) => r.habitId === h.id && r.date === date)?.value ?? 0}`}
            habit={h}
            index={data.habits.indexOf(h)}
            date={date}
            data={data}
            busy={busy || future}
            commit={commit}
            inGlass={h.id === inGlass}
          />
        ))}
      </div>
    </section>
  );
}
