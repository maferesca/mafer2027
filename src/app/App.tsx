import { Review } from "../features/workspace/Review";
import { moduleActive } from "../features/workspace/schema";
import { Offline } from "../components/Offline";
import { Workspace } from "../features/workspace/Workspace";
import { useEffect, useRef, useState } from "react";
import { modules } from "../features/modules";

import { load, save } from "../lib/storage";
import { Goals } from "../features/goals/Goals";
import { dueTasks, localDate } from "../lib/data";
import type { Data, Stored } from "../lib/data";
import { Routines, DayList } from "../features/routines/Routines";
import { Habits } from "../features/habits/Habits";
import { Backups } from "../features/backups/Backups";

const tabs = ["Hoy", "Agenda", "Hábitos", "Metas", "Más"] as const;
type Tab = (typeof tabs)[number];
const symbols = ["◉", "▦", "♡", "⚑", "•••"];

export function App() {
  const [section, setSection] = useState<string | null>(null);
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
          onClick={() => {
            setSection(null);
            setTab("Hoy");
          }}
          aria-label="Mafer 2027, inicio"
        >
          mafer<span>2027</span>
        </a>
        <span className="edition">MI ESPACIO PERSONAL</span>
      </header>
      <main id="main">
        <Offline />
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
        {section && stored ? (
          <>
            <button className="text-button" onClick={() => setSection(null)}>
              Volver
            </button>
            {section === "review" ? (
              <Review data={stored.data} />
            ) : (
              <Workspace
                key={section}
                module={section}
                data={stored.data}
                busy={busy}
                commit={commit}
              />
            )}
          </>
        ) : tab === "Hoy" ? (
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
              {stored && (
                <section aria-label="Pendientes próximos">
                  <h2>Para atender</h2>
                  {dueTasks(stored.data).length ? (
                    <ul className="today-tasks">
                      {dueTasks(stored.data).map((task) => (
                        <li key={task.id}>
                          <span>{task.title}</span>
                          <small>
                            {task.due === localDate()
                              ? "Hoy"
                              : `Vencido · ${task.due}`}
                          </small>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="status-note">
                      Sin pendientes con fecha para hoy o anteriores.
                    </p>
                  )}
                  <button
                    className="text-button"
                    onClick={() => setTab("Metas")}
                  >
                    Ver metas y pendientes
                  </button>
                </section>
              )}
            </section>
          </>
        ) : tab === "Más" ? (
          <>
            <p className="eyebrow">CADA PARTE DE TU VIDA</p>
            <h1>
              Mi <em>espacio.</em>
            </h1>
            <div className="actions">
              {[
                ["calendar", "Eventos y citas"],
                ["review", "Revisión semanal"],
                ["settings", "Ajustes de módulos"],
                ["health", "Registros de salud"],
              ].map(([id, label]) => (
                <button
                  key={id}
                  className="text-button"
                  onClick={() => setSection(id)}
                >
                  {label}
                </button>
              ))}
            </div>
            <p className="intro">
              Tus módulos, registros y respaldos en un solo lugar. Puedes
              pausarlos o programar su activación desde Ajustes de módulos.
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
                  <button
                    className="text-button"
                    disabled={
                      stored
                        ? !moduleActive(
                            stored.data.entries,
                            module.id,
                            localDate(),
                          )
                        : true
                    }
                    onClick={() => {
                      if (
                        ["routines", "calendar", "habits", "goals"].includes(
                          module.id,
                        )
                      ) {
                        setTab(
                          module.id === "habits"
                            ? "Hábitos"
                            : module.id === "goals"
                              ? "Metas"
                              : "Agenda",
                        );
                      } else setSection(module.id);
                      window.scrollTo({ top: 0 });
                    }}
                  >
                    Abrir
                  </button>
                  <span className="module-state">
                    {stored &&
                    !moduleActive(stored.data.entries, module.id, localDate())
                      ? "Pausado"
                      : "Disponible"}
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
          stored && <Goals data={stored.data} busy={busy} commit={commit} />
        )}
      </main>
      <nav className="bottom-nav" aria-label="Navegación principal">
        {tabs.map((item, index) => (
          <button
            key={item}
            aria-current={tab === item ? "page" : undefined}
            onClick={() => {
              setSection(null);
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
