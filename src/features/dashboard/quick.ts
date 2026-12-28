import { localDate, putPlan, validateData } from "../../lib/data.ts";
import type { Data } from "../../lib/data.ts";
export interface Quick {
  title: string;
  date: string;
  time: string;
}
const weekdays = [
  "domingo",
  "lunes",
  "martes",
  "miercoles",
  "jueves",
  "viernes",
  "sabado",
];
const months = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "septiembre",
  "octubre",
  "noviembre",
  "diciembre",
];
// Quita acentos sin cambiar la longitud, para poder recortar el texto original.
const plain = (text: string) =>
  [...text]
    .map((c) => {
      const base = c.normalize("NFD")[0].toLowerCase();
      return base.length === c.length ? base : c;
    })
    .join("");
function shift(date: string, days: number) {
  const d = new Date(`${date}T12:00:00`);
  d.setDate(d.getDate() + days);
  return localDate(d);
}
function calendarDate(
  day: number,
  month: number,
  year: number | null,
  today: string,
): string | null {
  const build = (y: number) => {
    const d = new Date(y, month - 1, day, 12);
    return d.getMonth() === month - 1 && d.getDate() === day
      ? localDate(d)
      : null;
  };
  if (year) return build(year);
  const current = Number(today.slice(0, 4));
  const value = build(current);
  return value && value >= today ? value : build(current + 1);
}
/** Interpreta frases como "dentista martes 4pm". Sin fecha usa la consultada. */
export function parseQuick(
  input: string,
  fallback: string,
  today = localDate(),
): Quick | null {
  let original = input.normalize("NFC").replace(/\s+/g, " ").trim();
  let text = plain(original);
  let time = "";
  let date = "";
  function take(
    pattern: RegExp,
    read: (match: RegExpMatchArray) => boolean,
  ): boolean {
    const match = text.match(pattern);
    if (!match || !read(match)) return false;
    const end = match.index! + match[0].length;
    original = `${original.slice(0, match.index)} ${original.slice(end)}`;
    text = `${text.slice(0, match.index)} ${text.slice(end)}`;
    return true;
  }
  function setTime(h: string, m: string | undefined, part = "") {
    let hour = Number(h);
    const minute = Number(m ?? 0);
    if (hour > 23 || minute > 59) return false;
    if (/^p|tarde|noche/.test(part)) {
      if (hour === 0) return false;
      if (hour < 12) hour += 12;
      else if (hour === 12 && part === "noche") hour = 0;
    } else if (/^a|manana/.test(part)) {
      if (hour === 0 || hour > 12) return false;
      if (hour === 12) hour = 0;
    } else if (part === "guess" && hour >= 1 && hour <= 7) hour += 12;
    time = `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
    return true;
  }
  const at = "(?:\\ba las? )?";
  void (
    take(
      new RegExp(
        `${at}\\b(\\d{1,2})(?::(\\d{2}))? (?:de|en|por) la (manana|tarde|noche)\\b`,
      ),
      (m) => setTime(m[1], m[2], m[3]),
    ) ||
    take(
      new RegExp(`${at}\\b(\\d{1,2})(?::(\\d{2}))? ?([ap])\\.? ?m\\b\\.?`),
      (m) => setTime(m[1], m[2], m[3]),
    ) ||
    take(new RegExp(`${at}\\b(\\d{1,2}):(\\d{2})(?: ?h(?:rs?)?)?\\b`), (m) =>
      setTime(m[1], m[2]),
    ) ||
    take(/\ba las? (\d{1,2})\b/, (m) => setTime(m[1], undefined, "guess")) ||
    take(/\b(?:al? )?medio ?dia\b/, () => setTime("12", "00"))
  );
  const lead = "(?:\\b(?:para )?(?:el |este )?)?";
  void (
    take(
      new RegExp(
        `${lead}(?:(?:${weekdays.join("|")}),? )?\\b(\\d{1,2}) de (${months.join("|")})(?: (?:de |del )?(\\d{4}))?\\b`,
      ),
      (m) => {
        date =
          calendarDate(
            Number(m[1]),
            months.indexOf(m[2]) + 1,
            m[3] ? Number(m[3]) : null,
            today,
          ) ?? "";
        return !!date;
      },
    ) ||
    take(
      new RegExp(`${lead}\\b(\\d{1,2})/(\\d{1,2})(?:/(\\d{4}))?\\b`),
      (m) => {
        date =
          calendarDate(
            Number(m[1]),
            Number(m[2]),
            m[3] ? Number(m[3]) : null,
            today,
          ) ?? "";
        return !!date;
      },
    ) ||
    take(/\b(?:para )?pasado manana\b/, () => {
      date = shift(today, 2);
      return true;
    }) ||
    take(/\b(?:para )?hoy\b/, () => {
      date = today;
      return true;
    }) ||
    take(new RegExp(`${lead}\\b(${weekdays.join("|")})\\b`), (m) => {
      const day = new Date(`${today}T12:00:00`).getDay();
      date = shift(today, (weekdays.indexOf(m[1]) - day + 7) % 7);
      return true;
    }) ||
    // "en la mañana" describe el momento del día, no la fecha.
    take(/(^|\s)((?:la )?)(?:para )?manana\b/, (m) => {
      if (m[2]) return false;
      date = shift(today, 1);
      return true;
    })
  );
  const title = original
    .replace(/\s+/g, " ")
    .replace(/^[\s,.-]+|[\s,-]+$/g, "")
    .slice(0, 120)
    .trim();
  if (!title) return null;
  return {
    title: title[0].toLocaleUpperCase("es") + title.slice(1),
    date: date || fallback,
    time,
  };
}
/** Con hora es un evento de la agenda; sin hora, un pendiente. */
export function addQuick(data: Data, quick: Quick): Data {
  if (quick.time)
    return validateData({
      ...data,
      entries: [
        ...data.entries,
        {
          id: crypto.randomUUID(),
          kind: "event",
          values: {
            title: quick.title,
            date: quick.date,
            time: quick.time,
            place: "",
            notes: "",
          },
        },
      ],
    });
  return putPlan(data, {
    id: crypto.randomUUID(),
    kind: "task",
    title: quick.title,
    notes: "",
    goalId: null,
    priority: "normal",
    due: quick.date,
    status: "todo",
  });
}
