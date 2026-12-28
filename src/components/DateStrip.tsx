import { localDate, weekStart } from "../lib/data";
export function DateStrip({
  date,
  onChange,
  max,
  disabled = false,
}: {
  date: string;
  onChange: (date: string) => void;
  max?: string;
  disabled?: boolean;
}) {
  const start = weekStart(date);
  return (
    <div className="date-strip" aria-label="Elegir día de la semana">
      {Array.from({ length: 7 }, (_, i) => {
        const d = new Date(`${start}T12:00:00`);
        d.setDate(d.getDate() + i);
        const value = localDate(d);
        return (
          <button
            key={value}
            type="button"
            aria-pressed={date === value}
            disabled={disabled || (!!max && value > max)}
            onClick={() => onChange(value)}
          >
            <span>{["D", "L", "M", "X", "J", "V", "S"][d.getDay()]}</span>
            <strong>{d.getDate()}</strong>
          </button>
        );
      })}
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
    </div>
  );
}
