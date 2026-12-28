import { putHabitRecord } from "../../lib/data.ts";
import type { Data } from "../../lib/data.ts";
import { exerciseHabit } from "../habits/areas.ts";
import type { Entry } from "./schema.ts";
export const workoutsOn = (entries: Entry[], date: string) =>
  entries.filter((e) => e.kind === "workoutDone" && e.values.date === date);
/** Marca una rutina y, si hay un hábito de ejercicio, lo marca también. */
export function toggleWorkout(
  data: Data,
  workout: Entry,
  date: string,
  today: string,
): Data {
  const done = workoutsOn(data.entries, date);
  const own = done.find((e) => e.values.workout === workout.id);
  const next: Data = {
    ...data,
    entries: own
      ? data.entries.filter((e) => e !== own)
      : [
          ...data.entries,
          {
            id: crypto.randomUUID(),
            kind: "workoutDone",
            values: {
              title: workout.values.title,
              workout: workout.id,
              date,
              notes: "",
            },
          },
        ],
  };
  const habit = exerciseHabit(data, date);
  if (!habit || (own && done.length > 1)) return next;
  const record = data.habitRecords.find(
    (r) => r.habitId === habit.id && r.date === date,
  );
  return putHabitRecord(
    next,
    {
      habitId: habit.id,
      date,
      value: own ? 0 : 1,
      paused: record?.paused ?? false,
    },
    today,
  );
}
