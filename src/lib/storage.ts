import { emptyData, validateData, migrateData } from "./data";
import type { Data, Stored } from "./data";
function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const r = indexedDB.open("mafer2027", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("documents");
    r.onsuccess = () => {
      r.result.onversionchange = () => r.result.close();
      resolve(r.result);
    };
    r.onerror = () =>
      reject(new Error("No se pudo abrir el almacenamiento local."));
    r.onblocked = () =>
      reject(new Error("Cierra las otras pestañas y vuelve a intentar."));
  });
}
export async function load(): Promise<Stored> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("documents", "readonly");
    const r = tx.objectStore("documents").get("current");
    tx.oncomplete = () => {
      db.close();
      try {
        const v = r.result as Stored | undefined;
        resolve(
          v
            ? { ...v, data: migrateData(v.data) }
            : { revision: 0, data: emptyData() },
        );
      } catch (e) {
        reject(e);
      }
    };
    tx.onabort = () => {
      db.close();
      reject(new Error("No se pudieron leer los datos."));
    };
  });
}
export async function save(
  data: Data,
  revision: number,
  keepRecovery = false,
): Promise<Stored> {
  const valid = validateData(data);
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("documents", "readwrite");
    const store = tx.objectStore("documents");
    const r = store.get("current");
    let conflict = false;
    r.onsuccess = () => {
      const current = r.result as Stored | undefined;
      if ((current?.revision ?? 0) !== revision) {
        conflict = true;
        tx.abort();
        return;
      }
      if (keepRecovery) store.put(current?.data ?? emptyData(), "recovery");
      store.put({ revision: revision + 1, data: valid }, "current");
    };
    tx.oncomplete = () => {
      db.close();
      resolve({ revision: revision + 1, data: valid });
    };
    tx.onabort = () => {
      db.close();
      reject(
        new Error(
          conflict
            ? "Los datos cambiaron en otra pestaña. Recarga antes de guardar."
            : "No se pudo guardar. Tus datos anteriores siguen intactos.",
        ),
      );
    };
  });
}
export async function recovery(): Promise<Data | null> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("documents", "readonly");
    const r = tx.objectStore("documents").get("recovery");
    tx.oncomplete = () => {
      db.close();
      try {
        resolve(r.result ? migrateData(r.result) : null);
      } catch (e) {
        reject(e);
      }
    };
    tx.onabort = () => {
      db.close();
      reject(new Error("No se pudo leer la copia anterior."));
    };
  });
}
