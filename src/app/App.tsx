import { useEffect, useRef, useState } from "react";
import { modules } from "../features/modules";

import { load, save } from "../lib/storage";
import { localDate } from "../lib/data";
import type { Data, Stored } from "../lib/data";
import { Routines, DayList } from "../features/routines/Routines";
import { Habits } from "../features/habits/Habits";
import { Backups } from "../features/backups/Backups";

const tabs = ["Hoy", "Agenda", "Hábitos", "Metas", "Más"] as const;
type Tab = (typeof tabs)[number];
const symbols = ["◉", "▦", "♡", "⚑", "•••"];
const descriptions: Record<Exclude<Tab, "Hoy" | "Más">, string> = {
  Agenda:
    "Aquí podrás ver tu calendario, editar la semana base y ajustar un día sin cambiar los demás.",
  Hábitos:
    "Aquí registrarás tus hábitos diarios y tus objetivos semanales, respetando descansos y pausas.",
  Metas:
    "Aquí conectarás tus objetivos con pendientes, prioridades y proyectos.",
};

export function App() {
  const [tab, setTab] = useState<Tab>("Hoy");
  const [stored, setStored] = useState<Stored | null>(null);
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const [notice, setNotice] = useState("");
  useEffect(() => {
    void load()
      .then(setStored)
      .catch((e) =>
        setNotice(
          e instanceof Error
            ? e.message
            : "No se pudo abrir el almacenamiento.",
        ),
      );
  }, []);
  async function commit(data: Data, keepRecovery = false): Promise<boolean> {
    if (!stored || lock.current) return false;
    lock.current = true;
    setBusy(true);
    setNotice("");
    try {
      setStored(await save(data, stored.revision, keepRecovery));
      setNotice("Cambios guardados en este dispositivo.");
      return true;
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "No se pudo guardar.");
      return false;
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return (
    <div className="app-shell">
      <header className="brand">
        <a
          href="#main"
          onClick={() => setTab("Hoy")}
          aria-label="Mafer 2027, inicio"
        >
          mafer<span>2027</span>
        </a>
        <span className="edition">MI ESPACIO PERSONAL</span>
      </header>
      <main id="main">
        <p role="status" className="status-note">
          {notice ||
            (!stored
              ? "Abriendo tus datos…"
              : "Guardado local activo · sin sincronización")}
        </p>
        {!stored && notice && (
          <button onClick={() => window.location.reload()}>
            Volver a intentar
          </button>
        )}
        {tab === "Hoy" ? (
          <>
            <p className="eyebrow">UN DÍA A LA VEZ</p>
            <h1>
              Un espacio
              <br />
              para <em>ti.</em>
            </h1>
            <p className="intro">
              Tus planes, a tu ritmo. Una semana que se adapta a la vida.
            </p>
            <section className="welcome" aria-labelledby="welcome-title">
              <span className="tag">ESTAMOS EMPEZANDO</span>
              <h2 id="welcome-title">
                Todo empieza
                <br />
                con tu semana.
              </h2>
              <p>
                Tu semana base y tus cambios por día ya se guardan en este
                dispositivo.
              </p>
              <button onClick={() => setTab("Agenda")}>
                Organizar mi semana <span aria-hidden="true">↗</span>
              </button>
              <span className="decoration" aria-hidden="true">
                ✳
              </span>
            </section>
            <div className="section-heading">
              <h2>Lo esencial</h2>
              <span>A TU RITMO</span>
            </div>
            <div className="quick-grid">
              <button onClick={() => setTab("Agenda")}>
                <span aria-hidden="true">▦</span>
                <strong>Mi semana</strong>
                <small>Rutina y agenda</small>
              </button>
              <button onClick={() => setTab("Hábitos")}>
                <span aria-hidden="true">♡</span>
                <strong>Mis hábitos</strong>
                <small>Pequeños avances</small>
              </button>
            </div>
            <section>
              <h2>Mi día · {localDate()}</h2>
              {stored && <DayList data={stored.data} date={localDate()} />}
            </section>
          </>
        ) : tab === "Más" ? (
          <>
            <p className="eyebrow">CADA PARTE DE TU VIDA</p>
            <h1>
              Mi <em>espacio.</em>
            </h1>
            <p className="intro">
              Tu espacio está creciendo. Puedes organizar tu rutina, registrar
              hábitos y gestionar respaldos; los demás módulos siguen en
              preparación.
            </p>
            {stored && (
              <Backups data={stored.data} busy={busy} commit={commit} />
            )}
            <div className="module-list">
              {modules.map((module, index) => (
                <article key={module.id}>
                  <span className="module-number">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div>
                    <h2>{module.name}</h2>
                    <p>{module.description}</p>
                  </div>
                  <span className="module-state">
                    {module.id === "routines" ||
                    module.id === "calendar" ||
                    module.id === "habits"
                      ? "Base lista"
                      : "Por crear"}
                  </span>
                </article>
              ))}
            </div>
            <section className="future">
              <h2>Asistente IA</h2>
              <p>
                Planeado para una versión posterior. Sus cambios requerirán tu
                aprobación.
              </p>
            </section>
          </>
        ) : tab === "Agenda" ? (
          stored && <Routines data={stored.data} busy={busy} commit={commit} />
        ) : tab === "Hábitos" ? (
          stored && <Habits data={stored.data} busy={busy} commit={commit} />
        ) : (
          <>
            <p className="eyebrow">MAFER 2027</p>
            <h1>
              {tab}
              <em>.</em>
            </h1>
            <section className="empty-state">
              <span className="tag">EN PREPARACIÓN</span>
              <h2>Un lugar para tus {tab.toLowerCase()}.</h2>
              <p>{descriptions[tab]}</p>
              <p>Este módulo todavía no permite registrar datos.</p>
              <button onClick={() => setTab("Más")}>
                Ver todos los módulos ↗
              </button>
            </section>
          </>
        )}
      </main>
      <nav className="bottom-nav" aria-label="Navegación principal">
        {tabs.map((item, index) => (
          <button
            key={item}
            aria-current={tab === item ? "page" : undefined}
            onClick={() => {
              setTab(item);
              window.scrollTo({ top: 0 });
            }}
          >
            <span aria-hidden="true">{symbols[index]}</span>
            {item}
          </button>
        ))}
      </nav>
    </div>
  );
}
