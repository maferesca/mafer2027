import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Target } from "./move";
export interface Dragging {
  id: string;
  title: string;
  target: Target | null;
  /** El dedo está sobre la tira de días. */
  onStrip: boolean;
}
const same = (a: Target | null, b: Target | null) =>
  JSON.stringify(a) === JSON.stringify(b);
/** `data-id` admite intercambio; `data-item` solo se puede arrastrar. */
const rowOf = (id: string) =>
  document.querySelector(
    `[data-id="${CSS.escape(id)}"], [data-item="${CSS.escape(id)}"]`,
  );
/** Lo que hay bajo el dedo; `undefined` si es solo el espacio entre filas. */
function targetAt(x: number, y: number, id: string): Target | null | undefined {
  const node = document.elementFromPoint(x, y);
  const drop = node?.closest<HTMLElement>("[data-day], [data-id], [data-time]");
  if (!drop) return node?.closest(".hour-grid") ? undefined : null;
  const { day, id: other, time } = drop.dataset;
  if (day) return { date: day };
  if (other) return other === id ? null : { swap: other };
  return { time: time! };
}
/** Arrastre con dedo o ratón desde el asa de una actividad. */
export function useDrag(
  onDrop: (id: string, title: string, target: Target) => void,
) {
  const [dragging, setDragging] = useState<Dragging | null>(null);
  const ghost = useRef<HTMLDivElement>(null);
  const point = useRef({ x: 0, y: 0 });
  const anchor = useRef<{ id: string; top: number } | null>(null);
  const stop = useRef<() => void>(() => {});
  useEffect(() => () => stop.current(), []);
  function place() {
    if (ghost.current)
      ghost.current.style.transform = `translateY(${point.current.y}px) translateY(-50%)`;
  }
  // Al abrirse las horas libres, la actividad se queda bajo el dedo.
  useLayoutEffect(() => {
    place();
    const from = anchor.current;
    if (!from || dragging?.id !== from.id) return;
    anchor.current = null;
    const row = rowOf(from.id);
    if (row) window.scrollBy(0, row.getBoundingClientRect().top - from.top);
  }, [dragging]);
  function start(e: React.PointerEvent, id: string, title: string) {
    if (e.button !== 0 || !e.isPrimary) return;
    stop.current();
    const pointer = e.pointerId;
    const origin = e.clientY;
    const originX = e.clientX;
    let frame = 0;
    let target: Target | null = null;
    let onStrip = false;
    const update = () => {
      place();
      const next = targetAt(point.current.x, point.current.y, id);
      const strip = !!document
        .elementFromPoint(point.current.x, point.current.y)
        ?.closest(".date-strip");
      if (next === undefined || (same(next, target) && strip === onStrip))
        return;
      target = next;
      onStrip = strip;
      setDragging({ id, title, target, onStrip });
    };
    // Cerca de los bordes la página avanza sola.
    const tick = () => {
      const { y } = point.current;
      const strip = document
        .querySelector(".date-strip")
        ?.getBoundingClientRect();
      // Solo sube cuando los días ya están fijos arriba.
      const top = strip && strip.top <= 1 ? strip.bottom : -100;
      const bottom =
        document.querySelector(".bottom-nav")?.getBoundingClientRect().top ??
        window.innerHeight;
      const speed =
        y > bottom - 70
          ? Math.min(10, (y - bottom + 70) / 8)
          : y > top && y < top + 44
            ? -(top + 44 - y) / 7
            : 0;
      if (speed) {
        window.scrollBy(0, speed);
        update();
      }
      frame = requestAnimationFrame(tick);
    };
    const move = (event: PointerEvent) => {
      if (event.pointerId !== pointer) return;
      point.current = { x: event.clientX, y: event.clientY };
      if (!frame) {
        if (Math.hypot(event.clientX - originX, event.clientY - origin) < 5)
          return;
        const row = rowOf(id);
        if (row) anchor.current = { id, top: row.getBoundingClientRect().top };
        setDragging({ id, title, target, onStrip });
        frame = requestAnimationFrame(tick);
        return;
      }
      update();
    };
    const finish = () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cancel);
      window.removeEventListener("keydown", escape);
      stop.current = () => {};
      setDragging(null);
    };
    const up = (event: PointerEvent) => {
      if (event.pointerId !== pointer) return;
      finish();
      if (target) onDrop(id, title, target);
    };
    const cancel = (event: PointerEvent) => {
      if (event.pointerId === pointer) finish();
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") finish();
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", cancel);
    window.addEventListener("keydown", escape);
    stop.current = finish;
  }
  return { dragging, ghost, start };
}
