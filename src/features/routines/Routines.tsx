import { activityOptions, attachChoices } from "./alternatives";
import { hourlyRows } from "./hours";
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
export function DayList({ data, date }: { data: Data; date: string }) {
  const items = dayBlocks(data, date);
  return items.length ? (
    <ol className="timeline">
      {items.map((b) => (
        <li key={b.id}>
          <time>{b.time}</time>
          <span>{b.title}</span>
        </li>
      ))}
    </ol>
  ) : (
    <p className="status-note">Sin bloques para este día.</p>
  );
}
export function Routines({ data, busy, commit }: Props) {
  const [date, setDate] = useState(localDate());
  const [mode, setMode] = useState<"day" | "template">("day");
  const [draft, setDraft] = useState<Block[] | null>(null);
  const [from, setFrom] = useState(localDate());
  const [error, setError] = useState("");
  const [step, setStep] = useState<30 | 60>(60);
  const [quick, setQuick] = useState<{ time: string; title: string } | null>(
    null,
  );
  const [configure, setConfigure] = useState<string | null>(null);
  const [category, setCategory] = useState("Idiomas");
  const selected = templateAt(data, date);
  const override = data.overrides.some((o) => o.date === date);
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
      <p className="eyebrow">TU SEMANA, A TU RITMO</p>
      <h1>
        Mi <em>agenda.</em>
      </h1>
      <fieldset
        disabled={
          busy || draft !== null || quick !== null || configure !== null
        }
      >
        <legend>Consultar agenda</legend>
        <label>
          Fecha
          <input
            type="date"
            required
            value={date}
            onChange={(e) => {
              if (e.target.value) setDate(e.target.value);
            }}
          />
        </label>
      </fieldset>
      <p className="status-note">
        {override
          ? "Este día tiene cambios propios."
          : selected
            ? `Semana base desde ${selected.from}.`
            : "Todavía no hay una semana base para esta fecha."}
      </p>
      <div className="segmented" aria-label="Detalle del horario">
        <button aria-pressed={step === 60} onClick={() => setStep(60)}>
          Por hora
        </button>
        <button aria-pressed={step === 30} onClick={() => setStep(30)}>
          Cada 30 min
        </button>
      </div>
      <ol className="hour-grid">
        {hourlyRows(dayBlocks(data, date), step).map((row) => (
          <li key={row.time}>
            <time>{row.time}</time>
            <div>
              {row.blocks.map((b) => (
                <div className="hour-activity" key={b.id}>
                  {b.time !== row.time && <small>{b.time}</small>}
                  <label className="block-choice">
                    <span>Cambiar actividad</span>
                    <select
                      aria-label={`Actividad de las ${b.time}`}
                      disabled={
                        busy ||
                        draft !== null ||
                        quick !== null ||
                        configure !== null
                      }
                      value={b.title}
                      onChange={async (e) => {
                        if (e.target.value === "__options__") {
                          setConfigure(b.id);
                          setCategory("Idiomas");
                          requestAnimationFrame(() =>
                            document
                              .getElementById("block-options")
                              ?.scrollIntoView({ block: "center" }),
                          );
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
                          : "Elegir opciones de este bloque…"}
                      </option>
                    </select>
                  </label>
                </div>
              ))}
              <button
                className={row.blocks.length ? "hour-add" : "hour-free"}
                disabled={
                  busy || draft !== null || quick !== null || configure !== null
                }
                aria-label={`Añadir actividad a las ${row.time}`}
                onClick={() => {
                  setQuick({ time: row.time, title: "" });
                  setError("");
                  requestAnimationFrame(() =>
                    document
                      .getElementById("quick-hour")
                      ?.scrollIntoView({ block: "center" }),
                  );
                }}
              >
                {row.blocks.length ? "+ Añadir" : "Libre · Añadir"}
              </button>
            </div>
          </li>
        ))}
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
            disabled={busy || quick !== null}
            onClick={() => {
              setMode("day");
              setDraft(dayBlocks(data, date));
              setError("");
            }}
          >
            Editar solo este día
          </button>
          <button
            disabled={busy || quick !== null}
            onClick={() => {
              setMode("template");
              setFrom(localDate());
              setDraft(
                structuredClone(templateAt(data, localDate())?.blocks ?? []),
              );
              setError("");
            }}
          >
            Nueva versión semanal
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
