import { useState } from "react";
import { addVersion, dayBlocks, localDate, templateAt } from "../../lib/data";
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
      <p className="intro">
        Crea una semana base o cambia solo un día. Las versiones anteriores se
        conservan.
      </p>
      <fieldset disabled={busy || draft !== null}>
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
      <DayList data={data} date={date} />
      {draft === null ? (
        <div className="actions">
          <button
            disabled={busy}
            onClick={() => {
              setMode("day");
              setDraft(dayBlocks(data, date));
              setError("");
            }}
          >
            Editar solo este día
          </button>
          <button
            disabled={busy}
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
