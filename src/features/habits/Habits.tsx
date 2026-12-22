import { useState } from "react";
import {
  habitProgress,
  localDate,
  putHabitRecord,
  validateData,
  weekStart,
} from "../../lib/data";
import type { Data, Habit } from "../../lib/data";
type Props = {
  data: Data;
  busy: boolean;
  commit: (data: Data) => Promise<boolean>;
};
function HabitCard({
  habit,
  data,
  date,
  busy,
  commit,
}: { habit: Habit; date: string } & Props) {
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
  return (
    <article className="habit-card">
      <h2>{habit.name}</h2>
      <p className="habit-meta">
        {habit.kind === "sessions"
          ? `Semana del ${weekStart(date)} · días distintos`
          : "Objetivo diario"}{" "}
        · {habit.target} {habit.unit}
      </p>
      <p className="habit-progress">
        {progress.value} / {progress.target} {habit.unit}
        {progress.paused
          ? " · En pausa ese día"
          : progress.value >= progress.target
            ? " · Completado"
            : ""}
      </p>
      <progress
        max={progress.target}
        value={Math.min(progress.value, progress.target)}
        aria-label={`Avance de ${habit.name}`}
      />
      <fieldset disabled={busy}>
        <legend>Registro del {date}</legend>
        {habit.kind === "amount" ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void update(Number(amount));
            }}
          >
            <label>
              Cantidad ({habit.unit})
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
            <button type="submit">Guardar cantidad</button>
          </form>
        ) : (
          <button
            aria-pressed={(record?.value ?? 0) > 0}
            onClick={() => void update(record?.value ? 0 : 1)}
          >
            {record?.value ? "Desmarcar" : "Marcar realizado"}
          </button>
        )}
        <label className="pause-toggle">
          <input
            type="checkbox"
            checked={record?.paused ?? false}
            onChange={(e) => void update(record?.value ?? 0, e.target.checked)}
          />
          Pausar este día
        </label>
        <p className="status-note">
          La pausa conserva el valor. Al quitarla vuelve a contar.
        </p>
        {record && (
          <button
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
            Borrar registro
          </button>
        )}
      </fieldset>
      {error && <p role="alert">{error}</p>}
    </article>
  );
}
export function Habits({ data, busy, commit }: Props) {
  const [date, setDate] = useState(localDate());
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [kind, setKind] = useState<Habit["kind"]>("check");
  const [target, setTarget] = useState("1");
  const [unit, setUnit] = useState("min");
  const [from, setFrom] = useState(localDate());
  const [error, setError] = useState("");
  const active = data.habits.filter((h) => h.from <= date);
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
      };
      const next = validateData({ ...data, habits: [...data.habits, habit] });
      if (await commit(next)) {
        setCreating(false);
        setName("");
        setTarget("1");
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Revisa los datos del hábito.");
    }
  }
  return (
    <section className="habits-panel">
      <p className="eyebrow">PEQUEÑOS AVANCES</p>
      <h1>
        Mis <em>hábitos.</em>
      </h1>
      <p className="intro">
        Elige qué quieres registrar. Puedes volver a días anteriores sin cambiar
        tus objetivos.
      </p>
      <label>
        Fecha de registro
        <input
          type="date"
          required
          max={localDate()}
          value={date}
          onChange={(e) => {
            if (e.target.value && e.target.value <= localDate())
              setDate(e.target.value);
          }}
        />
      </label>
      <p className="habit-summary">
        {daily.length
          ? `${complete} de ${daily.length} objetivos diarios completados`
          : "Sin objetivos diarios activos para esta fecha."}
      </p>
      <p className="status-note">
        Los diarios pausados no cuentan en el total. Las sesiones semanales se
        cuentan aparte, de lunes a domingo; los descansos no son fallos y no
        cambian la meta semanal.
      </p>
      <button disabled={busy} onClick={() => setCreating(!creating)}>
        {creating ? "Cerrar formulario" : "Crear hábito"}
      </button>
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
              Nombre y objetivo quedan fijos en esta entrega para conservar el
              historial. La edición de hábitos llegará después.
            </p>
            <button type="submit">Guardar hábito</button>
          </fieldset>
          {error && <p role="alert">{error}</p>}
        </form>
      )}
      {!active.length && (
        <p className="status-note">Todavía no hay hábitos para este día.</p>
      )}
      <div className="habit-list">
        {active.map((h) => (
          <HabitCard
            key={`${h.id}-${date}-${data.habitRecords.find((r) => r.habitId === h.id && r.date === date)?.value ?? 0}`}
            habit={h}
            date={date}
            data={data}
            busy={busy}
            commit={commit}
          />
        ))}
      </div>
    </section>
  );
}
