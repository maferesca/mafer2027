import { useState } from "react";
import { habitProgress, localDate, weekStart } from "../../lib/data";
import type { Data } from "../../lib/data";
import { financeSummary } from "./schema";
export function Review({ data }: { data: Data }) {
  const [date, setDate] = useState(localDate());
  const start = weekStart(date);
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(`${start}T12:00:00`);
    d.setDate(d.getDate() + i);
    return localDate(d);
  }).filter((d) => d <= localDate());
  const summary = financeSummary(data.entries, start);
  const money = (n: number) =>
    new Intl.NumberFormat("es-MX", {
      style: "currency",
      currency: "MXN",
    }).format(n / 100);
  return (
    <section>
      <p className="eyebrow">UNA PAUSA PARA REVISAR</p>
      <h1>
        Mi <em>semana.</em>
      </h1>
      <label>
        Semana de referencia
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
      <h2>Desde {start}</h2>
      <div className="plan-list">
        {data.habits
          .filter((h) => h.from <= date)
          .map((h) => {
            let value = 0,
              target = 0;
            if (h.kind === "sessions") {
              const p = habitProgress(data, h, date);
              value = p.value;
              target = p.target;
            } else {
              for (const d of days.filter((d) => d >= h.from)) {
                const p = habitProgress(data, h, d);
                if (!p.paused) {
                  target++;
                  if (p.value >= p.target) value++;
                }
              }
            }
            return (
              <article className="summary-card" key={h.id}>
                <h2>{h.name}</h2>
                <p>
                  {target
                    ? `${value} / ${target} ${h.kind === "sessions" ? "sesiones" : "días completados"}`
                    : "Sin días activos"}
                </p>
                {target > 0 && (
                  <progress
                    max={target}
                    value={Math.min(value, target)}
                    aria-label={h.name}
                  />
                )}
              </article>
            );
          })}
      </div>
      <section className="summary-card">
        <h2>Finanzas</h2>
        <p>Gastos: {money(summary.expenses)}</p>
        <p>Ahorro neto transferido: {money(summary.saving)}</p>
      </section>
      <section className="summary-card">
        <h2>Aprendizaje y pendientes</h2>
        <p>
          Idiomas:{" "}
          {data.entries
            .filter(
              (e) =>
                e.kind === "language" && weekStart(e.values.date) === start,
            )
            .reduce((s, e) => s + Number(e.values.minutes), 0)}{" "}
          min registrados
        </p>
        <p>
          {
            data.plans.filter((p) => p.kind === "task" && p.status !== "done")
              .length
          }{" "}
          pendientes abiertos en total
        </p>
        <p className="status-note">
          Las tareas no guardan aún fecha de finalización: este conteo es el
          estado actual, no productividad semanal.
        </p>
      </section>
    </section>
  );
}
