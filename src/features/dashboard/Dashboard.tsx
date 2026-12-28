import type { Data } from "../../lib/data";
import { localDate } from "../../lib/data";
import { AreaArt } from "../../components/AreaArt";
import { moduleActive } from "../workspace/schema";
import { areaLine, dailyHabits } from "./metrics";
const tiles = [
  ["finances", "Finanzas"],
  ["health", "Salud"],
  ["languages", "Idiomas"],
  ["university", "Universidad"],
  ["projects", "Proyectos"],
  ["food", "Alimentación"],
  ["home", "Hogar"],
  ["opportunities", "Oportunidades"],
];
export function LifeAreas({
  data,
  open,
}: {
  data: Data;
  open: (id: string) => void;
}) {
  const today = localDate();
  const habits = dailyHabits(data, today);
  return (
    <>
      <h1>
        Mis <em>ámbitos</em>
      </h1>
      <div className="area-grid">
        <button
          className="area-tile area-wide tint-0"
          onClick={() => open("habits")}
        >
          <AreaArt name="habits" />
          <span>
            <strong>Mis hábitos</strong>
            <small>
              {habits.target
                ? `${habits.value} de ${habits.target} en flor hoy`
                : "Lo que quieres repetir cada día"}
            </small>
          </span>
        </button>
        <button
          className="area-tile area-wide tint-3"
          onClick={() => open("vision")}
        >
          <AreaArt name="vision" />
          <span>
            <strong>Mi tablero 2027</strong>
            <small>Fotos y frases de lo que quieres vivir</small>
          </span>
        </button>
        {tiles.map(([id, name], i) => {
          const active = moduleActive(data.entries, id, today);
          return (
            <button
              key={id}
              className={`area-tile tint-${i % 4}`}
              disabled={!active}
              onClick={() => open(id)}
            >
              <AreaArt name={id} />
              <strong>{name}</strong>
              <small>{active ? areaLine(data, id, today) : "En pausa"}</small>
            </button>
          );
        })}
        <button
          className="area-tile area-wide tint-1"
          onClick={() => open("review")}
        >
          <AreaArt name="review" />
          <span>
            <strong>Mi semana</strong>
            <small>Cómo te fue de lunes a hoy</small>
          </span>
        </button>
      </div>
    </>
  );
}
