import { useEffect, useLayoutEffect, useState } from "react";
export const scenes = ["morning", "day", "sunset", "night"] as const;
export type Scene = (typeof scenes)[number];
export type SceneChoice = Scene | "auto";
const key = "mafer2027-scene";
export function sceneAt(hour: number): Scene {
  if (hour >= 5 && hour < 11) return "morning";
  if (hour >= 11 && hour < 17) return "day";
  if (hour >= 17 && hour < 20) return "sunset";
  return "night";
}
// Solo es una preferencia visual: si el navegador no la guarda, se usa la hora.
function stored(): SceneChoice {
  try {
    const value = localStorage.getItem(key);
    return scenes.find((s) => s === value) ?? "auto";
  } catch {
    return "auto";
  }
}
export function useScene() {
  const [choice, setChoice] = useState<SceneChoice>(stored);
  const [hour, setHour] = useState(() => new Date().getHours());
  useEffect(() => {
    const update = () => setHour(new Date().getHours());
    const timer = window.setInterval(update, 60000);
    document.addEventListener("visibilitychange", update);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);
  const scene = choice === "auto" ? sceneAt(hour) : choice;
  useLayoutEffect(() => {
    document.documentElement.dataset.scene = scene;
    const color = getComputedStyle(document.documentElement)
      .getPropertyValue("--sky-top")
      .trim();
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", color);
  }, [scene]);
  function next() {
    const order: SceneChoice[] = ["auto", ...scenes];
    const value = order[(order.indexOf(choice) + 1) % order.length];
    setChoice(value);
    try {
      localStorage.setItem(key, value);
    } catch {
      // La elección sigue activa hasta cerrar la app.
    }
  }
  return { choice, scene, next };
}
