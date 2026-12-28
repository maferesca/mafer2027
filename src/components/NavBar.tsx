import { useEffect, useRef, useState } from "react";
import { Icon } from "./Icon";
import type { IconName } from "./Icon";
/** Barra inferior: la burbuja se desliza al tocar o al arrastrar el dedo. */
export function NavBar<T extends string>({
  tabs,
  current,
  onChange,
}: {
  tabs: readonly { name: T; icon: IconName }[];
  current: T;
  onChange: (tab: T) => void;
}) {
  const index = tabs.findIndex((t) => t.name === current);
  // Posición de la burbuja mientras se arrastra o se abre otra pestaña.
  const [at, setAt] = useState<number | null>(null);
  const [held, setHeld] = useState(false);
  const from = useRef<number | null>(null);
  const moved = useRef(false);
  useEffect(() => setAt(null), [current]);
  const position = at ?? index;
  const near = Math.round(position);
  function go(i: number) {
    setAt(i === index ? null : i);
    onChange(tabs[i].name);
  }
  function release(cancelled: boolean) {
    from.current = null;
    if (!moved.current) return;
    setHeld(false);
    if (cancelled || near === index) setAt(null);
    else go(near);
  }
  return (
    <nav
      className={held ? "bottom-nav held" : "bottom-nav"}
      aria-label="Navegación principal"
      onPointerDown={(e) => {
        moved.current = false;
        from.current = e.isPrimary && e.button === 0 ? e.clientX : null;
      }}
      onPointerMove={(e) => {
        if (from.current === null) return;
        if (!moved.current) {
          if (Math.abs(e.clientX - from.current) < 8) return;
          moved.current = true;
          setHeld(true);
          e.currentTarget.setPointerCapture(e.pointerId);
        }
        const box = e.currentTarget.getBoundingClientRect();
        const width = (box.width - 16) / tabs.length;
        setAt(
          Math.max(
            0,
            Math.min(tabs.length - 1, (e.clientX - box.left - 8) / width - 0.5),
          ),
        );
      }}
      onPointerUp={() => release(false)}
      onPointerCancel={() => release(true)}
      onClickCapture={(e) => {
        // El toque que termina un arrastre no abre además otra pestaña.
        if (moved.current && e.detail) e.stopPropagation();
        moved.current = false;
      }}
    >
      <span
        className="nav-bubble"
        style={{
          width: `calc((100% - 16px) / ${tabs.length})`,
          transform: `translateX(${position * 100}%)`,
        }}
      />
      {tabs.map((t, i) => (
        <button
          key={t.name}
          className={near === i ? "near" : ""}
          aria-current={i === index ? "page" : undefined}
          onClick={() => go(i)}
        >
          <Icon name={t.icon} />
          {t.name}
        </button>
      ))}
    </nav>
  );
}
