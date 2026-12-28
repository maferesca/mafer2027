import { shiftDay } from "./cycle.ts";
import type { Entry } from "./schema.ts";
/** Días de espera según las veces seguidas que se supo la palabra. */
const waits = [0, 1, 3, 7, 14, 30];
/** «Aleman» y «alemán » son el mismo idioma. */
export const languageKey = (name: string) =>
  name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
const languageOf = (e: Entry) =>
  e.kind === "word"
    ? e.values.language
    : e.kind === "language" || e.kind === "wordDay"
      ? e.values.title
      : "";
/** Idiomas usados, del más reciente al más antiguo. */
export function languageNames(entries: Entry[]) {
  const names = new Map<string, string>();
  for (const e of [...entries].reverse()) {
    const name = languageOf(e);
    if (name && !names.has(languageKey(name)))
      names.set(languageKey(name), name.trim());
  }
  return [...names.values()];
}
export const wordsOf = (entries: Entry[], language?: string) =>
  entries.filter(
    (e) =>
      e.kind === "word" &&
      (!language || languageKey(e.values.language) === languageKey(language)),
  );
const level = (word: Entry) => Number(word.values.box) || 0;
export const isLearned = (word: Entry) => level(word) >= 4;
/** Palabras que tocan hoy; las nuevas tocan desde que se agregan. */
export const dueWords = (words: Entry[], today: string) =>
  words
    .filter((w) => (w.values.next || "") <= today)
    .sort((a, b) => (a.values.next || "").localeCompare(b.values.next || ""));
export const nextReview = (words: Entry[], today: string) =>
  words
    .map((w) => w.values.next || "")
    .filter((d) => d > today)
    .sort()[0] ?? null;
export function findWord(entries: Entry[], word: string, language: string) {
  // Aquí sí importan los acentos: «schon» y «schön» son distintas.
  const key = word.trim().toLowerCase();
  return wordsOf(entries, language).find(
    (w) => w.values.title.trim().toLowerCase() === key,
  );
}
export const addWord = (
  entries: Entry[],
  title: string,
  meaning: string,
  language: string,
): Entry[] => [
  ...entries,
  {
    id: crypto.randomUUID(),
    kind: "word",
    values: {
      title: title.trim(),
      meaning: meaning.trim(),
      language: language.trim(),
      notes: "",
    },
  },
];
/** Guarda la respuesta y cuenta el repaso del día para la racha. */
export function answerWord(
  entries: Entry[],
  word: Entry,
  known: boolean,
  today: string,
): Entry[] {
  const box = known ? Math.min(waits.length - 1, level(word) + 1) : 0;
  const next = entries.map((e) =>
    e.id === word.id
      ? {
          ...e,
          values: {
            ...e.values,
            box: String(box),
            next: shiftDay(today, waits[box]),
          },
        }
      : e,
  );
  const { language } = word.values;
  const day = next.find(
    (e) =>
      e.kind === "wordDay" &&
      e.values.date === today &&
      languageKey(e.values.title) === languageKey(language),
  );
  if (day)
    return next.map((e) =>
      e === day
        ? {
            ...e,
            values: { ...e.values, count: String(Number(e.values.count) + 1) },
          }
        : e,
    );
  return [
    ...next,
    {
      id: crypto.randomUUID(),
      kind: "wordDay",
      values: { title: language, date: today, count: "1" },
    },
  ];
}
/** Días seguidos con una sesión o un repaso; hoy sigue abierto. */
export function languageStreak(
  entries: Entry[],
  language: string,
  today: string,
) {
  const key = languageKey(language);
  const days = new Set(
    entries
      .filter(
        (e) =>
          (e.kind === "language" || e.kind === "wordDay") &&
          languageKey(e.values.title) === key,
      )
      .map((e) => e.values.date),
  );
  const done = days.has(today);
  let day = done ? today : shiftDay(today, -1);
  let count = 0;
  while (days.has(day)) {
    count++;
    day = shiftDay(day, -1);
  }
  return { count, done };
}
