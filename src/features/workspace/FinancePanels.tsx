import { useId } from "react";
import { Icon } from "../../components/Icon";
import { localDate, weekStart } from "../../lib/data";
import { money, shortDate } from "../../lib/format";
import {
  addMonths,
  compareMonths,
  dueText,
  looseSavings,
  monthOf,
  monthPayments,
  potSummary,
  togglePayment,
} from "./finance";
import type { Payment } from "./finance";
import { Bars, weekDays } from "./Panels";
import type { Props } from "./Panels";
import { cents, financeSummary } from "./schema";
import type { Entry } from "./schema";
export const financeViews = {
  week: "Semana",
  pots: "Frascos",
  bills: "Pagos",
  months: "Meses",
};
export type FinanceView = keyof typeof financeViews;
const monthName = (date: string, year = false) =>
  new Date(`${date}T12:00:00`).toLocaleDateString("es-MX", {
    month: "long",
    ...(year ? { year: "numeric" } : {}),
  });
function Jar({ level }: { level: number }) {
  const id = useId();
  // El interior del frasco va de y=150 (vacío) a y=52 (lleno).
  const surface = 150 - level * 98;
  return (
    <svg className="jar" viewBox="0 0 130 164" aria-hidden="true">
      <defs>
        <clipPath id={id}>
          <path d="M34 38h62c14 8 20 16 20 30v70a18 18 0 0 1-18 18H32a18 18 0 0 1-18-18V68c0-14 6-22 20-30z" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id})`}>
        <rect width="130" height="164" className="jar-glass" />
        <g
          className="jar-fill"
          style={{ transform: `translateY(${surface}px)` }}
        >
          {level > 0 && (
            <>
              <path d="M0 4c22-8 44 6 66 0s44-6 64 0v130H0z" />
              <g className="coins">
                <circle cx="36" cy="20" r="8" />
                <circle cx="64" cy="28" r="8" />
                <circle cx="92" cy="18" r="8" />
                <circle cx="50" cy="48" r="8" />
                <circle cx="82" cy="52" r="8" />
                <circle cx="34" cy="74" r="8" />
                <circle cx="66" cy="78" r="8" />
                <circle cx="96" cy="80" r="8" />
              </g>
            </>
          )}
        </g>
      </g>
      <path
        className="jar-edge"
        d="M34 38h62c14 8 20 16 20 30v70a18 18 0 0 1-18 18H32a18 18 0 0 1-18-18V68c0-14 6-22 20-30z"
      />
      <rect x="28" y="16" width="74" height="22" rx="7" className="jar-lid" />
    </svg>
  );
}
export function WeekPanel({
  entries,
  date,
  busy,
  onCopyBudget,
}: Omit<Props, "save"> & { onCopyBudget: () => void }) {
  const week = weekStart(date);
  const days = weekDays(date);
  const summary = financeSummary(entries, week);
  const level =
    summary.ideal > 0
      ? Math.min(1, Math.max(0, summary.saving / summary.ideal))
      : 0;
  const categories = new Map<string, number>();
  for (const e of entries)
    if (
      e.kind === "movement" &&
      e.values.type === "Gasto" &&
      days.includes(e.values.date)
    )
      categories.set(
        e.values.category,
        (categories.get(e.values.category) ?? 0) +
          Math.round(Number(e.values.amount) * 100),
      );
  const spent = [...categories]
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);
  return (
    <>
      <section className="panel-card savings">
        <Jar level={level} />
        <div>
          <h2>Ahorro de la semana</h2>
          <p className="big-number">{money(summary.saving)}</p>
          <p className="muted">
            {summary.ideal > 0
              ? `Meta ${money(summary.ideal)}, mínimo ${money(summary.minimum)}`
              : "Agrega un presupuesto para llenar el frasco."}
          </p>
        </div>
      </section>
      {!summary.hasBudget && (
        <button disabled={busy} onClick={onCopyBudget}>
          Usar el presupuesto anterior
        </button>
      )}
      <section className="panel-card">
        <h2>Te queda</h2>
        <dl className="pair">
          <div>
            <dt>Personal</dt>
            <dd>{money(summary.personal)}</dd>
          </div>
          <div>
            <dt>Despensa</dt>
            <dd>{money(summary.grocery)}</dd>
          </div>
        </dl>
      </section>
      <section className="panel-card">
        <h2>En qué gastaste</h2>
        {spent.length ? (
          <>
            <p className="muted">{money(summary.expenses)} esta semana</p>
            <Bars items={spent} format={money} />
          </>
        ) : (
          <p className="muted">Sin gastos esta semana.</p>
        )}
      </section>
    </>
  );
}
export function PotsPanel({
  entries,
  busy,
  onSave,
  onEdit,
}: {
  entries: Entry[];
  busy: boolean;
  onSave: (pot: Entry) => void;
  onEdit: (pot: Entry) => void;
}) {
  const today = localDate();
  const pots = entries.filter(
    (e) => e.kind === "saving" && e.values.status === "En curso",
  );
  const loose = looseSavings(entries);
  if (!pots.length)
    return (
      <section className="panel-card savings">
        <Jar level={0} />
        <div>
          <h2>Tu primer frasco</h2>
          <p className="muted">
            Crea uno para un viaje, un celular o lo que quieras, y míralo
            llenarse.
          </p>
        </div>
      </section>
    );
  return (
    <>
      {pots.map((pot) => {
        const p = potSummary(entries, pot, today);
        return (
          <section className="panel-card pot" key={pot.id}>
            <div className="savings">
              <Jar level={Math.min(1, Math.max(0, p.saved / p.target))} />
              <div>
                <h2>{pot.values.title}</h2>
                <p className="big-number">{money(p.saved)}</p>
                <p className="muted">
                  {p.left
                    ? `Faltan ${money(p.left)} de ${money(p.target)}`
                    : `¡Lo lograste! Meta de ${money(p.target)}`}
                </p>
              </div>
            </div>
            {p.weekly !== null && (
              <p>
                Aparta <strong>{money(p.weekly)}</strong> por semana para llegar
                al {shortDate(pot.values.due)}.
              </p>
            )}
            {p.late && <p>La fecha ya pasó. Puedes cambiarla en Editar.</p>}
            {p.eta && (
              <p className="muted">
                A tu ritmo, lo logras en {monthName(p.eta, true)}.
              </p>
            )}
            <div className="actions">
              <button disabled={busy} onClick={() => onSave(pot)}>
                + Ahorrar
              </button>
              <button disabled={busy} onClick={() => onEdit(pot)}>
                Editar
              </button>
            </div>
          </section>
        );
      })}
      {loose > 0 && (
        <p className="muted">
          Tienes {money(loose)} de ahorro sin frasco. Para moverlo, edita ese
          ahorro en Semana y elige uno.
        </p>
      )}
    </>
  );
}
export function MonthNav({
  date,
  onChange,
}: {
  date: string;
  onChange: (date: string) => void;
}) {
  const today = localDate();
  const go = (step: number) => {
    const next = addMonths(`${monthOf(date)}-01`, step);
    onChange(monthOf(next) === monthOf(today) ? today : next);
  };
  return (
    <div className="month-nav">
      <button aria-label="Mes anterior" onClick={() => go(-1)}>
        ‹
      </button>
      <strong aria-live="polite">{monthName(date, true)}</strong>
      <button aria-label="Mes siguiente" onClick={() => go(1)}>
        ›
      </button>
    </div>
  );
}
export function PaymentRow({
  payment,
  busy,
  onToggle,
}: {
  payment: Payment;
  busy: boolean;
  onToggle: (payment: Payment) => void;
}) {
  const { bill, date, paid } = payment;
  const today = localDate();
  return (
    <li className={paid ? "done" : date < today ? "late" : ""}>
      <button
        className="check"
        disabled={busy}
        aria-pressed={!!paid}
        aria-label={`Pagado: ${bill.values.title}, ${shortDate(date)}`}
        onClick={() => {
          if (
            !paid ||
            window.confirm("¿Quitar este pago? También se borra su gasto.")
          )
            onToggle(payment);
        }}
      >
        <span>{paid && <Icon name="check" />}</span>
      </button>
      <span className="check-text">
        <strong>{bill.values.title}</strong>
        <small>
          {paid
            ? `Pagado el ${shortDate(paid.values.date)}`
            : dueText(date, today, shortDate(date))}
        </small>
      </span>
      <strong className="amount">
        {money(cents((paid ?? bill).values.amount))}
      </strong>
    </li>
  );
}
export function BillsPanel({ entries, date, busy, save }: Props) {
  const today = localDate();
  const { items, later } = monthPayments(entries, monthOf(date), today);
  const total = (list: Payment[]) =>
    list.reduce((s, x) => s + cents((x.paid ?? x.bill).values.amount), 0);
  const left = total(items.filter((x) => !x.paid));
  if (!items.length && !later.length)
    return (
      <section className="panel-card">
        <h2>Tus pagos fijos</h2>
        <p className="muted">
          Agrega la renta, el celular o tus suscripciones. Te aviso en Hoy tres
          días antes.
        </p>
      </section>
    );
  return (
    <section className="panel-card">
      <h2>{left ? "Te falta pagar" : "Todo pagado"}</h2>
      <p className="big-number">{money(left)}</p>
      <p className="muted">
        {money(total(items))} en {monthName(date)}
      </p>
      <ul className="check-list payments">
        {items.map((x) => (
          <PaymentRow
            key={`${x.bill.id}-${x.date}`}
            payment={x}
            busy={busy}
            onToggle={(p) => save(togglePayment(entries, p, today))}
          />
        ))}
        {later.map(({ bill, date }) => (
          <li key={bill.id} className="later">
            <span className="check-text">
              <strong>{bill.values.title}</strong>
              <small>Toca el {shortDate(date)}</small>
            </span>
            <strong className="amount">
              {money(cents(bill.values.amount))}
            </strong>
          </li>
        ))}
      </ul>
    </section>
  );
}
export function MonthsPanel({
  entries,
  date,
}: Pick<Props, "entries" | "date">) {
  const today = localDate();
  const { rows, total, before, partial, previous } = compareMonths(
    entries,
    date,
    today,
  );
  const change = total - before;
  const name = monthName(previous);
  return (
    <section className="panel-card">
      <h2>Lo que gastaste</h2>
      <p className="big-number">{money(total)}</p>
      <p className="muted">
        {!before
          ? `Sin gastos en ${name} para comparar.`
          : !change
            ? `Igual que en ${name}.`
            : `${money(Math.abs(change))} ${change > 0 ? "más" : "menos"} que ${partial ? `a estas alturas de ${name}` : `en ${name}`}.`}
      </p>
      {rows.length > 0 &&
        (before ? (
          <>
            <Bars items={rows} format={money} />
            <p className="bars-key">
              <i /> La rayita marca {name}
            </p>
          </>
        ) : (
          <Bars
            items={rows.map(({ name, value }) => ({ name, value }))}
            format={money}
          />
        ))}
    </section>
  );
}
