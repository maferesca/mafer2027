import { dayBlocks, validateData } from "../../lib/data.ts";
import type { Data } from "../../lib/data.ts";
export const activityOptions: Record<string, string[]> = {
  Idiomas: [
    "Idiomas · Inglés: escuchar y resumir un audio",
    "Idiomas · Inglés: practicar conversación",
    "Idiomas · Inglés: resolver un ejercicio",
    "Idiomas · Alemán: repasar vocabulario",
    "Idiomas · Alemán: escuchar y repetir frases",
  ],
  Universidad: [
    "Universidad · Revisar un tema del temario",
    "Universidad · Resolver un ejercicio de programación",
    "Universidad · Repasar matemáticas",
    "Universidad · Resumir lo aprendido",
  ],
  Proyecto: [
    "Proyecto · Revisar la versión anterior",
    "Proyecto · Diseñar una pantalla",
    "Proyecto · Programar una mejora pequeña",
    "Proyecto · Probar y anotar errores",
  ],
  Investigación: [
    "Investigación · Leer y resumir una fuente",
    "Investigación · Comparar soluciones existentes",
    "Investigación · Organizar fuentes y preguntas",
  ],
  Ejercicio: [
    "Ejercicio · Caminadora según tolerancia e indicación médica",
    "Ejercicio · Descanso",
  ],
  Descanso: [
    "Descanso · Escuchar música",
    "Descanso · Ver un capítulo",
    "Descanso · Tiempo libre",
  ],
};
export function attachChoices(
  data: Data,
  date: string,
  id: string,
  choices: string[],
): Data {
  const blocks = dayBlocks(data, date);
  if (!blocks.some((b) => b.id === id))
    throw new Error("No se encontró este bloque.");
  return validateData({
    ...data,
    overrides: [
      ...data.overrides.filter((d) => d.date !== date),
      {
        date,
        blocks: blocks.map((b) =>
          b.id === id ? { ...b, choices: [...new Set(choices)] } : b,
        ),
      },
    ],
  });
}
