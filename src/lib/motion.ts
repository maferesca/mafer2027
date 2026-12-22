import { flushSync } from "react-dom";
let active: ViewTransition | null = null;
let sequence = 0;
// Native snapshots keep a single interactive DOM; unsupported browsers switch normally.
export function transition(update: () => void, kind: "page" | "area" = "page") {
  const token = ++sequence;
  active?.skipTransition();
  if (
    window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
    !document.startViewTransition
  ) {
    active = null;
    delete document.documentElement.dataset.motion;
    update();
    return;
  }
  document.documentElement.dataset.motion = kind;
  const next = document.startViewTransition(() => {
    if (token === sequence) flushSync(update);
  });
  active = next;
  void next.ready.catch(() => {});
  void next.finished
    .catch(() => {})
    .finally(() => {
      if (active === next) {
        active = null;
        delete document.documentElement.dataset.motion;
      }
    });
}
