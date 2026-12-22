import { useState } from "react";
import { backupText, parseBackup } from "../../lib/data";
import type { Data } from "../../lib/data";
import { recovery } from "../../lib/storage";
export function Backups({
  data,
  busy,
  commit,
}: {
  data: Data;
  busy: boolean;
  commit: (data: Data, recovery?: boolean) => Promise<boolean>;
}) {
  const [pending, setPending] = useState<Data | null>(null);
  const [message, setMessage] = useState("");
  const [reading, setReading] = useState(false);
  function download() {
    const url = URL.createObjectURL(
      new Blob([backupText(data)], { type: "application/json" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = `mafer2027-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }
  async function read(file: File | undefined) {
    setPending(null);
    setMessage("");
    if (!file) return;
    setReading(true);
    try {
      if (file.size > 5_000_000)
        throw new Error("El archivo supera el límite de 5 MB.");
      setPending(parseBackup(await file.text()));
    } catch (e) {
      setMessage(
        e instanceof Error ? e.message : "No se pudo leer el archivo.",
      );
    } finally {
      setReading(false);
    }
  }
  return (
    <section className="backup-panel">
      <h2>Mis respaldos</h2>
      <p>
        Los datos se guardan en este navegador. Exporta una copia antes de
        cambiar de teléfono o borrar datos de Safari. El archivo es privado;
        guárdalo en un lugar seguro.
      </p>
      <fieldset disabled={busy || reading}>
        <legend>Exportar o recuperar</legend>
        <button onClick={download}>Exportar respaldo</button>
        <label>
          Importar archivo JSON
          <input
            type="file"
            accept=".json,application/json"
            onChange={(e) => {
              void read(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </label>
        <button
          onClick={async () => {
            try {
              const copy = await recovery();
              setPending(copy);
              setMessage(
                copy
                  ? "Copia anterior recuperada. Confirma para restaurarla."
                  : "No hay una copia anterior a una importación.",
              );
            } catch (e) {
              setMessage(
                e instanceof Error ? e.message : "No se pudo recuperar.",
              );
            }
          }}
        >
          Recuperar copia anterior
        </button>
      </fieldset>
      {pending && (
        <div className="import-confirm">
          <h3>¿Reemplazar los datos actuales?</h3>
          <p>
            Este respaldo contiene {pending.versions.length} versiones y{" "}
            {pending.overrides.length} días personalizados,{" "}
            {pending.habits.length} hábitos y {pending.habitRecords.length}{" "}
            registros de hábitos y {pending.plans.length} metas/pendientes. Se
            guardará una copia local del estado actual antes de reemplazarlo.
          </p>
          <div className="actions">
            <button
              disabled={busy}
              onClick={async () => {
                if (await commit(pending, true)) {
                  setPending(null);
                  setMessage("Respaldo importado.");
                }
              }}
            >
              Confirmar reemplazo
            </button>
            <button disabled={busy} onClick={() => setPending(null)}>
              Cancelar importación
            </button>
          </div>
        </div>
      )}
      <p role="status">{reading ? "Leyendo archivo…" : message}</p>
    </section>
  );
}
