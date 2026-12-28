import { flushSync } from "react-dom";
let active: ViewTransition | null = null;
let sequence = 0;
const visible = (node: HTMLElement) => {
  const rect = node.getBoundingClientRect();
  return rect.bottom > 0 && rect.top < window.innerHeight;
};
/** Lado por el que entra la siguiente pantalla: 1 derecha, -1 izquierda. */
export function slide(direction: number) {
  document.documentElement.style.setProperty("--slide", `${direction * 36}px`);
}
export function transition(update: () => void, kind: "page" | "area" = "page") {
  const token = ++sequence;
  active?.skipTransition();
  document
    .querySelectorAll<HTMLElement>("[data-motion-title]")
    .forEach((node) => {
      node.style.viewTransitionName = "";
      delete node.dataset.motionTitle;
    });
  if (
    window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
    !document.startViewTransition
  ) {
    active = null;
    update();
    return;
  }
  // Capture the viewport, not the full height of a long agenda or form.
  const source =
    kind === "area"
      ? document.querySelector<HTMLElement>(".shared-area-title")
      : null;
  const title = source && visible(source) ? source.textContent?.trim() : null;
  if (source && title) {
    source.style.viewTransitionName = "area-title";
    source.dataset.motionTitle = "";
  }
  const next = document.startViewTransition(() => {
    if (token !== sequence) return;
    flushSync(update);
    const destination =
      document.querySelector<HTMLElement>(".shared-area-title");
    // Only move the same visible title; unrelated headings simply crossfade.
    if (
      destination &&
      title &&
      destination.textContent?.trim() === title &&
      visible(destination)
    ) {
      destination.style.viewTransitionName = "area-title";
      destination.dataset.motionTitle = "";
    } else if (destination) {
      destination.style.viewTransitionName = "";
      delete destination.dataset.motionTitle;
    }
  });
  active = next;
  void next.ready.catch(() => {});
  void next.finished
    .catch(() => {})
    .finally(() => {
      if (active === next) {
        active = null;
        document
          .querySelectorAll<HTMLElement>("[data-motion-title]")
          .forEach((node) => {
            node.style.viewTransitionName = "";
            delete node.dataset.motionTitle;
          });
      }
    });
}
