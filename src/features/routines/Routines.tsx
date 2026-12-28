import { activityOptions, attachChoices } from "./alternatives";
import { DateStrip } from "../../components/DateStrip";
import { compactRows, hourlyRows } from "./hours";
import { useState } from "react";
import {
  addVersion,
  dayBlocks,
  localDate,
  templateAt,
  chooseBlock,
} from "../../lib/data";
import type { Block, Data } from "../../lib/data";
export const days = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
type Props = {
  data: Data;
  busy: boolean;
  commit: (data: Data, recovery?: boolean) => Promise<boolean>;
};
function BlockEditor({
  items,
  setItems,
  singleDay,
}: {
  items: Block[];
  setItems: (items: Block[]) => void;
  singleDay: boolean;
}) {
  return (
    <>
      <div className="block-list">
        {items.map((block, index) => (
          <fieldset key={block.id}>
            <legend>Bloque {index + 1}</legend>
            <label>
              Actividad
              <input
                maxLength={120}
                required
                value={block.title}
                onChange={(e) =>
                  setItems(
                    items.map((b) =>
                      b.id === block.id ? { ...b, title: e.target.value } : b,
                    ),
                  )
                }
              />
            </label>
            <label>
              Hora
              <input
                type="time"
                required
                value={block.time}
                onChange={(e) =>
                  setItems(
                    items.map((b) =>
                      b.id === block.id ? { ...b, time: e.target.value } : b,
                    ),
                  )
                }
              />
            </label>
            {!singleDay && (
              <div className="day-picker" aria-label="Días de repetición">
                {[1, 2, 3, 4, 5, 6, 0].map((day) => (
                  <label key={day}>
                    <input
                      type="checkbox"
                      checked={block.days.includes(day)}
                      onChange={(e) =>
                        setItems(
                          items.map((b) =>
                            b.id === block.id
                              ? {
                                  ...b,
                                  days: e.target.checked
                                    ? [...b.days, day]
                                    : b.days.filter((d) => d !== day),
                                }
                              : b,
                          ),
                        )
                      }
                    />
                    {days[day]}
                  </label>
                ))}
              </div>
            )}
            <button
              type="button"
              onClick={() => setItems(items.filter((b) => b.id !== block.id))}
            >
              Quitar bloque {index + 1}
            </button>
          </fieldset>
        ))}
      </div>
      <button
        type="button"
        onClick={() =>
          setItems([
            ...items,
            {
              id: crypto.randomUUID(),
              title: "",
              time: "09:00",
              days: [1, 2, 3, 4, 5],
            },
          ])
        }
      >
        Añadir bloque
      </button>
    </>
  );
}
export function Routines({ data, busy, commit }: Props) {
  const [date, setDate] = useState(localDate());
  const [mode, setMode] = useState<"day" | "template">("day");
  const [draft, setDraft] = useState<Block[] | null>(null);
  const [from, setFrom] = useState(localDate());
  const [error, setError] = useState("");
  const [quick, setQuick] = useState<{ time: string; title: string } | null>(
    null,
  );
  const [configure, setConfigure] = useState<string | null>(null);
  const [category, setCategory] = useState("Idiomas");
  const selected = templateAt(data, date);
  const override = data.overrides.some((o) => o.date === date);
  const locked = busy || draft !== null || quick !== null || configure !== null;
  const events: Block[] = data.entries
    .filter(
      (e) => e.kind === "event" && e.values.date === date && e.values.time,
    )
    .map((e) => ({
      id: e.id,
      title: e.values.title,
      time: e.values.time,
      days: [],
    }));
  const rows = compactRows(
    hourlyRows([...dayBlocks(data, date), ...events], 60),
  );
  function show(id: string) {
    requestAnimationFrame(() =>
      document.getElementById(id)?.scrollIntoView({ block: "center" }),
    );
  }
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    try {
      if (!draft) return;
      const next =
        mode === "template"
          ? addVersion(data, from, draft)
          : {
              ...data,
              overrides: [
                ...data.overrides.filter((o) => o.date !== date),
                { date, blocks: draft },
              ],
            };
      if (await commit(next)) setDraft(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo guardar.");
    }
  }
  return (
    <section className="routine-panel">
      <DateStrip date={date} onChange={setDate} disabled={locked} />
      {(override || !selected) && (
        <p className="status-note">
          {override
            ? "Este día tiene cambios propios."
            : "Todavía no hay una semana base para esta fecha."}
        </p>
      )}
      <div className="capture-shortcuts">
        <button
          disabled={locked}
          onClick={() => {
            setQuick({ time: "09:00", title: "" });
            setError("");
            show("quick-hour");
          }}
        >
          + Actividad
        </button>
      </div>
      <ol className="hour-grid">
        {rows.map((row) =>
          row.blocks.length ? (
            row.blocks.map((b) => (
              <li key={b.id}>
                <time>{b.time}</time>
                {events.some((e) => e.id === b.id) ? (
                  <div className="hour-activity event">
                    <strong>{b.title}</strong>
                    <small>Evento</small>
                  </div>
                ) : (
                  <div className="hour-activity">
                    <select
                      aria-label={`Actividad de las ${b.time}`}
                      disabled={locked}
                      value={b.title}
                      onChange={async (e) => {
                        setError("");
                        if (e.target.value === "__options__") {
                          setConfigure(b.id);
                          setCategory("Idiomas");
                          show("block-options");
                          return;
                        }
                        try {
                          await commit(
                            chooseBlock(data, date, b.id, e.target.value),
                          );
                        } catch (error) {
                          setError(
                            error instanceof Error
                              ? error.message
                              : "No se pudo cambiar.",
                          );
                        }
                      }}
                    >
                      {[...new Set([b.title, ...(b.choices ?? [])])].map(
                        (title) => (
                          <option key={title} value={title}>
                            {title}
                          </option>
                        ),
                      )}
                      <option value="__options__">
                        {b.choices?.length
                          ? "Configurar alternativas…"
                          : "Elegir otras opciones…"}
                      </option>
                    </select>
                  </div>
                )}
              </li>
            ))
          ) : (
            <li key={row.time} className="free">
              <time>{row.time}</time>
              <button
                className="hour-free"
                disabled={locked}
                aria-label={`Añadir actividad a las ${row.time}`}
                onClick={() => {
                  setQuick({ time: row.time, title: "" });
                  setError("");
                  show("quick-hour");
                }}
              >
                +{" "}
                {row.end !== row.time
                  ? `Sin planes hasta las ${row.end}`
                  : "Sin planes"}
              </button>
            </li>
          ),
        )}
      </ol>
      {configure && (
        <form
          id="block-options"
          className="guided-form"
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              if (
                await commit(
                  attachChoices(
                    data,
                    date,
                    configure,
                    activityOptions[category],
                  ),
                )
              )
                setConfigure(null);
            } catch (error) {
              setError(
                error instanceof Error
                  ? error.message
                  : "No se pudieron añadir las opciones.",
              );
            }
          }}
        >
          <fieldset disabled={busy}>
            <legend>Opciones para este bloque</legend>
            <label>
              Ámbito
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {Object.keys(activityOptions).map((name) => (
                  <option key={name}>{name}</option>
                ))}
              </select>
            </label>
            <ul className="option-preview">
              {activityOptions[category].map((title) => (
                <li key={title}>{title}</li>
              ))}
            </ul>
            <p className="status-note">
              Se conserva la actividad actual. Las alternativas se añaden solo a
              esta fecha.
            </p>
            <div className="actions">
              <button type="submit">Usar estas opciones</button>
              <button type="button" onClick={() => setConfigure(null)}>
                Cancelar
              </button>
            </div>
          </fieldset>
        </form>
      )}
      {quick && (
        <form
          id="quick-hour"
          className="guided-form"
          onSubmit={async (e) => {
            e.preventDefault();
            setError("");
            const blocks = [
              ...dayBlocks(data, date),
              {
                id: crypto.randomUUID(),
                title: quick.title.trim(),
                time: quick.time,
                days: [new Date(`${date}T12:00:00`).getDay()],
              },
            ];
            if (
              await commit({
                ...data,
                overrides: [
                  ...data.overrides.filter((o) => o.date !== date),
                  { date, blocks },
                ],
              })
            )
              setQuick(null);
          }}
        >
          <fieldset disabled={busy}>
            <legend>Añadir solo a este día</legend>
            <label>
              Actividad
              <input
                autoFocus
                required
                maxLength={120}
                value={quick.title}
                onChange={(e) => setQuick({ ...quick, title: e.target.value })}
              />
            </label>
            <label>
              Hora
              <input
                type="time"
                required
                value={quick.time}
                onChange={(e) => setQuick({ ...quick, time: e.target.value })}
              />
            </label>
            <div className="actions">
              <button type="submit">Guardar actividad</button>
              <button type="button" onClick={() => setQuick(null)}>
                Cancelar
              </button>
            </div>
          </fieldset>
        </form>
      )}
      {draft === null ? (
        <div className="actions">
          <button
            disabled={locked}
            onClick={() => {
              setMode("day");
              setDraft(dayBlocks(data, date));
              setError("");
            }}
          >
            Editar este día
          </button>
          <button
            disabled={locked}
            onClick={() => {
              setMode("template");
              setFrom(localDate());
              setDraft(
                structuredClone(templateAt(data, localDate())?.blocks ?? []),
              );
              setError("");
            }}
          >
            Cambiar semana base
          </button>
          {override && (
            <button
              disabled={busy}
              onClick={() => {
                if (
                  window.confirm(
                    "¿Quitar los cambios de este día y volver a la semana base?",
                  )
                )
                  void commit({
                    ...data,
                    overrides: data.overrides.filter((o) => o.date !== date),
                  });
              }}
            >
              Volver a la semana base
            </button>
          )}
        </div>
      ) : (
        <form onSubmit={submit}>
          <fieldset disabled={busy}>
            <legend>
              {mode === "day" ? `Cambios para ${date}` : "Nueva semana base"}
            </legend>
            {mode === "template" ? (
              <label>
                Empieza el
                <input
                  type="date"
                  min={localDate()}
                  required
                  value={from}
                  onChange={(e) => setFrom(e.target.value)}
                />
              </label>
            ) : (
              <p className="status-note">
                Todos estos bloques se mostrarán solo en la fecha elegida. Una
                lista vacía deja el día libre.
              </p>
            )}
            <BlockEditor
              items={draft}
              setItems={setDraft}
              singleDay={mode === "day"}
            />
            <p className="status-note">
              Cada bloque necesita actividad, hora y al menos un día marcado.
            </p>
            <div className="actions">
              <button type="submit">
                {busy ? "Guardando…" : "Guardar cambios"}
              </button>
              <button type="button" onClick={() => setDraft(null)}>
                Cancelar
              </button>
            </div>
          </fieldset>
        </form>
      )}
      {error && <p role="alert">{error}</p>}
      <details>
        <summary>Versiones guardadas ({data.versions.length})</summary>
        <ul>
          {[...data.versions]
            .sort((a, b) => a.from.localeCompare(b.from))
            .map((v) => (
              <li key={v.id}>
                Desde {v.from}: {v.blocks.length} bloques
              </li>
            ))}
        </ul>
        <p className="status-note">
          Cada fecha de inicio es única. Las nuevas versiones empiezan hoy o
          después; no reescriben semanas anteriores.
        </p>
      </details>
    </section>
  );
}
