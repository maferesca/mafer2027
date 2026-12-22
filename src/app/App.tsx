import { transition } from "../lib/motion";
import { useEffect, useRef, useState } from "react";
import { Offline } from "../components/Offline";
import { load, save } from "../lib/storage";
import { localDate } from "../lib/data";
import type { Data, Stored } from "../lib/data";
import { Today, LifeAreas } from "../features/dashboard/Dashboard";
import { Routines } from "../features/routines/Routines";
import { Habits } from "../features/habits/Habits";
import { Goals } from "../features/goals/Goals";
import { Backups } from "../features/backups/Backups";
import { Workspace } from "../features/workspace/Workspace";
import { Review } from "../features/workspace/Review";
const tabs = ["Hoy", "Agenda", "Hábitos", "Metas", "Ámbitos"] as const;
type Tab = (typeof tabs)[number];
const symbols = ["◉", "▦", "♡", "⚑", "◌"];
export function App() {
  const [selectedArea, setSelectedArea] = useState("learning");
  const [tab, setTab] = useState<Tab>("Hoy");
  const [section, setSection] = useState<string | null>(null);
  const [stored, setStored] = useState<Stored | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [failure, setFailure] = useState(false);
  const [date, setDate] = useState(localDate());
  const [agendaView, setAgendaView] = useState("routine");
  const lock = useRef(false);
  useEffect(() => {
    void load()
      .then(setStored)
      .catch((e) => {
        setFailure(true);
        setNotice(
          e instanceof Error ? e.message : "No se pudieron abrir tus datos.",
        );
      });
  }, []);
  useEffect(() => {
    if (!notice || failure) return;
    const timer = window.setTimeout(() => setNotice(""), 2500);
    return () => clearTimeout(timer);
  }, [notice, failure]);
  async function commit(data: Data, recover = false): Promise<boolean> {
    if (!stored || lock.current) return false;
    lock.current = true;
    setBusy(true);
    setFailure(false);
    try {
      setStored(await save(data, stored.revision, recover));
      setNotice("Guardado");
      return true;
    } catch (e) {
      setFailure(true);
      setNotice(e instanceof Error ? e.message : "No se pudo guardar.");
      return false;
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  function navigate(next: Tab) {
    transition(() => {
      setTab(next);
      setSection(null);
      window.scrollTo({ top: 0 });
    });
  }
  function open(id: string) {
    if (id === "habits") navigate("Hábitos");
    else if (id === "goals") navigate("Metas");
    else if (id === "agenda") navigate("Agenda");
    else {
      transition(() => {
        setSection(id);
        window.scrollTo({ top: 0 });
      }, "area");
    }
  }
  return (
    <div className="app-shell">
      <header className="brand">
        <a
          href="#main"
          onClick={() => navigate("Hoy")}
          aria-label="Mafer 2027, inicio"
        >
          mafer<span>2027</span>
        </a>
        <button
          className="settings-button"
          aria-label="Abrir ajustes"
          onClick={() => open("preferences")}
        >
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
            <circle
              cx="12"
              cy="12"
              r="8"
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
              strokeDasharray="3 3"
            />
            <circle
              cx="12"
              cy="12"
              r="3"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
            />
          </svg>
        </button>
      </header>
      <main id="main">
        <Offline />
        {notice && (
          <p
            className={failure ? "save-notice error" : "save-notice"}
            role={failure ? "alert" : "status"}
          >
            {notice}
          </p>
        )}
        {!stored ? (
          <p className="muted">
            {failure ? (
              <button
                className="text-button"
                onClick={() => window.location.reload()}
              >
                Volver a intentar
              </button>
            ) : (
              "Abriendo tu espacio…"
            )}
          </p>
        ) : section ? (
          <>
            <button
              className="quiet-button back-button"
              onClick={() => transition(() => setSection(null), "area")}
            >
              ← Volver
            </button>
            {section === "preferences" ? (
              <>
                <h1>Ajustes</h1>
                <div className="settings-links">
                  <button
                    className="text-button"
                    onClick={() => open("settings")}
                  >
                    Activación de ámbitos ›
                  </button>
                  <button
                    className="text-button"
                    onClick={() => open("review")}
                  >
                    Revisión semanal ›
                  </button>
                </div>
                <Backups data={stored.data} busy={busy} commit={commit} />
              </>
            ) : section === "review" ? (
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
          <Today
            data={stored.data}
            busy={busy}
            commit={commit}
            date={date}
            setDate={setDate}
            open={open}
          />
        ) : tab === "Ámbitos" ? (
          <LifeAreas
            data={stored.data}
            date={date}
            setDate={setDate}
            open={open}
            selected={selectedArea}
            setSelected={setSelectedArea}
          />
        ) : tab === "Agenda" ? (
          <>
            <div className="segmented" aria-label="Vista de agenda">
              <button
                aria-pressed={agendaView === "routine"}
                onClick={() => transition(() => setAgendaView("routine"))}
              >
                Rutina
              </button>
              <button
                aria-pressed={agendaView === "events"}
                onClick={() => transition(() => setAgendaView("events"))}
              >
                Eventos
              </button>
            </div>
            {agendaView === "routine" ? (
              <Routines data={stored.data} busy={busy} commit={commit} />
            ) : (
              <Workspace
                module="calendar"
                data={stored.data}
                busy={busy}
                commit={commit}
              />
            )}
          </>
        ) : tab === "Hábitos" ? (
          <Habits data={stored.data} busy={busy} commit={commit} />
        ) : (
          <Goals data={stored.data} busy={busy} commit={commit} />
        )}
      </main>
      <nav className="bottom-nav" aria-label="Navegación principal">
        {tabs.map((t, i) => (
          <button
            key={t}
            aria-current={tab === t ? "page" : undefined}
            onClick={() => navigate(t)}
          >
            <span aria-hidden="true">{symbols[i]}</span>
            {t}
          </button>
        ))}
      </nav>
    </div>
  );
}
