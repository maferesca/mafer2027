import type { Block } from "../../lib/data.ts";
export function hourlyRows(blocks: Block[], step: 30 | 60) {
  const minutes = (time: string) =>
    Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
  const first = Math.min(
    9 * 60,
    ...blocks.map((b) => Math.floor(minutes(b.time) / 60) * 60),
  );
  const last = Math.max(
    23 * 60,
    ...blocks.map((b) => Math.floor(minutes(b.time) / step) * step),
  );
  return Array.from(
    { length: Math.floor((last - first) / step) + 1 },
    (_, i) => {
      const start = first + i * step;
      const time = `${String(Math.floor(start / 60)).padStart(2, "0")}:${String(start % 60).padStart(2, "0")}`;
      return {
        time,
        blocks: blocks
          .filter(
            (b) => minutes(b.time) >= start && minutes(b.time) < start + step,
          )
          .sort((a, b) => a.time.localeCompare(b.time)),
      };
    },
  );
}
