import { slide, transition } from "../lib/motion";
import { useEffect, useRef, useState } from "react";
import { Offline } from "../components/Offline";
import { load, save } from "../lib/storage";
import { localDate } from "../lib/data";
import type { Data, Stored } from "../lib/data";
import { LifeAreas } from "../features/dashboard/Dashboard";
import { Today } from "../features/dashboard/Today";
import { Icon } from "../components/Icon";
import { NavBar } from "../components/NavBar";
import { PageSky } from "../components/PageSky";
import { useScene } from "../lib/scene";
import { Routines } from "../features/routines/Routines";
import { Habits } from "../features/habits/Habits";
import { Goals } from "../features/goals/Goals";
import { Backups } from "../features/backups/Backups";
import { Workspace } from "../features/workspace/Workspace";
import { Vision } from "../features/vision/Vision";
import { Review } from "../features/workspace/Review";
const tabs = [
  { name: "Hoy", icon: "home" },
  { name: "Agenda", icon: "calendar" },
  { name: "Metas", icon: "flag" },
  { name: "Ámbitos", icon: "grid" },
] as const;
type Tab = (typeof tabs)[number]["name"];
const order = (tab: Tab) => tabs.findIndex((t) => t.name === tab);
export function App() {
  const [tab, setTab] = useState<Tab>("Hoy");
  const [section, setSection] = useState<string | null>(null);
  const [stored, setStored] = useState<Stored | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [failure, setFailure] = useState(false);
  const [date, setDate] = useState(localDate());
  const [agendaView, setAgendaView] = useState("routine");
  const lock = useRef(false);
  const scene = useScene();
  const onBeach = !!stored && tab === "Hoy" && !section;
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
    if (next === tab && !section) {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    slide(Math.sign(order(next) - order(tab)));
    transition(() => {
      setTab(next);
      setSection(null);
      window.scrollTo({ top: 0 });
    });
  }
  function open(id: string) {
    if (id === "goals") navigate("Metas");
    else if (id === "agenda") navigate("Agenda");
    else {
      slide(0);
      transition(() => {
        setSection(id);
        window.scrollTo({ top: 0 });
      }, "area");
    }
  }
  return (
    <div
      className={`app-shell ${onBeach ? "on-beach" : section ? "on-page deep" : "on-page"}`}
    >
      {!onBeach && <PageSky />}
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
          <Icon name="settings" />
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
              onClick={() => {
                slide(0);
                transition(() => setSection(null), "area");
              }}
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
            ) : section === "habits" ? (
              <Habits data={stored.data} busy={busy} commit={commit} />
            ) : section === "vision" ? (
              <Vision data={stored.data} busy={busy} commit={commit} />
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
            scene={scene}
          />
        ) : tab === "Ámbitos" ? (
          <LifeAreas data={stored.data} open={open} />
        ) : tab === "Agenda" ? (
          <>
            <h1>
              Mi <em>agenda</em>
            </h1>
            <div className="segmented" aria-label="Vista de agenda">
              <button
                aria-pressed={agendaView === "routine"}
                onClick={() => {
                  slide(0);
                  transition(() => setAgendaView("routine"));
                }}
              >
                Mi día
              </button>
              <button
                aria-pressed={agendaView === "events"}
                onClick={() => {
                  slide(0);
                  transition(() => setAgendaView("events"));
                }}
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
        ) : (
          <Goals data={stored.data} busy={busy} commit={commit} />
        )}
      </main>
      <NavBar tabs={tabs} current={tab} onChange={navigate} />
    </div>
  );
}
