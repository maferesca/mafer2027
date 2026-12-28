import { useState } from "react";
import { localDate, weekStart } from "../../lib/data";
import type { Entry, Field } from "./schema";
import { specs } from "./schema";
import { completeEntry, moduleLabels } from "./capture";
import { rhythm } from "./home";
import { dayOf } from "./menu";
import { semesterKey, semesterNames } from "./university";
export function EntryEditor({
  initial,
  entries,
  busy,
  onSave,
  onCancel,
}: {
  initial: Entry;
  entries: Entry[];
  busy: boolean;
  onSave: (entry: Entry) => Promise<boolean>;
  onCancel: () => void;
}) {
  const [draft, setDraft] = useState<Entry>(() =>
    initial.kind === "chore"
      ? { ...initial, values: { ...initial.values, every: rhythm(initial) } }
      : initial,
  );
  const [error, setError] = useState("");
  const spec = specs[draft.kind];
  const isNew = !entries.some((e) => e.id === initial.id);
  const dated = (every: string) =>
    ["Cada 2 semanas", "Cada mes"].includes(every);
  const autoTitle = [
    "movement",
    "budget",
    "moduleSetting",
    "choreDone",
    "period",
  ].includes(draft.kind);
  function change(key: string, value: string) {
    const values = { ...draft.values, [key]: value };
    if (key === "recipe" && value) {
      const recipe = entries.find((e) => e.id === value);
      if (recipe) values.title = recipe.values.title;
    }
    if (draft.kind === "chore" && key === "every") {
      if (value === "Cada semana" && values.day === "Diario")
        values.day = dayOf(localDate());
      if (dated(value) && !values.from) values.from = localDate();
    }
    setDraft({ ...draft, values });
    setError("");
  }
  function isPrimary(f: Field) {
    if (f.key === "title" && autoTitle) return false;
    return (
      f.required ||
      ["date", "time", "recipe", "day", "meal", "pot"].includes(f.key) ||
      (draft.kind === "saving" && f.key === "due") ||
      (draft.kind === "period" && f.key === "to") ||
      f.key === "exercises" ||
      (draft.kind === "opportunity" &&
        ["due", "url", "requirements"].includes(f.key)) ||
      (draft.kind === "chore" && ["every", "from"].includes(f.key)) ||
      (draft.kind === "subject" && f.key === "grade") ||
      (draft.kind === "subject" && f.key === "goal" && !isNew) ||
      (draft.kind === "semester" && f.key === "credits") ||
      (draft.kind === "exam" && f.key === "subject") ||
      // La calificación importa al editar; al crear todavía no existe.
      (draft.kind === "exam" && f.key === "weight") ||
      (draft.kind === "exam" && f.key === "grade" && !isNew)
    );
  }
  const fields = spec.fields.filter(
    (f) =>
      !f.hidden &&
      !(
        draft.kind === "chore" &&
        ((f.key === "day" && draft.values.every !== "Cada semana") ||
          (f.key === "from" && !dated(draft.values.every)))
      ) &&
      !(draft.kind === "menu" && f.key === "day" && draft.values.date) &&
      !(
        f.key === "pot" &&
        (!/ahorro/i.test(draft.values.type) ||
          !entries.some((e) => e.kind === "saving"))
      ) &&
      !(
        f.key === "status" &&
        [
          "saving",
          "bill",
          "workout",
          "exam",
          "shopping",
          "projectTask",
        ].includes(draft.kind) &&
        isNew
      ) &&
      !(
        f.key === "category" &&
        draft.kind === "movement" &&
        draft.values.type !== "Gasto"
      ),
  );
  const primary = fields.filter(isPrimary),
    secondary = fields.filter((f) => !isPrimary(f));
  function render(f: Field) {
    const value = draft.values[f.key] ?? "";
    const required =
      (draft.kind === "chore" && f.key === "from") ||
      (f.required && !(f.key === "title" && autoTitle));
    const id = `entry-${f.key}`;
    if (draft.kind === "menu" && f.key === "date")
      return (
        <div className="capture-field" key={f.key}>
          <fieldset className="choice-field">
            <legend>¿Cuándo?</legend>
            <div className="option-cards">
              {["Solo una fecha", "Cada semana"].map((o, i) => (
                <label key={o}>
                  <input
                    type="radio"
                    name={id}
                    checked={!value === !!i}
                    onChange={() => {
                      const date = initial.values.date || localDate();
                      setDraft({
                        ...draft,
                        values: {
                          ...draft.values,
                          day: value ? dayOf(value) : draft.values.day,
                          date: i ? "" : date,
                        },
                      });
                      setError("");
                    }}
                  />
                  <span>{o}</span>
                </label>
              ))}
            </div>
          </fieldset>
          {value && (
            <input
              id={id}
              type="date"
              aria-label="Fecha"
              required
              value={value}
              onChange={(e) => e.target.value && change(f.key, e.target.value)}
            />
          )}
        </div>
      );
    if (f.type === "select" && f.options && f.options.length <= 8)
      return (
        <fieldset className="choice-field" key={f.key}>
          <legend>{f.label}</legend>
          <div className="option-cards">
            {f.options
              .filter((o) => !(draft.kind === "chore" && o === "Diario"))
              .map((o) => (
                <label key={o}>
                  <input
                    type="radio"
                    name={id}
                    checked={value === o}
                    required={required}
                    onChange={() => change(f.key, o)}
                    value={o}
                  />
                  <span>{f.key === "module" ? (moduleLabels[o] ?? o) : o}</span>
                </label>
              ))}
          </div>
        </fieldset>
      );
    const numeric = f.type === "number";
    const dateField = f.type === "date";
    const titleLabel =
      f.key === "title" && autoTitle ? "Nombre (opcional)" : f.label;
    return (
      <div className="capture-field" key={f.key}>
        <label htmlFor={id}>{titleLabel}</label>
        {f.type === "textarea" ? (
          <textarea
            id={id}
            required={required}
            maxLength={4000}
            value={value}
            onChange={(e) => change(f.key, e.target.value)}
          />
        ) : f.ref || f.type === "select" ? (
          <select
            id={id}
            required={required}
            value={value}
            onChange={(e) => change(f.key, e.target.value)}
          >
            <option value="">
              {f.key === "pot" ? "Sin frasco" : "Seleccionar"}
            </option>
            {f.ref
              ? entries
                  .filter((e) => e.kind === f.ref)
                  .map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.values.title}
                    </option>
                  ))
              : f.options?.map((o) => (
                  <option key={o} value={o}>
                    {moduleLabels[o] ?? o}
                  </option>
                ))}
          </select>
        ) : (
          <div className={numeric ? "stepper" : "capture-input"}>
            {numeric && (
              <button
                type="button"
                aria-label={`Disminuir ${f.label}`}
                onClick={() =>
                  change(
                    f.key,
                    String(
                      Math.max(
                        f.min ?? 0,
                        (Number(value) || 0) - (f.key === "minutes" ? 5 : 1),
                      ),
                    ),
                  )
                }
              >
                −
              </button>
            )}
            <input
              autoFocus={
                f.key === "amount" || (f.key === "title" && !autoTitle)
              }
              id={id}
              type={f.key === "time" ? "time" : (f.type ?? "text")}
              inputMode={numeric ? "decimal" : undefined}
              min={f.min}
              max={f.max}
              step={numeric ? "any" : undefined}
              required={required}
              maxLength={4000}
              placeholder={
                f.key === "title" && autoTitle
                  ? completeEntry(
                      { ...draft, values: { ...draft.values, title: "" } },
                      entries,
                    ).values.title
                  : undefined
              }
              value={value}
              onChange={(e) => change(f.key, e.target.value)}
            />
            {numeric && (
              <button
                type="button"
                aria-label={`Aumentar ${f.label}`}
                onClick={() =>
                  change(
                    f.key,
                    String(
                      Math.min(
                        f.max ?? 1000000,
                        (Number(value) || 0) + (f.key === "minutes" ? 5 : 1),
                      ),
                    ),
                  )
                }
              >
                +
              </button>
            )}
          </div>
        )}
        {dateField && !["saving", "bill"].includes(draft.kind) && (
          <div className="quick-picks">
            {(f.key === "week"
              ? [
                  ["Semana pasada", -7],
                  ["Esta semana", 0],
                  ["Próxima", 7],
                ]
              : [
                  ...(draft.kind === "exam" ? [] : [["Ayer", -1]]),
                  ["Hoy", 0],
                  ...(["event", "exam", "chore", "projectTask"].includes(
                    draft.kind,
                  )
                    ? [["Mañana", 1]]
                    : []),
                  ...(draft.kind === "exam" ? [["En una semana", 7]] : []),
                ]
            ).map(([label, offset]) => (
              <button
                type="button"
                key={label}
                onClick={() => {
                  const d = new Date();
                  d.setDate(d.getDate() + Number(offset));
                  change(
                    f.key,
                    f.key === "week" ? weekStart(localDate(d)) : localDate(d),
                  );
                }}
              >
                {label}
              </button>
            ))}
          </div>
        )}
        {draft.kind === "subject" &&
          f.key === "semester" &&
          semesterNames(entries).length > 0 && (
            <div className="quick-picks">
              {semesterNames(entries).map((name) => (
                <button
                  type="button"
                  key={name}
                  aria-pressed={semesterKey(value) === semesterKey(name)}
                  onClick={() => change(f.key, name)}
                >
                  {name}
                </button>
              ))}
            </div>
          )}
        {f.key === "minutes" && (
          <div className="quick-picks">
            {[15, 30, 45, 60].map((n) => (
              <button
                type="button"
                aria-pressed={value === String(n)}
                key={n}
                onClick={() => change(f.key, String(n))}
              >
                {n} min
              </button>
            ))}
          </div>
        )}
        {f.key === "amount" && (
          <div className="quick-picks">
            {[50, 100, 200, 500].map((n) => (
              <button
                type="button"
                aria-pressed={value === String(n)}
                key={n}
                onClick={() => change(f.key, String(n))}
              >
                ${n}
              </button>
            ))}
          </div>
        )}
        {draft.kind === "language" && f.key === "title" && (
          <div className="quick-picks">
            {[
              ...new Set([
                ...entries
                  .filter((e) => e.kind === "language")
                  .map((e) => e.values.title),
                "Inglés",
                "Alemán",
              ]),
            ]
              .slice(0, 6)
              .map((name) => (
                <button
                  type="button"
                  key={name}
                  aria-pressed={value === name}
                  onClick={() => change("title", name)}
                >
                  {name}
                </button>
              ))}
          </div>
        )}
        {f.ref && !entries.some((e) => e.kind === f.ref) && (
          <p className="muted">
            Primero añade {specs[f.ref].name.toLowerCase()}.
          </p>
        )}
      </div>
    );
  }
  return (
    <form
      className="guided-form"
      onSubmit={async (e) => {
        e.preventDefault();
        setError("");
        const entry = completeEntry(draft, entries);
        if (
          entry.kind === "budget" &&
          new Date(`${entry.values.week}T12:00:00`).getDay() !== 1
        ) {
          setError("Elige un lunes para iniciar la semana.");
          return;
        }
        if (
          entry.kind === "budget" &&
          Number(entry.values.ideal) < Number(entry.values.minimum)
        ) {
          setError("El ahorro ideal no puede ser menor al mínimo.");
          return;
        }
        if (
          entry.kind === "period" &&
          entry.values.to &&
          entry.values.to < entry.values.from
        ) {
          setError("El final no puede ser antes del inicio.");
          return;
        }
        const { meal, day, date } = entry.values;
        if (
          entry.kind === "menu" &&
          entries.some(
            (x) =>
              x.kind === "menu" &&
              x.id !== entry.id &&
              !x.values.skip &&
              x.values.meal === meal &&
              x.values.date === date &&
              (date || x.values.day === day),
          )
        ) {
          setError("Ya hay algo planeado ahí. Edítalo o elige otra comida.");
          return;
        }
        if (
          entry.kind === "semester" &&
          entries.some(
            (x) =>
              x.kind === "semester" &&
              x.id !== entry.id &&
              semesterKey(x.values.title) === semesterKey(entry.values.title),
          )
        ) {
          setError("Ya anotaste el promedio de ese semestre. Edítalo.");
          return;
        }
        if (await onSave(entry)) onCancel();
      }}
    >
      <fieldset disabled={busy}>
        <legend>{spec.name}</legend>
        {primary.map(render)}
        {secondary.length > 0 && (
          <details className="optional-fields">
            <summary>Más detalles (opcional)</summary>
            {secondary.map(render)}
          </details>
        )}
        <div className="capture-actions">
          <button type="submit">{busy ? "Guardando…" : "Guardar"}</button>
          <button type="button" onClick={onCancel}>
            Cancelar
          </button>
        </div>
      </fieldset>
      {error && <p role="alert">{error}</p>}
    </form>
  );
}
