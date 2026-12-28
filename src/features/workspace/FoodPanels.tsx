import { Icon } from "../../components/Icon";
import { Grip } from "../../components/Drag";
import { mealAt, meals, slotKey, weeklyAt } from "./menu";
import type { Slot } from "./menu";
import type { Entry } from "./schema";
export const foodViews = {
  menu: "Menú",
  shopping: "Compras",
  recipes: "Recetas",
};
export function MenuWeek({
  entries,
  week,
  date,
  busy,
  over,
  lifted,
  dayName,
  onGrip,
  onMove,
  onAdd,
  onEdit,
  onEmpty,
  onReset,
  onDelete,
}: {
  entries: Entry[];
  week: string[];
  date: string;
  busy: boolean;
  /** Espacio bajo el dedo y espacio que se está moviendo. */
  over: string;
  lifted: string;
  dayName: (date: string) => string;
  onGrip: (e: React.PointerEvent, slot: Slot, title: string) => void;
  onMove: (e: React.KeyboardEvent, slot: Slot) => void;
  onAdd: (slot: Slot) => void;
  onEdit: (entry: Entry) => void;
  onEmpty: (slot: Slot) => void;
  onReset: (slot: Slot) => void;
  onDelete: (entry: Entry) => void;
}) {
  return (
    <>
      <p className="drag-hint">
        Arrastra <Icon name="grip" /> para cambiar una comida de lugar.
      </p>
      {week.map((day) => (
        <section
          key={day}
          className={`menu-day ${day === date ? "selected" : ""}`}
        >
          <h3>{dayName(day)}</h3>
          <ul>
            {meals.map((meal) => {
              const slot = { date: day, meal };
              const key = slotKey(slot);
              const entry = mealAt(entries, slot);
              const state = `${over === key ? "over" : ""} ${lifted === key ? "lifted" : ""}`;
              if (!entry)
                return (
                  <li key={meal} className={state} data-time={key}>
                    <button
                      className="menu-empty"
                      disabled={busy}
                      onClick={() => onAdd(slot)}
                      aria-label={`Agregar ${meal.toLowerCase()}, ${dayName(day).toLowerCase()}`}
                    >
                      <small>{meal}</small>
                      <span>+ Agregar</span>
                    </button>
                  </li>
                );
              const { title, recipe, notes } = entry.values;
              const weekly = !entry.values.date;
              const cooking = entries.find((e) => e.id === recipe)?.values;
              return (
                <li
                  key={meal}
                  className={state}
                  data-time={key}
                  data-item={key}
                >
                  <details>
                    <summary>
                      <small>{meal}</small>
                      <strong>{title}</strong>
                    </summary>
                    <div className="menu-more">
                      <p className="muted">
                        {weekly ? "Se repite cada semana." : "Solo este día."}
                      </p>
                      {notes && <p>{notes}</p>}
                      {cooking && (
                        <>
                          <p>{cooking.ingredients}</p>
                          {cooking.preparation && <p>{cooking.preparation}</p>}
                        </>
                      )}
                      <div className="actions">
                        <button disabled={busy} onClick={() => onEdit(entry)}>
                          {weekly ? "Editar siempre" : "Editar"}
                        </button>
                        <button disabled={busy} onClick={() => onEmpty(slot)}>
                          {weekly ? "Quitar este día" : "Quitar"}
                        </button>
                        {weekly ? (
                          <button
                            disabled={busy}
                            onClick={() => onDelete(entry)}
                          >
                            Eliminar siempre
                          </button>
                        ) : (
                          weeklyAt(entries, slot) && (
                            <button
                              disabled={busy}
                              onClick={() => onReset(slot)}
                            >
                              Volver a lo de siempre
                            </button>
                          )
                        )}
                      </div>
                    </div>
                  </details>
                  <Grip
                    title={title}
                    disabled={busy}
                    onStart={(e) => onGrip(e, slot, title)}
                    onKey={(e) => onMove(e, slot)}
                  />
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </>
  );
}
export function ShoppingPanel({
  entries,
  busy,
  onList,
  onClear,
}: {
  entries: Entry[];
  busy: boolean;
  onList: () => void;
  onClear: () => void;
}) {
  const items = entries.filter((e) => e.kind === "shopping");
  const bought = items.filter((e) => e.values.status === "Comprado").length;
  const left = items.length - bought;
  return (
    <section className="panel-card">
      <h2>{left ? "Por comprar" : "Nada por comprar"}</h2>
      {left > 0 && <p className="big-number">{left}</p>}
      <p className="muted">
        Junta los ingredientes de las recetas que tienes en el menú de los
        próximos 7 días.
      </p>
      <div className="actions">
        <button disabled={busy} onClick={onList}>
          Hacer lista del menú
        </button>
        {bought > 0 && (
          <button disabled={busy} onClick={onClear}>
            Limpiar lo comprado ({bought})
          </button>
        )}
      </div>
    </section>
  );
}
