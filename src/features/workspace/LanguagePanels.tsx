import { useRef, useState } from "react";
import { Icon } from "../../components/Icon";
import { localDate } from "../../lib/data";
import { shortDate } from "../../lib/format";
import type { Entry } from "./schema";
import {
  addWord,
  answerWord,
  dueWords,
  findWord,
  isLearned,
  languageKey,
  languageNames,
  languageStreak,
  nextReview,
  wordsOf,
} from "./words";
export const languageViews = { practice: "Práctica", words: "Palabras" };
const wordCount = (n: number) => `${n} ${n === 1 ? "palabra" : "palabras"}`;
export function StreakPanel({
  entries,
  onReview,
}: {
  entries: Entry[];
  onReview: () => void;
}) {
  const today = localDate();
  const names = languageNames(entries);
  const due = dueWords(wordsOf(entries), today).length;
  if (!names.length) return null;
  return (
    <section className="panel-card">
      <h2>Tu racha</h2>
      <ul className="streak-list">
        {names.map((name) => {
          const { count, done } = languageStreak(entries, name, today);
          return (
            <li key={languageKey(name)}>
              <span>
                {name}
                <small>
                  {done
                    ? "Hoy ya practicaste"
                    : count
                      ? "Practica hoy para seguirla"
                      : "Empieza hoy"}
                </small>
              </span>
              <strong>
                <Icon name="flame" /> {count} {count === 1 ? "día" : "días"}
              </strong>
            </li>
          );
        })}
      </ul>
      {due > 0 && (
        <div className="actions">
          <button onClick={onReview}>Repasar {wordCount(due)}</button>
        </div>
      )}
    </section>
  );
}
export function WordsPanel({
  entries,
  busy,
  onSave,
}: {
  entries: Entry[];
  busy: boolean;
  onSave: (entries: Entry[]) => Promise<boolean>;
}) {
  const today = localDate();
  const names = languageNames(entries);
  const options = names.length ? names : ["Inglés", "Alemán"];
  // Abre en un idioma con palabras pendientes, si lo hay.
  const [choice, setChoice] = useState(
    () =>
      names.find((n) => dueWords(wordsOf(entries, n), today).length) ??
      options[0],
  );
  const language =
    options.find((n) => languageKey(n) === languageKey(choice)) ?? choice;
  const [flipped, setFlipped] = useState("");
  // Las falladas hoy vuelven al final de la fila.
  const [failed, setFailed] = useState<string[]>([]);
  const [word, setWord] = useState("");
  const [meaning, setMeaning] = useState("");
  const [message, setMessage] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const words = wordsOf(entries, language);
  const queue = dueWords(words, today).sort(
    (a, b) => failed.indexOf(a.id) - failed.indexOf(b.id),
  );
  const card = queue[0];
  const open = !!card && flipped === card.id;
  const later = nextReview(words, today);
  const learned = words.filter(isLearned).length;
  async function answer(known: boolean) {
    if (!(await onSave(answerWord(entries, card, known, today)))) return;
    setFlipped("");
    setFailed((list) => [
      ...list.filter((id) => id !== card.id),
      ...(known ? [] : [card.id]),
    ]);
  }
  async function add(event: React.FormEvent) {
    event.preventDefault();
    if (!word.trim() || !meaning.trim()) return;
    const same = findWord(entries, word, language);
    if (same) {
      setMessage(`Ya tienes «${same.values.title}»: ${same.values.meaning}.`);
      return;
    }
    if (!(await onSave(addWord(entries, word, meaning, language)))) return;
    setMessage(`«${word.trim()}» agregada.`);
    setWord("");
    setMeaning("");
    input.current?.focus();
  }
  function other() {
    const name = window.prompt("¿Qué idioma?")?.trim().slice(0, 60);
    if (name) setChoice(name);
  }
  return (
    <>
      <div className="quick-picks language-picks" aria-label="Idioma">
        {[...new Set([...options, language])].map((name) => (
          <button
            key={name}
            aria-pressed={name === language}
            onClick={() => {
              setChoice(name);
              setFlipped("");
              setMessage("");
            }}
          >
            {name}
          </button>
        ))}
        <button onClick={other}>+ Otro</button>
      </div>
      <section className="panel-card">
        <h2>
          {card
            ? `Te ${queue.length === 1 ? "toca" : "tocan"} ${queue.length}`
            : words.length
              ? "¡Listo por hoy!"
              : `Tus palabras en ${language}`}
        </h2>
        {card ? (
          <>
            <button
              className={`flash ${open ? "open" : ""}`}
              aria-expanded={open}
              onClick={() => setFlipped(open ? "" : card.id)}
            >
              <strong>{card.values.title}</strong>
              <span aria-live="polite">
                {open ? card.values.meaning : "Toca para ver qué significa"}
              </span>
              {open && card.values.notes && <small>{card.values.notes}</small>}
            </button>
            {open && (
              <div className="pair flash-answers">
                <button disabled={busy} onClick={() => void answer(false)}>
                  No me la supe
                </button>
                <button disabled={busy} onClick={() => void answer(true)}>
                  Me la supe
                </button>
              </div>
            )}
          </>
        ) : (
          <p className="muted">
            {later
              ? `El siguiente repaso es el ${shortDate(later)}.`
              : "Agrega la primera aquí abajo y empieza a repasar."}
          </p>
        )}
        {words.length > 0 && (
          <p className="muted">
            {wordCount(words.length)}
            {learned > 0 &&
              ` · ${learned} bien aprendida${learned === 1 ? "" : "s"}`}
          </p>
        )}
      </section>
      <form className="panel-card word-form" onSubmit={(e) => void add(e)}>
        <h2>Agregar palabra</h2>
        <label>
          Palabra en {language}
          <input
            ref={input}
            value={word}
            maxLength={200}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            onChange={(e) => setWord(e.target.value)}
          />
        </label>
        <label>
          Qué significa
          <input
            value={meaning}
            maxLength={500}
            autoCapitalize="none"
            onChange={(e) => setMeaning(e.target.value)}
          />
        </label>
        <button
          className="primary"
          disabled={busy || !word.trim() || !meaning.trim()}
        >
          Agregar
        </button>
        <p role="status">{message}</p>
      </form>
    </>
  );
}
