import { useState } from "react";
import { Icon } from "../../components/Icon";
import type { useScene } from "../../lib/scene";
import {
  habitProgress,
  localDate,
  putHabitRecord,
  putPlan,
} from "../../lib/data";
import type { Data, Habit } from "../../lib/data";
import { Beach } from "./Beach";
import { PaymentRow } from "../workspace/FinancePanels";
import { DeadlineRow } from "../workspace/UniversityPanels";
import { StepRow } from "../workspace/ProjectPanels";
import { soonSteps } from "../workspace/projects";
import {
  closingText,
  requirementsOf,
  soonOpportunities,
} from "../workspace/opportunities";
import { shortDate } from "../../lib/format";
import { soonDeadlines } from "../workspace/university";
import { soonPayments, togglePayment } from "../workspace/finance";
import { moduleActive } from "../workspace/schema";
import { Habits } from "../habits/Habits";
import { DateStrip } from "../../components/DateStrip";
import {
  agendaItems,
  amountStep,
  dailyHabits,
  habitStreak,
  nextActivity,
} from "./metrics";
import { addQuick, parseQuick } from "./quick";
type Commit = (data: Data) => Promise<boolean>;
const sceneNames = {
  auto: "Auto",
  morning: "Mañana",
  day: "Día",
  sunset: "Atardecer",
  night: "Noche",
};
const visibleHabits = 6;
const longDate = (date: string) =>
  new Date(`${date}T12:00:00`).toLocaleDateString("es-MX", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
const capital = (text: string) => text[0].toUpperCase() + text.slice(1);
function greeting(hour: number) {
  if (hour >= 5 && hour < 12) return "Buenos días";
  return hour >= 12 && hour < 19 ? "Buenas tardes" : "Buenas noches";
}
function QuickAdd({
  data,
  date,
  busy,
  commit,
}: {
  data: Data;
  date: string;
  busy: boolean;
  commit: Commit;
}) {
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const quick = parseQuick(text, date);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!quick) return;
    setError("");
    try {
      if (await commit(addQuick(data, quick))) setText("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo agregar.");
    }
  }
  return (
    <form className="quick-add" onSubmit={submit}>
      <div>
        <input
          aria-label="Agregar algo rápido"
          placeholder="Dentista martes 4pm…"
          maxLength={160}
          enterKeyHint="done"
          autoComplete="off"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <button disabled={busy || !quick}>Agregar</button>
      </div>
      <p aria-live="polite">
        {error ||
          (quick
            ? `${quick.time ? "Evento" : "Pendiente"} · ${quick.title} · ${longDate(quick.date)}${quick.time ? `, ${quick.time}` : ""}`
            : "")}
      </p>
    </form>
  );
}
function HabitTile({
  habit,
  index,
  data,
  date,
  busy,
  commit,
}: {
  habit: Habit;
  index: number;
  data: Data;
  date: string;
  busy: boolean;
  commit: Commit;
}) {
  const record = data.habitRecords.find(
    (r) => r.habitId === habit.id && r.date === date,
  );
  const value = record?.value ?? 0;
  const { value: progress, target, paused } = habitProgress(data, habit, date);
  const weekly = habit.kind === "sessions";
  const done = !paused && (weekly ? value > 0 : progress >= target);
  const today = localDate();
  const { days, passes } = habitStreak(
    data,
    habit,
    date < today ? date : today,
  );
  const locked = busy || paused || date > localDate();
  const save = (next: number) =>
    void commit(
      putHabitRecord(data, { habitId: habit.id, date, value: next, paused }),
    );
  const status = paused
    ? "En pausa"
    : weekly
      ? `${progress} de ${target} esta semana`
      : habit.kind === "amount"
        ? `${progress} / ${target} ${habit.unit}`
        : done
          ? "Listo"
          : "Por hacer";
  const className = `habit-tile tint-${index % 4} ${done ? "done" : ""}`;
  const content = (
    <>
      <span className="habit-top">
        <span className="habit-check">{done && <Icon name="check" />}</span>
        {!weekly && days > 0 && (
          <span
            className="habit-streak"
            aria-label={`Racha de ${days} ${days === 1 ? "día" : "días"}${passes ? `, ${passes} de descanso` : ""}`}
          >
            <Icon name="flame" />
            {days}
            {passes > 0 && <Icon name="night" />}
          </span>
        )}
      </span>
      <strong>{habit.name}</strong>
      <small>{status}</small>
    </>
  );
  if (habit.kind !== "amount")
    return (
      <button
        className={className}
        aria-pressed={done}
        disabled={locked}
        onClick={() => save(value ? 0 : 1)}
      >
        {content}
      </button>
    );
  const step = amountStep(target);
  const round = (n: number) => Math.max(0, Math.round(n * 100) / 100);
  return (
    <div className={className}>
      {content}
      <span className="habit-amount">
        <button
          aria-label={`Quitar ${step} ${habit.unit} a ${habit.name}`}
          disabled={locked || value <= 0}
          onClick={() => save(round(value - step))}
        >
          −
        </button>
        <button
          aria-label={`Sumar ${step} ${habit.unit} a ${habit.name}`}
          disabled={locked || value >= 1000000}
          onClick={() => save(Math.min(1000000, round(value + step)))}
        >
          + {step}
        </button>
      </span>
    </div>
  );
}
export function Today({
  data,
  busy,
  commit,
  open,
  date,
  setDate,
  scene,
}: {
  data: Data;
  busy: boolean;
  commit: Commit;
  open: (id: string) => void;
  date: string;
  setDate: (d: string) => void;
  scene: ReturnType<typeof useScene>;
}) {
  const [allHabits, setAllHabits] = useState(false);
  const [editing, setEditing] = useState(false);
  // Lo recién completado sigue a la vista para poder deshacerlo.
  const [recent, setRecent] = useState<string[]>([]);
  const now = new Date();
  const isToday = date === localDate(now);
  const daily = dailyHabits(data, date);
  const habits = data.habits.filter((h) => h.from <= date);
  const rank = { high: 0, normal: 1, low: 2 };
  const pending = data.plans
    .filter((p) => p.kind === "task" && (!p.due || p.due <= date))
    .sort(
      (a, b) =>
        rank[a.priority] - rank[b.priority] ||
        (a.due ?? "9999").localeCompare(b.due ?? "9999"),
    );
  const top = pending.filter((p) => p.status !== "done").slice(0, 3);
  const tasks = pending.filter(
    (p) => top.includes(p) || (p.status === "done" && recent.includes(p.id)),
  );
  const time = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  const agenda = agendaItems(data, date).filter(
    (x) => !isToday || !x.time || x.time >= time,
  );
  const payments =
    isToday && moduleActive(data.entries, "finances", date)
      ? soonPayments(data.entries, date)
      : [];
  const deadlines =
    isToday && moduleActive(data.entries, "university", date)
      ? soonDeadlines(data.entries, date)
      : [];
  const steps =
    isToday && moduleActive(data.entries, "projects", date)
      ? soonSteps(data.entries, date)
      : [];
  const closing =
    isToday && moduleActive(data.entries, "opportunities", date)
      ? soonOpportunities(data.entries, date)
      : [];
  const nextId = isToday ? nextActivity(data, date, time)?.id : undefined;
  return (
    <div className="today">
      <header className="scene">
        <Beach done={daily.value} total={daily.target} />
        <div className="scene-text">
          <h1>
            {isToday ? (
              <>
                {greeting(now.getHours())}, <em>Mafer</em>
              </>
            ) : (
              capital(
                new Date(`${date}T12:00:00`).toLocaleDateString("es-MX", {
                  weekday: "long",
                }),
              )
            )}
          </h1>
          <p>{capital(longDate(date))}</p>
        </div>
      </header>
      <div className="scene-bar">
        <button
          className="garden-count"
          onClick={() =>
            document
              .getElementById("mis-habitos")
              ?.scrollIntoView({ behavior: "smooth" })
          }
        >
          <Icon name="flower" />
          <span>
            {!daily.target
              ? "Planta tu primer hábito"
              : daily.value === daily.target
                ? "¡Todo en flor!"
                : `${daily.value} de ${daily.target} en flor`}
          </span>
        </button>
        <button
          className="scene-toggle"
          aria-label={`Colores: ${sceneNames[scene.choice]}. Cambiar`}
          onClick={scene.next}
        >
          <Icon name={scene.choice} />
          {sceneNames[scene.choice]}
        </button>
      </div>
      <QuickAdd data={data} date={date} busy={busy} commit={commit} />
      <DateStrip date={date} onChange={setDate} />
      {payments.length > 0 && (
        <section>
          <div className="section-heading">
            <h2>Por pagar</h2>
            <button className="quiet-button" onClick={() => open("bills")}>
              Finanzas
            </button>
          </div>
          <ul className="check-list payments panel-card">
            {payments.map((x) => (
              <PaymentRow
                key={`${x.bill.id}-${x.date}`}
                payment={x}
                busy={busy}
                onToggle={(p) =>
                  void commit({
                    ...data,
                    entries: togglePayment(data.entries, p, date),
                  })
                }
              />
            ))}
          </ul>
        </section>
      )}
      {deadlines.length > 0 && (
        <section>
          <div className="section-heading">
            <h2>Para la uni</h2>
            <button className="quiet-button" onClick={() => open("university")}>
              {deadlines.length > 3
                ? `Ver las ${deadlines.length}`
                : "Ver todo"}
            </button>
          </div>
          <ul className="check-list payments panel-card">
            {deadlines.slice(0, 3).map((item) => (
              <DeadlineRow
                key={item.id}
                entries={data.entries}
                item={item}
                busy={busy}
                onDone={() =>
                  void commit({
                    ...data,
                    entries: data.entries.map((x) =>
                      x.id === item.id
                        ? { ...x, values: { ...x.values, status: "Hecho" } }
                        : x,
                    ),
                  })
                }
              />
            ))}
          </ul>
        </section>
      )}
      {steps.length > 0 && (
        <section>
          <div className="section-heading">
            <h2>En tus proyectos</h2>
            <button className="quiet-button" onClick={() => open("projects")}>
              {steps.length > 3 ? `Ver los ${steps.length}` : "Ver todo"}
            </button>
          </div>
          <ul className="check-list payments panel-card">
            {steps.slice(0, 3).map((item) => (
              <StepRow
                key={item.id}
                entries={data.entries}
                step={item}
                busy={busy}
                onDone={() =>
                  void commit({
                    ...data,
                    entries: data.entries.map((x) =>
                      x.id === item.id
                        ? { ...x, values: { ...x.values, status: "Hecho" } }
                        : x,
                    ),
                  })
                }
              />
            ))}
          </ul>
        </section>
      )}
      {closing.length > 0 && (
        <section>
          <div className="section-heading">
            <h2>Cierran pronto</h2>
            <button
              className="quiet-button"
              onClick={() => open("opportunities")}
            >
              Ver todo
            </button>
          </div>
          <ul className="check-list payments panel-card">
            {closing.slice(0, 3).map((e) => {
              const missing = requirementsOf(e).filter((r) => !r.ready).length;
              return (
                <li key={e.id}>
                  <span className="check-text">
                    <strong>{e.values.title}</strong>
                    <small>
                      {closingText(e.values.due, date, shortDate(e.values.due))}
                      {missing > 0 &&
                        ` · ${missing === 1 ? "Falta 1 requisito" : `Faltan ${missing} requisitos`}`}
                    </small>
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      )}
      <section className="top-three">
        <div className="section-heading">
          <h2>
            Top <em>3</em>
          </h2>
          <button className="quiet-button" onClick={() => open("goals")}>
            Ver todo
          </button>
        </div>
        {tasks.length ? (
          <ol>
            {tasks.map((t) => {
              const done = t.status === "done";
              return (
                <li key={t.id} className={done ? "done" : ""}>
                  <button
                    disabled={busy}
                    aria-pressed={done}
                    onClick={() => {
                      setRecent([...recent, t.id]);
                      void commit(
                        putPlan(data, { ...t, status: done ? "todo" : "done" }),
                      );
                    }}
                  >
                    <span className="top-mark">
                      {done ? <Icon name="check" /> : top.indexOf(t) + 1}
                    </span>
                    <span>
                      <strong>{t.title}</strong>
                      {!done && t.due && t.due < date && (
                        <small>Atrasado</small>
                      )}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        ) : (
          <p className="muted">Nada pendiente. Disfruta la playa.</p>
        )}
      </section>
      <section id="mis-habitos">
        <div className="section-heading">
          <h2>Hábitos</h2>
          <button
            className="quiet-button"
            aria-expanded={editing}
            onClick={() => setEditing(!editing)}
          >
            {editing ? "Listo" : habits.length ? "Editar" : "Crear"}
          </button>
        </div>
        {editing ? (
          <Habits data={data} busy={busy} commit={commit} date={date} />
        ) : habits.length ? (
          <div className="habit-tiles">
            {(allHabits ? habits : habits.slice(0, visibleHabits)).map(
              (h, i) => (
                <HabitTile
                  key={h.id}
                  habit={h}
                  index={i}
                  data={data}
                  date={date}
                  busy={busy}
                  commit={commit}
                />
              ),
            )}
          </div>
        ) : (
          <p className="muted">Cada hábito cumplido abre una flor.</p>
        )}
        {!editing && habits.length > visibleHabits && (
          <button
            className="quiet-button"
            aria-expanded={allHabits}
            onClick={() => setAllHabits(!allHabits)}
          >
            {allHabits
              ? "Ver menos"
              : `Ver ${habits.length - visibleHabits} más`}
          </button>
        )}
      </section>
      <section className="day-plan">
        <div className="section-heading">
          <h2>{isToday ? "Lo que sigue" : "Horario"}</h2>
          <button className="quiet-button" onClick={() => open("agenda")}>
            Agenda
          </button>
        </div>
        {agenda.length ? (
          <ol>
            {agenda.slice(0, 5).map((x) => (
              <li
                key={x.id}
                className={`${x.id === nextId ? "next" : ""} ${x.event ? "event" : ""}`}
              >
                <time>{x.time || "Sin hora"}</time>
                <strong>{x.title}</strong>
              </li>
            ))}
          </ol>
        ) : (
          <p className="muted">
            {isToday ? "Ya no queda nada en tu agenda." : "Día libre."}
          </p>
        )}
      </section>
    </div>
  );
}
