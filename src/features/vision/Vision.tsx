import { useState } from "react";
import { validateData } from "../../lib/data";
import type { Data } from "../../lib/data";
import { boardLimit, moveItem, textLimit } from "./board";
import type { VisionItem } from "./board";
import { readPhoto } from "./photo";
export function Vision({
  data,
  busy,
  commit,
}: {
  data: Data;
  busy: boolean;
  commit: (data: Data) => Promise<boolean>;
}) {
  const [draft, setDraft] = useState<VisionItem | null>(null);
  const [reading, setReading] = useState(false);
  const [error, setError] = useState("");
  const items = data.vision;
  const index = draft ? items.findIndex((v) => v.id === draft.id) : -1;
  const locked = busy || reading;
  const full = items.length >= boardLimit;
  async function save(vision: VisionItem[]) {
    setError("");
    try {
      return await commit(validateData({ ...data, vision }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo guardar.");
      return false;
    }
  }
  function edit(item: VisionItem) {
    setError("");
    setDraft(item);
    requestAnimationFrame(() =>
      document
        .querySelector(".guided-form")
        ?.scrollIntoView({ block: "start" }),
    );
  }
  async function addPhoto(file: File | undefined) {
    if (!file) return;
    setError("");
    setReading(true);
    try {
      const image = await readPhoto(file);
      edit({ id: crypto.randomUUID(), image, text: "" });
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo abrir la foto.");
    } finally {
      setReading(false);
    }
  }
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!draft) return;
    const item = { ...draft, text: draft.text.trim() };
    const next =
      index < 0
        ? [...items, item]
        : items.map((v) => (v.id === item.id ? item : v));
    if (await save(next)) setDraft(null);
  }
  return (
    <section className="workspace-panel">
      <h1 className="shared-area-title">
        Mi <em>tablero 2027</em>
      </h1>
      {!draft && (
        <div className="capture-shortcuts">
          <label className={locked || full ? "photo-add off" : "photo-add"}>
            {reading ? "Preparando…" : "+ Foto"}
            <input
              type="file"
              accept="image/*"
              disabled={locked || full}
              onChange={(e) => {
                void addPhoto(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </label>
          <button
            disabled={locked || full}
            onClick={() =>
              edit({ id: crypto.randomUUID(), image: null, text: "" })
            }
          >
            + Frase
          </button>
        </div>
      )}
      {full && !draft && (
        <p className="muted">
          Tu tablero está lleno. Quita algo para agregar más.
        </p>
      )}
      {error && <p role="alert">{error}</p>}
      {draft && (
        <form className="guided-form" onSubmit={submit}>
          <fieldset disabled={busy}>
            <legend>{draft.image ? "Tu foto" : "Tu frase"}</legend>
            {draft.image && (
              <img className="photo-preview" src={draft.image} alt="" />
            )}
            <label>
              {draft.image ? "Texto (opcional)" : "Lo que quieres para 2027"}
              <input
                autoFocus={!draft.image}
                required={!draft.image}
                maxLength={textLimit}
                value={draft.text}
                onChange={(e) => setDraft({ ...draft, text: e.target.value })}
              />
            </label>
            <div className="capture-actions">
              <button type="submit">{busy ? "Guardando…" : "Guardar"}</button>
              <button type="button" onClick={() => setDraft(null)}>
                Cancelar
              </button>
            </div>
            {index >= 0 && (
              <div className="actions">
                <button
                  type="button"
                  disabled={index === 0}
                  onClick={() => void save(moveItem(items, draft.id, -1))}
                >
                  Mover antes
                </button>
                <button
                  type="button"
                  disabled={index === items.length - 1}
                  onClick={() => void save(moveItem(items, draft.id, 1))}
                >
                  Mover después
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    if (
                      window.confirm("¿Quitar esto de tu tablero?") &&
                      (await save(items.filter((v) => v.id !== draft.id)))
                    )
                      setDraft(null);
                  }}
                >
                  Quitar
                </button>
              </div>
            )}
          </fieldset>
        </form>
      )}
      {!items.length && !draft && (
        <p className="muted">
          Agrega fotos de lugares, metas o momentos que quieres vivir. Se
          guardan solo en este teléfono.
        </p>
      )}
      <div className="board">
        {items.map((v, i) => (
          <button
            key={v.id}
            className={`${v.image ? "polaroid" : `note tint-${i % 4}`} tilt-${i % 5}`}
            aria-label={`Editar ${v.text || "foto"}`}
            disabled={locked}
            onClick={() => edit(v)}
          >
            {v.image && <img src={v.image} alt="" />}
            {v.text && <span>{v.text}</span>}
          </button>
        ))}
      </div>
    </section>
  );
}
