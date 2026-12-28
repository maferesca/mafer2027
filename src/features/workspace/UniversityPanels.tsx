import { useState } from "react";
import { localDate } from "../../lib/data";
import { shortDate } from "../../lib/format";
import { daysBetween } from "./finance";
import { weightedGrade } from "./schema";
import type { Entry } from "./schema";
import {
  deadlineText,
  gradeSummary,
  gradeText,
  isOpen,
  sortDeadlines,
} from "./university";
export const universityViews = { due: "Entregas", subjects: "Materias" };
const nameOf = (entries: Entry[], id: string) =>
  entries.find((e) => e.id === id)?.values.title ?? "";
export function DeadlinesPanel({ entries }: { entries: Entry[] }) {
  const today = localDate();
  const open = sortDeadlines(
    entries.filter((e) => e.kind === "exam"),
    today,
  ).filter((e) => isOpen(e, today));
  const next = open.find((e) => e.values.due >= today);
  const late = open.filter((e) => e.values.due < today).length;
  if (!next)
    return (
      <section className="panel-card">
        <h2>{open.length ? "Te faltan entregas" : "Nada pendiente"}</h2>
        <p className="muted">
          {open.length
            ? `${late} ${late === 1 ? "atrasada" : "atrasadas"}.`
            : "Agrega tus tareas y exámenes. Los más cercanos salen también en Hoy."}
        </p>
      </section>
    );
  const days = daysBetween(today, next.values.due);
  const subject = nameOf(entries, next.values.subject);
  return (
    <section className="panel-card">
      <h2>Lo que sigue</h2>
      <p className="big-number">
        {days === 0 ? "Hoy" : days === 1 ? "Mañana" : `${days} días`}
      </p>
      <p>
        <strong>{next.values.title}</strong>
        {subject && ` · ${subject}`}
      </p>
      <p className="muted">
        {next.values.type}, {shortDate(next.values.due)}
        {next.values.time && `, ${next.values.time}`}
        {late > 0 && ` · ${late} ${late === 1 ? "atrasada" : "atrasadas"}`}
      </p>
    </section>
  );
}
export function DeadlineRow({
  entries,
  item,
  busy,
  onDone,
}: {
  entries: Entry[];
  item: Entry;
  busy: boolean;
  onDone: () => void;
}) {
  const today = localDate();
  const subject = nameOf(entries, item.values.subject);
  return (
    <li className={item.values.due < today ? "late" : ""}>
      <button
        className="check"
        disabled={busy}
        aria-pressed={false}
        aria-label={`Hecho: ${item.values.title}`}
        onClick={onDone}
      >
        <span />
      </button>
      <span className="check-text">
        <strong>{item.values.title}</strong>
        <small>
          {[
            subject || item.values.type,
            deadlineText(item, today, shortDate(item.values.due)),
          ].join(" · ")}
        </small>
      </span>
    </li>
  );
}
export function SubjectsPanel({
  entries,
  busy,
  onAdd,
  onEdit,
  onFinal,
}: {
  entries: Entry[];
  busy: boolean;
  onAdd: (subject: Entry) => void;
  onEdit: (entry: Entry) => void;
  onFinal: (subject: Entry, grade: string) => void;
}) {
  const subjects = entries.filter((e) => e.kind === "subject");
  const semesters = [...new Set(subjects.map((e) => e.values.semester))];
  const [choice, setChoice] = useState("");
  const semester = semesters.includes(choice) ? choice : semesters.at(-1);
  if (!semester)
    return (
      <section className="panel-card">
        <h2>Tus materias</h2>
        <p className="muted">
          Agrega una materia para llevar sus parciales y saber cuánto necesitas.
        </p>
      </section>
    );
  const current = subjects.filter((e) => e.values.semester === semester);
  const graded = current.filter((e) => e.values.grade !== "");
  const average = weightedGrade(entries, semester);
  return (
    <>
      <section className="panel-card">
        {semesters.length > 1 ? (
          <label>
            Semestre
            <select
              value={semester}
              onChange={(e) => setChoice(e.target.value)}
            >
              {semesters.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
        ) : (
          <h2>Promedio {semester}</h2>
        )}
        <p className="big-number">{average?.toFixed(1) ?? "Sin notas"}</p>
        <p className="muted">
          {graded.length} de {current.length} materias con calificación final
        </p>
      </section>
      {current.map((subject) => {
        const g = gradeSummary(entries, subject);
        const final = subject.values.grade;
        const result = g.current === null ? "" : gradeText(g.current);
        return (
          <section className="panel-card subject-card" key={subject.id}>
            <h2>{subject.values.title}</h2>
            {final ? (
              <p>
                Calificación final: <strong>{final}</strong>
              </p>
            ) : (
              g.current !== null && (
                <p>
                  Llevas <strong>{result}</strong> en lo ya calificado (
                  {gradeText(g.used)}% del curso).
                </p>
              )
            )}
            {g.excess ? (
              <p role="alert">
                Tus porcentajes suman {gradeText(g.total)}%. Corrígelos para que
                no pasen de 100%.
              </p>
            ) : final ? null : g.goal === null ? (
              <p className="muted">
                Pon tu meta en Editar materia y te digo cuánto necesitas.
              </p>
            ) : g.closed ? (
              <p className="muted">
                {(g.current ?? 0) >= g.goal - 0.05
                  ? `¡Llegaste a tu meta de ${g.goal}!`
                  : `Tu meta era ${g.goal}.`}
              </p>
            ) : g.needed === 0 ? (
              <p>¡Ya aseguraste tu meta de {g.goal}!</p>
            ) : g.needed! > 100.0001 ? (
              <p>
                Tu meta de {g.goal} ya no alcanza. Lo máximo posible es{" "}
                <strong>{gradeText(g.best)}</strong>.
              </p>
            ) : (
              <p>
                Necesitas <strong>{gradeText(g.needed!, true)}</strong> de
                promedio en el {gradeText(100 - g.used)}% que falta para llegar
                a {g.goal}.
              </p>
            )}
            {g.items.length > 0 && (
              <ul className="grade-list">
                {g.items.map((e) => (
                  <li key={e.id}>
                    <button
                      disabled={busy}
                      onClick={() => onEdit(e)}
                      aria-label={`Editar ${e.values.title}`}
                    >
                      <span>
                        {e.values.title}
                        <small>
                          {Number(e.values.weight) > 0
                            ? `Vale ${e.values.weight}%`
                            : "Falta poner cuánto vale"}
                        </small>
                      </span>
                      <strong>{e.values.grade || "Sin nota"}</strong>
                      <span className="go" aria-hidden="true">
                        ›
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <div className="actions">
              <button disabled={busy} onClick={() => onAdd(subject)}>
                + Evaluación
              </button>
              <button disabled={busy} onClick={() => onEdit(subject)}>
                Editar materia
              </button>
              {g.closed && !g.excess && !final && (
                <button
                  disabled={busy}
                  onClick={() => onFinal(subject, result)}
                >
                  Guardar {result} como final
                </button>
              )}
            </div>
          </section>
        );
      })}
    </>
  );
}
