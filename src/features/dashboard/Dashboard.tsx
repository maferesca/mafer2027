import { transition } from "../../lib/motion";
import type { Data } from "../../lib/data";
import { dueTasks, localDate, putPlan, weekStart } from "../../lib/data";
import { moduleActive } from "../workspace/schema";
import { areas, areaMetric, dailyHabits, nextActivity } from "./metrics";
export function Ring({
  value,
  target,
  label,
}: {
  value: number;
  target?: number;
  label: string;
}) {
  const percent =
    target && target > 0 ? Math.min(1, Math.max(0, value / target)) : 0;
  return (
    <svg
      className="metric-ring"
      viewBox="0 0 80 80"
      role="img"
      aria-label={
        target ? `${label}: ${value} de ${target}` : `${label}: ${value}`
      }
    >
      <circle className="ring-track" cx="40" cy="40" r="32" />
      {target !== undefined && target > 0 && (
        <circle
          className="ring-value"
          cx="40"
          cy="40"
          r="32"
          strokeDasharray={`${percent * 201.06} 201.06`}
          transform="rotate(-90 40 40)"
        />
      )}
      <text x="40" y="45" textAnchor="middle">
        {value.toLocaleString("es-MX", { maximumFractionDigits: 1 })}
      </text>
    </svg>
  );
}
export function DateStrip({
  date,
  onChange,
}: {
  date: string;
  onChange: (date: string) => void;
}) {
  const start = weekStart(date);
  return (
    <div className="date-strip" aria-label="Elegir día de la semana">
      {Array.from({ length: 7 }, (_, i) => {
        const d = new Date(`${start}T12:00:00`);
        d.setDate(d.getDate() + i);
        const value = localDate(d);
        return (
          <button
            key={value}
            aria-pressed={date === value}
            onClick={() => onChange(value)}
          >
            <span>{["D", "L", "M", "X", "J", "V", "S"][d.getDay()]}</span>
            <strong>{d.getDate()}</strong>
          </button>
        );
      })}
      <label className="date-more">
        <span>Fecha</span>
        <input
          aria-label="Elegir otra fecha"
          type="date"
          value={date}
          onChange={(e) => {
            if (e.target.value) onChange(e.target.value);
          }}
        />
      </label>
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
}: {
  data: Data;
  busy: boolean;
  commit: (data: Data) => Promise<boolean>;
  open: (id: string) => void;
  date: string;
  setDate: (d: string) => void;
}) {
  const daily = dailyHabits(data, date);
  const now = new Date();
  const time =
    date === localDate()
      ? `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`
      : "00:00";
  const next = nextActivity(data, date, time);
  const tasks = dueTasks(data, date);
  return (
    <>
      <p className="eyebrow">
        {new Date(`${date}T12:00:00`).toLocaleDateString("es-MX", {
          month: "long",
          year: "numeric",
        })}
      </p>
      <h1>
        Tu día, <em>a tu ritmo.</em>
      </h1>
      <DateStrip date={date} onChange={setDate} />
      <button className="daily-hero" onClick={() => open("habits")}>
        <div>
          <span className="tag">HÁBITOS DEL DÍA</span>
          <strong>
            {daily.target
              ? `${daily.value} de ${daily.target}`
              : "Tu primer paso"}
          </strong>
          <span>
            {daily.target ? "completados" : "Añade un hábito"}{" "}
            <span aria-hidden="true">›</span>
          </span>
        </div>
        <Ring
          value={daily.value}
          target={daily.target}
          label="Hábitos completados"
        />
      </button>
      <section className="next-card">
        <div className="section-heading">
          <h2>Lo siguiente</h2>
          <button className="quiet-button" onClick={() => open("agenda")}>
            Agenda ›
          </button>
        </div>
        {next ? (
          <div className="next-activity">
            <time>{next.time || "Sin hora"}</time>
            <strong>{next.title}</strong>
          </div>
        ) : (
          <p className="muted">Sin actividades próximas.</p>
        )}
      </section>
      <section>
        <div className="section-heading">
          <h2>Por atender</h2>
          <button className="quiet-button" onClick={() => open("goals")}>
            Ver todo ›
          </button>
        </div>
        {tasks.length ? (
          <ul className="focus-tasks">
            {tasks.slice(0, 3).map((t) => (
              <li key={t.id}>
                <button
                  className="task-check"
                  disabled={busy}
                  aria-label={`Completar ${t.title}`}
                  onClick={() =>
                    void commit(putPlan(data, { ...t, status: "done" }))
                  }
                >
                  ✓
                </button>
                <span>
                  <strong>{t.title}</strong>
                  <small>{t.due === date ? "Hoy" : `Desde ${t.due}`}</small>
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">Nada pendiente para esta fecha.</p>
        )}
      </section>
    </>
  );
}
export function LifeAreas({
  selected,
  setSelected,
  data,
  date,
  setDate,
  open,
}: {
  selected: string;
  setSelected: (id: string) => void;
  data: Data;
  date: string;
  setDate: (d: string) => void;
  open: (id: string) => void;
}) {
  const area = areas.find((a) => a.id === selected)!;
  const metric = areaMetric(data, selected, date);
  return (
    <>
      <p className="eyebrow">VISTA GENERAL</p>
      <h1>
        Mis <em>ámbitos.</em>
      </h1>
      <DateStrip date={date} onChange={setDate} />
      <div className="area-grid">
        {areas.map((a) => {
          const m = areaMetric(data, a.id, date);
          return (
            <button
              key={a.id}
              className={`area-tile ${selected === a.id ? "selected" : ""}`}
              aria-pressed={selected === a.id}
              aria-controls="area-detail"
              onClick={() => {
                transition(() => setSelected(a.id), "area");
                requestAnimationFrame(() =>
                  document.getElementById("area-detail")?.scrollIntoView({
                    behavior: window.matchMedia(
                      "(prefers-reduced-motion: reduce)",
                    ).matches
                      ? "instant"
                      : "smooth",
                    block: "nearest",
                  }),
                );
              }}
            >
              <span className="area-icon" aria-hidden="true">
                {a.symbol}
              </span>
              <strong>{a.name}</strong>
              <Ring value={m.value} target={m.target} label={m.label} />
              <span className="area-caption">
                {m.target !== undefined
                  ? m.target > 0
                    ? `de ${m.target} · `
                    : "Sin objetivo · "
                  : ""}
                {m.label}
              </span>
            </button>
          );
        })}
      </div>
      <section
        id="area-detail"
        className="area-detail"
        aria-label={`Detalle de ${area.name}`}
      >
        <div className="section-heading">
          <h2 className="shared-area-title">{area.name}</h2>
          <span className="area-icon" aria-hidden="true">
            {area.symbol}
          </span>
        </div>
        <p>{metric.detail}</p>
        {selected === "learning" && <WeekBars data={data} date={date} />}
        <div className="actions">
          {area.modules.map(([id, label]) => (
            <button
              className="text-button"
              key={id}
              disabled={!moduleActive(data.entries, id, localDate())}
              onClick={() => open(id)}
            >
              {label} ›
            </button>
          ))}
        </div>
        {area.modules.some(
          ([id]) => !moduleActive(data.entries, id, localDate()),
        ) && (
          <p className="muted">Pausado · cambia su activación en Ajustes.</p>
        )}
      </section>
    </>
  );
}
function WeekBars({ data, date }: { data: Data; date: string }) {
  const start = weekStart(date);
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(`${start}T12:00:00`);
    d.setDate(d.getDate() + i);
    const actual = localDate(d);
    return {
      date: actual,
      value: data.entries
        .filter((e) => e.kind === "language" && e.values.date === actual)
        .reduce((s, e) => s + Number(e.values.minutes), 0),
    };
  });
  const max = Math.max(1, ...days.map((d) => d.value));
  return (
    <div className="week-bars" aria-label="Minutos de idiomas por día">
      {days.map((d, i) => (
        <div key={d.date}>
          <span>{d.value}</span>
          <div className="bar-track">
            <div style={{ height: `${(d.value / max) * 100}%` }} />
          </div>
          <small>{["L", "M", "X", "J", "V", "S", "D"][i]}</small>
        </div>
      ))}
    </div>
  );
}
