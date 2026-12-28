import { useState } from "react";
import { localDate } from "../../lib/data";
import { shortDate } from "../../lib/format";
import { daysBetween } from "./finance";
import type { Entry } from "./schema";
import {
  averageText,
  semesterKey,
  semesterNames,
  semesterSummary,
  universityHistory,
  deadlineText,
  gradeSummary,
  gradeText,
  isOpen,
  sortDeadlines,
} from "./university";
export const universityViews = {
  due: "Entregas",
  subjects: "Materias",
  history: "Historial",
};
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
  const semesters = semesterNames(subjects);
  const [choice, setChoice] = useState("");
  const semester = semesters.includes(choice)
    ? choice
    : // Empieza en el semestre de la última materia agregada.
      semesters.find(
        (s) =>
          semesterKey(s) ===
          semesterKey(subjects.at(-1)?.values.semester ?? ""),
      );
  if (!semester)
    return (
      <section className="panel-card">
        <h2>Tus materias</h2>
        <p className="muted">
          Agrega una materia para llevar sus parciales y saber cuánto necesitas.
        </p>
      </section>
    );
  const {
    subjects: current,
    graded,
    average,
    direct,
  } = semesterSummary(entries, semester);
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
        <p className="big-number">
          {average === null ? "Sin notas" : averageText(average)}
        </p>
        <p className="muted">
          {direct
            ? "Promedio final que anotaste en Historial"
            : `${graded} de ${current.length} materias con calificación final`}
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

export function HistoryPanel({
  entries,
  busy,
  onAdd,
  onEdit,
}: {
  entries: Entry[];
  busy: boolean;
  onAdd: (kind: string, preset: Record<string, string>) => void;
  onEdit: (entry: Entry) => void;
}) {
  const h = universityHistory(entries);
  if (!h.semesters.length)
    return (
      <section className="panel-card">
        <h2>Tu historial</h2>
        <p className="muted">
          Anota el promedio final de un semestre, o agrega sus materias con
          créditos y calificación para que se calcule solo.
        </p>
      </section>
    );
  return (
    <>
      <section className="panel-card">
        <h2>Promedio general</h2>
        <p className="big-number">
          {h.average === null ? "Sin notas" : averageText(h.average)}
        </p>
        <p className="muted">
          {h.closed} {h.closed === 1 ? "semestre" : "semestres"}
          {h.credits > 0 && ` · ${averageText(h.credits)} créditos`}
        </p>
        {h.closed > 1 && !h.weighted && (
          <p className="muted">
            Por ahora todos pesan igual. Ponle créditos a cada semestre para que
            sea exacto.
          </p>
        )}
      </section>
      {h.semesters.map((s) => (
        <section className="panel-card subject-card" key={semesterKey(s.name)}>
          <div className="semester-head">
            <h2>{s.name}</h2>
            <strong>{s.average === null ? "—" : averageText(s.average)}</strong>
          </div>
          <p className="muted">
            {[
              s.direct
                ? "Promedio final anotado"
                : s.complete
                  ? "Calculado con tus materias"
                  : `En curso, ${s.graded} de ${s.subjects.length} con calificación. Aún no cuenta en el general`,
              s.credits && `${averageText(s.credits)} créditos`,
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
          {s.subjects.length > 0 && (
            <ul className="grade-list">
              {s.subjects.map((e) => (
                <li key={e.id}>
                  <button
                    disabled={busy}
                    onClick={() => onEdit(e)}
                    aria-label={`Editar ${e.values.title}`}
                  >
                    <span>
                      {e.values.title}
                      <small>{e.values.credits} créditos</small>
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
            <button
              disabled={busy}
              onClick={() => onAdd("subject", { semester: s.name })}
            >
              + Materia
            </button>
            <button
              disabled={busy}
              onClick={() =>
                s.direct
                  ? onEdit(s.direct)
                  : onAdd("semester", { title: s.name })
              }
            >
              {s.direct ? "Editar promedio" : "Anotar promedio"}
            </button>
          </div>
        </section>
      ))}
    </>
  );
}
