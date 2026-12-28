import { localDate, weekStart } from "../lib/data";
export function DateStrip({
  date,
  onChange,
  max,
  disabled = false,
  drop,
}: {
  date: string;
  onChange: (date: string) => void;
  max?: string;
  disabled?: boolean;
  /** Al arrastrar, los días reciben la actividad; "" si no hay ninguno. */
  drop?: string;
}) {
  const start = weekStart(date);
  const later = new Date(`${date}T12:00:00`);
  later.setDate(later.getDate() + 7);
  const nextWeek = localDate(later);
  return (
    <div
      className={drop === undefined ? "date-strip" : "date-strip dropping"}
      aria-label="Elegir día de la semana"
    >
      {Array.from({ length: 7 }, (_, i) => {
        const d = new Date(`${start}T12:00:00`);
        d.setDate(d.getDate() + i);
        const value = localDate(d);
        return (
          <button
            key={value}
            type="button"
            data-day={value}
            className={drop === value ? "over" : ""}
            aria-pressed={date === value}
            disabled={disabled || (!!max && value > max)}
            onClick={() => onChange(value)}
          >
            <span>{["D", "L", "M", "X", "J", "V", "S"][d.getDay()]}</span>
            <strong>{d.getDate()}</strong>
          </button>
        );
      })}
      {drop !== undefined ? (
        <div
          className={drop === nextWeek ? "next-week over" : "next-week"}
          data-day={nextWeek}
        >
          <span>En una</span>
          <strong>semana</strong>
        </div>
      ) : (
        <label className="date-more">
          <span>Fecha</span>
          <input
            aria-label="Elegir otra fecha"
            type="date"
            value={date}
            max={max}
            disabled={disabled}
            onChange={(e) => {
              const value = e.target.value;
              if (value && (!max || value <= max)) onChange(value);
            }}
          />
        </label>
      )}
    </div>
  );
}
