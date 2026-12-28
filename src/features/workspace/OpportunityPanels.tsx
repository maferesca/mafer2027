import { Icon } from "../../components/Icon";
import { localDate } from "../../lib/data";
import { money, shortDate } from "../../lib/format";
import { daysBetween } from "./finance";
import {
  closingText,
  openOpportunities,
  requirementsOf,
  toggleRequirement,
} from "./opportunities";
import type { Entry } from "./schema";
export const opportunityViews = { tracking: "En curso", results: "Resultados" };
interface Props {
  busy: boolean;
  onChange: (entry: Entry, text?: string) => void;
  onEdit: (entry: Entry) => void;
  onDelete: (entry: Entry) => void;
}
function Card({
  item,
  busy,
  onChange,
  onEdit,
  onDelete,
}: Props & { item: Entry }) {
  const today = localDate();
  const { title, status, due, url, cost, benefits, notes } = item.values;
  const sent = status === "Enviada";
  const late = !sent && !!due && due < today;
  const soon = !sent && !late && !!due && daysBetween(today, due) <= 7;
  const needs = requirementsOf(item);
  const ready = needs.filter((r) => r.ready).length;
  const move = (to: string, text: string) =>
    onChange({ ...item, values: { ...item.values, status: to } }, text);
  return (
    <section className="panel-card project-card" data-item={item.id}>
      <h2>{title}</h2>
      <p className={soon ? "closing" : "muted"}>
        {sent
          ? "Enviada, esperando respuesta"
          : closingText(due, today, due && shortDate(due))}
      </p>
      {!sent && !late && (
        <p className="muted">
          {[
            status,
            needs.length > 0 &&
              `${ready} de ${needs.length} ${needs.length === 1 ? "requisito" : "requisitos"}`,
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
      )}
      {!sent && !late && needs.length > 0 && (
        <ul className="check-list chores">
          {needs.map((r) => (
            <li key={r.text} className={r.ready ? "done" : ""}>
              <button
                className="check"
                disabled={busy}
                aria-pressed={r.ready}
                aria-label={`Listo: ${r.text}`}
                onClick={() => onChange(toggleRequirement(item, r.text))}
              >
                <span>{r.ready && <Icon name="check" />}</span>
              </button>
              <span className="check-text">
                <strong>{r.text}</strong>
              </span>
            </li>
          ))}
        </ul>
      )}
      <div className="actions">
        {sent ? (
          <>
            <button
              disabled={busy}
              onClick={() => move("Aceptada", `¡Te aceptaron en ${title}!`)}
            >
              Me aceptaron
            </button>
            <button
              disabled={busy}
              onClick={() => move("No aceptada", `${title} pasó a Resultados`)}
            >
              No quedé
            </button>
          </>
        ) : (
          <>
            <button
              disabled={busy}
              onClick={() => move("Enviada", `${title}, enviada`)}
            >
              Ya la envié
            </button>
            {late && (
              <button
                disabled={busy}
                onClick={() => move("Cerrada", `${title} pasó a Resultados`)}
              >
                Ya no la hice
              </button>
            )}
          </>
        )}
        {url && (
          <a
            className="button-link"
            href={url}
            target="_blank"
            rel="noreferrer"
          >
            Abrir página
          </a>
        )}
      </div>
      <details>
        <summary>Más detalles</summary>
        {Number(cost) > 0 && (
          <p>
            <strong>Costo: </strong>
            {money(Math.round(Number(cost) * 100))}
          </p>
        )}
        {benefits && (
          <p>
            <strong>Beneficios: </strong>
            {benefits}
          </p>
        )}
        {notes && <p className="notes">{notes}</p>}
        <div className="actions">
          <button disabled={busy} onClick={() => onEdit(item)}>
            Editar
          </button>
          <button disabled={busy} onClick={() => onDelete(item)}>
            Eliminar
          </button>
        </div>
      </details>
    </section>
  );
}
export function OpportunitiesBoard({
  entries,
  ...actions
}: Props & { entries: Entry[] }) {
  const { pending, sent, late } = openOpportunities(entries, localDate());
  const groups: [string, Entry[]][] = [
    ["Por enviar", pending],
    ["Esperando respuesta", sent],
    ["Se pasó la fecha", late],
  ];
  if (!pending.length && !sent.length && !late.length)
    return (
      <section className="panel-card">
        <h2>Nada en curso</h2>
        <p className="muted">
          Agrega una beca, un concurso o un programa con su fecha límite y lo
          que te piden. Los que cierran pronto salen también en Hoy.
        </p>
      </section>
    );
  return groups.map(
    ([name, list]) =>
      list.length > 0 && (
        <section key={name}>
          <h3 className="group-title">{name}</h3>
          {list.map((e) => (
            <Card key={e.id} item={e} {...actions} />
          ))}
        </section>
      ),
  );
}
