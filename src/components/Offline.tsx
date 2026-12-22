import { useRegisterSW } from "virtual:pwa-register/react";
export function Offline() {
  const {
    offlineReady: [ready, setReady],
    needRefresh: [refresh],
    updateServiceWorker,
  } = useRegisterSW();
  return (
    <>
      {ready && (
        <aside className="status-note" role="status">
          La app ya está disponible sin conexión.{" "}
          <button className="text-button" onClick={() => setReady(false)}>
            Entendido
          </button>
        </aside>
      )}
      {refresh && (
        <aside className="summary-card" role="status">
          Hay una nueva versión. Guarda o cancela tus formularios antes de
          actualizar.{" "}
          <button
            className="text-button"
            onClick={() => {
              if (
                window.confirm(
                  "¿Actualizar ahora? Se conservarán los datos guardados; los formularios sin guardar se perderán.",
                )
              )
                void updateServiceWorker(true);
            }}
          >
            Actualizar aplicación
          </button>
        </aside>
      )}
    </>
  );
}
