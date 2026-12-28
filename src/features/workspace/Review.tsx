import { useState } from "react";
import { habitProgress, localDate, weekStart } from "../../lib/data";
import { DateStrip } from "../../components/DateStrip";
import { money } from "../../lib/format";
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
  return (
    <section>
      <h1>
        Mi <em>semana</em>
      </h1>
      <DateStrip date={date} onChange={setDate} max={localDate()} />
      <section className="summary-card">
        <h2>Hábitos</h2>
        <ul className="bars">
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
                <li key={h.id}>
                  <span>{h.name}</span>
                  <strong>
                    {target
                      ? `${value} de ${target} ${h.kind === "sessions" ? "sesiones" : "días"}`
                      : "En pausa"}
                  </strong>
                  <div className="bar">
                    <div
                      style={{
                        width: `${target ? Math.min(1, value / target) * 100 : 0}%`,
                      }}
                    />
                  </div>
                </li>
              );
            })}
        </ul>
      </section>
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
      </section>
    </section>
  );
}
