import { useState } from "react";
import { Icon } from "../../components/Icon";
import { money } from "../../lib/format";
import { localDate, weekStart } from "../../lib/data";
import { financeSummary, menuFor, weightedGrade } from "./schema";
import type { Entry } from "./schema";
import { healthValue, putHealth } from "./health";
import type { Tracker } from "./health";
type Props = {
  entries: Entry[];
  date: string;
  busy: boolean;
  save: (entries: Entry[]) => void;
};
const weekDays = (date: string) =>
  Array.from({ length: 7 }, (_, i) => {
    const d = new Date(`${weekStart(date)}T12:00:00`);
    d.setDate(d.getDate() + i);
    return localDate(d);
  });
/** Barras horizontales de una sola serie, cada una con su valor escrito. */
function Bars({
  items,
  max,
  format,
}: {
  items: { name: string; value: number }[];
  max?: number;
  format: (value: number) => string;
}) {
  const top = max ?? Math.max(1, ...items.map((x) => x.value));
  return (
    <ul className="bars">
      {items.map((x) => (
        <li key={x.name}>
          <span>{x.name}</span>
          <strong>{format(x.value)}</strong>
          <div className="bar">
            <div style={{ width: `${Math.min(1, x.value / top) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
export function FinancePanel({
  entries,
  date,
  busy,
  onCopyBudget,
}: Omit<Props, "save"> & { onCopyBudget: () => void }) {
  const week = weekStart(date);
  const days = weekDays(date);
  const summary = financeSummary(entries, week);
  const level =
    summary.ideal > 0
      ? Math.min(1, Math.max(0, summary.saving / summary.ideal))
      : 0;
  const categories = new Map<string, number>();
  for (const e of entries)
    if (
      e.kind === "movement" &&
      e.values.type === "Gasto" &&
      days.includes(e.values.date)
    )
      categories.set(
        e.values.category,
        (categories.get(e.values.category) ?? 0) +
          Math.round(Number(e.values.amount) * 100),
      );
  const spent = [...categories]
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);
  // El interior del frasco va de y=150 (vacío) a y=52 (lleno).
  const surface = 150 - level * 98;
  return (
    <>
      <section className="panel-card savings">
        <svg className="jar" viewBox="0 0 130 164" aria-hidden="true">
          <defs>
            <clipPath id="jar-inside">
              <path d="M34 38h62c14 8 20 16 20 30v70a18 18 0 0 1-18 18H32a18 18 0 0 1-18-18V68c0-14 6-22 20-30z" />
            </clipPath>
          </defs>
          <g clipPath="url(#jar-inside)">
            <rect width="130" height="164" className="jar-glass" />
            <g
              className="jar-fill"
              style={{ transform: `translateY(${surface}px)` }}
            >
              {level > 0 && (
                <>
                  <path d="M0 4c22-8 44 6 66 0s44-6 64 0v130H0z" />
                  <g className="coins">
                    <circle cx="36" cy="20" r="8" />
                    <circle cx="64" cy="28" r="8" />
                    <circle cx="92" cy="18" r="8" />
                    <circle cx="50" cy="48" r="8" />
                    <circle cx="82" cy="52" r="8" />
                    <circle cx="34" cy="74" r="8" />
                    <circle cx="66" cy="78" r="8" />
                    <circle cx="96" cy="80" r="8" />
                  </g>
                </>
              )}
            </g>
          </g>
          <path
            className="jar-edge"
            d="M34 38h62c14 8 20 16 20 30v70a18 18 0 0 1-18 18H32a18 18 0 0 1-18-18V68c0-14 6-22 20-30z"
          />
          <rect
            x="28"
            y="16"
            width="74"
            height="22"
            rx="7"
            className="jar-lid"
          />
        </svg>
        <div>
          <h2>Ahorro de la semana</h2>
          <p className="big-number">{money(summary.saving)}</p>
          <p className="muted">
            {summary.ideal > 0
              ? `Meta ${money(summary.ideal)}, mínimo ${money(summary.minimum)}`
              : "Agrega un presupuesto para llenar el frasco."}
          </p>
        </div>
      </section>
      {!summary.hasBudget && (
        <button disabled={busy} onClick={onCopyBudget}>
          Usar el presupuesto anterior
        </button>
      )}
      <section className="panel-card">
        <h2>Te queda</h2>
        <dl className="pair">
          <div>
            <dt>Personal</dt>
            <dd>{money(summary.personal)}</dd>
          </div>
          <div>
            <dt>Despensa</dt>
            <dd>{money(summary.grocery)}</dd>
          </div>
        </dl>
      </section>
      <section className="panel-card">
        <h2>En qué gastaste</h2>
        {spent.length ? (
          <>
            <p className="muted">{money(summary.expenses)} esta semana</p>
            <Bars items={spent} format={money} />
          </>
        ) : (
          <p className="muted">Sin gastos esta semana.</p>
        )}
      </section>
    </>
  );
}
export function UniversityPanel({ entries }: { entries: Entry[] }) {
  const subjects = entries.filter((e) => e.kind === "subject");
  const semesters = [...new Set(subjects.map((e) => e.values.semester))];
  const [choice, setChoice] = useState("");
  const semester = semesters.includes(choice) ? choice : semesters.at(-1);
  if (!semester) return null;
  const current = subjects.filter((e) => e.values.semester === semester);
  const graded = current.filter((e) => e.values.grade !== "");
  const grade = weightedGrade(entries, semester);
  return (
    <section className="panel-card">
      {semesters.length > 1 ? (
        <label>
          Semestre
          <select value={semester} onChange={(e) => setChoice(e.target.value)}>
            {semesters.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
      ) : (
        <h2>Promedio {semester}</h2>
      )}
      <p className="big-number">{grade?.toFixed(1) ?? "Sin notas"}</p>
      <p className="muted">
        {graded.length} de {current.length} materias con calificación
      </p>
      <Bars
        items={graded.map((e) => ({
          name: e.values.title,
          value: Number(e.values.grade),
        }))}
        max={100}
        format={String}
      />
    </section>
  );
}
export function LanguagesPanel({
  entries,
  date,
}: Pick<Props, "entries" | "date">) {
  const days = weekDays(date);
  const sessions = entries.filter(
    (e) => e.kind === "language" && days.includes(e.values.date),
  );
  const minutes = (list: Entry[]) =>
    list.reduce((s, e) => s + Number(e.values.minutes), 0);
  const byDay = days.map((d) =>
    minutes(sessions.filter((e) => e.values.date === d)),
  );
  const max = Math.max(1, ...byDay);
  const names = [...new Set(sessions.map((e) => e.values.title))];
  return (
    <section className="panel-card">
      <h2>Tu semana</h2>
      <p className="big-number">{minutes(sessions)} min</p>
      <div className="week-bars">
        {byDay.map((value, i) => (
          <div key={days[i]}>
            <span>{value || ""}</span>
            <div className="week-bar">
              <div style={{ height: `${(value / max) * 100}%` }} />
            </div>
            <small>{["L", "M", "X", "J", "V", "S", "D"][i]}</small>
          </div>
        ))}
      </div>
      {names.length > 1 && (
        <Bars
          items={names.map((name) => ({
            name,
            value: minutes(sessions.filter((e) => e.values.title === name)),
          }))}
          format={(n) => `${n} min`}
        />
      )}
    </section>
  );
}
const moods = ["Mal", "Baja", "Normal", "Bien", "Genial"];
const mouths = [
  "M14 28c4-5 8-5 12 0",
  "M14 27c4-3 8-3 12 0",
  "M14 26h12",
  "M14 24c4 4 8 4 12 0",
  "M12 23c4 8 12 8 16 0z",
];
/** Agua del día: el hábito si existe, o un registro de salud si no. */
export interface Water {
  value: number;
  target: number;
  unit: string;
  step: number;
  put: (value: number) => void;
}
export function HealthPanel({
  entries,
  date,
  busy,
  save,
  water: linked,
}: Props & { water: Water | null }) {
  const {
    value: water,
    target,
    unit,
    step,
    put: putWater,
  }: Water = linked ?? {
    value: healthValue(entries, "water", date) ?? 0,
    target: 8,
    unit: "vasos",
    step: 1,
    put: (value) => put("water", value),
  };
  const sleep = healthValue(entries, "sleep", date);
  const mood = healthValue(entries, "mood", date);
  const locked = busy || date > localDate();
  const put = (tracker: Tracker, value: number) =>
    save(putHealth(entries, tracker, date, value));
  const round = (n: number) => Math.round(n * 100) / 100;
  const level = Math.min(1, water / target);
  // La luna recorre un arco de 0 a 12 horas.
  const angle = Math.PI * (1 - Math.min(12, sleep ?? 0) / 12);
  const moon = { x: 70 + Math.cos(angle) * 54, y: 72 - Math.sin(angle) * 54 };
  return (
    <div className="health-grid">
      <section className="panel-card">
        <h2>Agua</h2>
        <svg className="health-art" viewBox="0 0 140 92" aria-hidden="true">
          <defs>
            <clipPath id="glass-inside">
              <path d="M42 6h56l-8 80H50z" />
            </clipPath>
          </defs>
          <g clipPath="url(#glass-inside)">
            <rect width="140" height="92" className="jar-glass" />
            <path
              className="water"
              style={{ transform: `translateY(${86 - level * 72}px)` }}
              d="M0 3c18-6 36 5 56 0s36-5 84 0v92H0z"
            />
          </g>
          <path d="M42 6h56l-8 80H50z" className="jar-edge" />
        </svg>
        <p className="tracker-value">
          {water} de {target} {unit}
        </p>
        <div className="habit-amount">
          <button
            aria-label={`Quitar ${step} ${unit}`}
            disabled={locked || water <= 0}
            onClick={() => putWater(Math.max(0, round(water - step)))}
          >
            −
          </button>
          <button
            aria-label={`Sumar ${step} ${unit}`}
            disabled={locked}
            onClick={() => putWater(round(water + step))}
          >
            + {step}
          </button>
        </div>
      </section>
      <section className="panel-card">
        <h2>Sueño</h2>
        <svg className="health-art" viewBox="0 0 140 92" aria-hidden="true">
          <path d="M16 72a54 54 0 0 1 108 0" className="sleep-track" />
          <path
            d={`M16 72A54 54 0 0 1 ${moon.x} ${moon.y}`}
            className="sleep-done"
          />
          <circle cx={moon.x} cy={moon.y} r="11" className="sleep-moon" />
          <circle cx={moon.x - 3} cy={moon.y - 3} r="2.5" className="crater" />
          <circle cx={moon.x + 4} cy={moon.y + 3} r="2" className="crater" />
        </svg>
        <p className="tracker-value">
          {sleep === null ? "Sin registrar" : `${sleep} horas`}
        </p>
        <div className="habit-amount">
          <button
            aria-label="Media hora menos de sueño"
            disabled={locked || !sleep}
            onClick={() => put("sleep", Math.max(0, (sleep ?? 0) - 0.5))}
          >
            −
          </button>
          <button
            aria-label={
              sleep === null ? "Registrar 8 horas" : "Media hora más de sueño"
            }
            disabled={locked || (sleep ?? 0) >= 24}
            onClick={() => put("sleep", sleep === null ? 8 : sleep + 0.5)}
          >
            {sleep === null ? "8 h" : "+ ½"}
          </button>
        </div>
      </section>
      <section className="panel-card mood-card">
        <h2>¿Cómo te sientes?</h2>
        <div className="moods">
          {moods.map((name, i) => (
            <button
              key={name}
              aria-pressed={mood === i + 1}
              disabled={locked}
              onClick={() => put("mood", i + 1)}
            >
              <svg viewBox="0 0 40 40" aria-hidden="true">
                <circle cx="20" cy="20" r="18" className={`face face-${i}`} />
                <circle cx="14" cy="16" r="2" />
                <circle cx="26" cy="16" r="2" />
                <path
                  d={mouths[i]}
                  fill={i === 4 ? "currentColor" : "none"}
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              {name}
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
export function ProjectsPanel({ entries }: { entries: Entry[] }) {
  const projects = entries.filter((e) => e.kind === "project");
  if (!projects.length) return null;
  return (
    <section className="panel-card">
      <h2>Avances</h2>
      <ul className="bars">
        {projects.map((p) => {
          const tasks = entries.filter(
            (t) => t.kind === "projectTask" && t.values.project === p.id,
          );
          const done = tasks.filter((t) => t.values.status === "Hecho").length;
          return (
            <li key={p.id}>
              <span>
                {p.values.title}
                <small>
                  {p.values.stage}
                  {Number(p.values.users) > 0
                    ? ` · ${p.values.users} usuarios validados`
                    : ""}
                </small>
              </span>
              <strong>
                {done} de {tasks.length}
              </strong>
              <div className="bar">
                <div
                  style={{
                    width: `${tasks.length ? (done / tasks.length) * 100 : 0}%`,
                  }}
                />
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
export function FoodPanel({
  entries,
  date,
  busy,
  onShopping,
}: Omit<Props, "save"> & { onShopping: () => void }) {
  const menu = menuFor(entries, date);
  return (
    <section className="panel-card">
      <h2>Menú del día</h2>
      <dl className="menu">
        {["Desayuno", "Comida", "Cena"].map((meal) => (
          <div key={meal}>
            <dt>{meal}</dt>
            <dd>
              {menu.find((e) => e.values.meal === meal)?.values.title ??
                "Sin planear"}
            </dd>
          </div>
        ))}
      </dl>
      <button disabled={busy} onClick={onShopping}>
        Hacer lista de compras de 7 días
      </button>
    </section>
  );
}
const dayNames = [
  "Domingo",
  "Lunes",
  "Martes",
  "Miércoles",
  "Jueves",
  "Viernes",
  "Sábado",
];
export function HomePanel({ entries, date, busy, save }: Props) {
  const day = dayNames[new Date(`${date}T12:00:00`).getDay()];
  const chores = entries.filter(
    (e) => e.kind === "chore" && ["Diario", day].includes(e.values.day),
  );
  return (
    <section className="panel-card">
      <h2>{date === localDate() ? "Hoy en casa" : `${day} en casa`}</h2>
      {!chores.length && <p className="muted">Nada programado.</p>}
      <ul className="check-list">
        {chores.map((e) => {
          const done = entries.find(
            (d) =>
              d.kind === "choreDone" &&
              d.values.chore === e.id &&
              d.values.date === date,
          );
          return (
            <li key={e.id} className={done ? "done" : ""}>
              <button
                className="check-text check-row"
                disabled={busy}
                aria-pressed={!!done}
                onClick={() =>
                  save(
                    done
                      ? entries.filter((x) => x.id !== done.id)
                      : [
                          ...entries,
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
                  )
                }
              >
                <span className="check-mark">
                  {done && <Icon name="check" />}
                </span>
                <strong>{e.values.title}</strong>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
