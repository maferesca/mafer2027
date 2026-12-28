import { useEffect, useState } from "react";
import type { Ref } from "react";
import { Icon } from "./Icon";
import type { Data } from "../lib/data";
/** Asa para arrastrar; con teclado se usan las flechas. */
export function Grip({
  title,
  disabled,
  onStart,
  onKey,
}: {
  title: string;
  disabled: boolean;
  onStart: (e: React.PointerEvent) => void;
  onKey: (e: React.KeyboardEvent) => void;
}) {
  return (
    <button
      type="button"
      className="grip"
      aria-label={`Mover ${title}. Arrastra, o usa las flechas del teclado`}
      disabled={disabled}
      onPointerDown={onStart}
      onKeyDown={onKey}
    >
      <Icon name="grip" />
    </button>
  );
}
/** Etiqueta que sigue al dedo; baja cuando está sobre la tira de días. */
export function DragGhost({
  ref,
  title,
  below,
  children,
}: {
  ref: Ref<HTMLDivElement>;
  title: string;
  below: boolean;
  children: string;
}) {
  return (
    <div
      className={below ? "drag-ghost below" : "drag-ghost"}
      ref={ref}
      aria-hidden="true"
    >
      <strong>{title}</strong>
      <small>{children}</small>
    </div>
  );
}
export interface Undo {
  text: string;
  before: Data;
}
/** El último movimiento, disponible unos segundos para revertirlo. */
export function useUndo() {
  const [undo, setUndo] = useState<Undo | null>(null);
  useEffect(() => {
    if (!undo) return;
    const timer = window.setTimeout(() => setUndo(null), 8000);
    return () => clearTimeout(timer);
  }, [undo]);
  return [undo, setUndo] as const;
}
export function UndoBar({
  undo,
  busy,
  onUndo,
}: {
  undo: Undo;
  busy: boolean;
  onUndo: (before: Data) => void;
}) {
  return (
    <div className="undo-bar" role="status">
      <span>{undo.text}</span>
      <button disabled={busy} onClick={() => onUndo(undo.before)}>
        Deshacer
      </button>
    </div>
  );
}
