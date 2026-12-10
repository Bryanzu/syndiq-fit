import type { RoutineItem, WorkoutBlock, WorkoutDay, WorkoutExerciseItem } from '@/types/workout';

/**
 * How a session's time is split, and how long a day really takes.
 * Every session is warm-up + main workout + cool-down, and the three add up to the length chosen.
 */

const WARMUP_MINUTES: Record<number, number> = { 30: 5, 45: 6, 60: 7, 90: 10, 120: 10 };
const COOLDOWN_MINUTES: Record<number, number> = { 30: 5, 45: 5, 60: 7, 90: 8, 120: 10 };

export interface TimeBudget {
  warmup: number;
  main: number;
  cooldown: number;
}

export function timeBudget(duration: number): TimeBudget {
  const warmup = WARMUP_MINUTES[duration] ?? Math.min(10, Math.max(5, Math.round(duration / 9)));
  const cooldown = COOLDOWN_MINUTES[duration] ?? Math.min(10, Math.max(5, Math.round(duration / 10)));
  return { warmup, main: Math.max(10, duration - warmup - cooldown), cooldown };
}

/** Seconds of a time-based prescription: "30s", "45 sec", "20 min", "1:30". Null when it is a rep count. */
export function parseSeconds(dose: string): number | null {
  const s = dose.toLowerCase();
  const range = (re: RegExp) => {
    const m = s.match(re);
    if (!m) return null;
    const a = parseFloat(m[1]);
    const b = m[2] ? parseFloat(m[2]) : a;
    return (a + b) / 2;
  };
  const minutes = range(/(\d+(?:\.\d+)?)(?:\s*-\s*(\d+(?:\.\d+)?))?\s*min/);
  if (minutes !== null) return Math.round(minutes * 60);
  const clock = s.match(/(\d+):(\d{2})/);
  if (clock) return parseInt(clock[1], 10) * 60 + parseInt(clock[2], 10);
  const seconds = range(/(\d+)(?:\s*-\s*(\d+))?\s*(?:s|sec|secs|seconds)\b/);
  if (seconds !== null) return Math.round(seconds);
  // Carries are written in metres ("30-40m"): about a metre a second at a loaded walk
  const metres = range(/(\d+)(?:\s*-\s*(\d+))?\s*m\b/);
  if (metres !== null) return Math.round(metres);
  return null;
}

/** Average reps of "8-12", "10", "10 each side", "100 pumps" (as 10 breaths). Null when it is time-based. */
export function parseReps(dose: string): number | null {
  if (parseSeconds(dose) !== null) return null;
  if (/pumps/i.test(dose)) return 10;
  const m = dose.match(/(\d+)(?:\s*-\s*(\d+))?/);
  if (!m) return null;
  const a = parseInt(m[1], 10);
  const b = m[2] ? parseInt(m[2], 10) : a;
  return (a + b) / 2;
}

/** About 3 seconds a rep: 2 down, 1 up */
const SECONDS_PER_REP = 3;

/** Working seconds of one set of an item */
export function workSecondsOf(item: Pick<WorkoutExerciseItem, 'reps' | 'workSeconds' | 'exercise'>): number {
  // Timed work in circuits is the whole interval, both sides included
  if (item.workSeconds) return item.workSeconds;
  const sides = item.exercise.perSide ? 2 : 1;
  const timed = parseSeconds(item.reps);
  if (timed !== null) return timed * sides;
  const reps = parseReps(item.reps) ?? 10;
  return Math.round(reps * SECONDS_PER_REP * sides);
}

/** Walking to the station, loading, warm-up sets for the first big lift */
const setupSeconds = (item: WorkoutExerciseItem) => ((item.exercise.tier ?? 3) === 1 ? 150 : 75);
const SUPERSET_TRANSITION = 15;

/** Blocks of a day in order. Days saved before blocks existed count as one straight block. */
export function dayBlocks(day: Pick<WorkoutDay, 'blocks' | 'exercises'>): { block: WorkoutBlock; items: WorkoutExerciseItem[] }[] {
  const blocks = day.blocks && day.blocks.length > 0 ? day.blocks : [{ id: 'main', label: 'Main workout', format: 'straight' as const }];
  const fallbackId = blocks[0].id;
  return blocks
    .map((block) => ({ block, items: day.exercises.filter((item) => (item.block ?? fallbackId) === block.id) }))
    .filter((b) => b.items.length > 0);
}

export function estimateBlockSeconds(block: WorkoutBlock, items: WorkoutExerciseItem[]): number {
  switch (block.format) {
    case 'superset': {
      const rounds = block.rounds ?? Math.max(...items.map((i) => i.sets));
      const work = items.reduce((s, i) => s + workSecondsOf(i), 0) + SUPERSET_TRANSITION * (items.length - 1);
      const rest = block.restBetweenRounds ?? Math.max(...items.map((i) => i.restSeconds));
      return rounds * (work + rest) + items.length * 60;
    }
    case 'circuit': {
      const rounds = block.rounds ?? Math.max(...items.map((i) => i.sets));
      const perRound = items.reduce((s, i) => s + workSecondsOf(i) + i.restSeconds, 0) - (items[items.length - 1]?.restSeconds ?? 0);
      const between = block.restBetweenRounds ?? 60;
      return rounds * perRound + Math.max(0, rounds - 1) * between + 60;
    }
    case 'intervals':
      return items.reduce((s, i) => s + i.sets * (workSecondsOf(i) + i.restSeconds), 0);
    case 'steady':
      return items.reduce((s, i) => s + i.sets * workSecondsOf(i), 0);
    case 'straight':
    default:
      return items.reduce((s, i) => s + i.sets * (workSecondsOf(i) + i.restSeconds) + setupSeconds(i), 0);
  }
}

export function estimateMainSeconds(day: Pick<WorkoutDay, 'blocks' | 'exercises'>): number {
  return dayBlocks(day).reduce((s, { block, items }) => s + estimateBlockSeconds(block, items), 0);
}

export const routineSeconds = (items: RoutineItem[] | undefined) => (items ?? []).reduce((s, i) => s + i.seconds, 0);

/** Whole session in minutes: warm-up, main workout and cool-down */
export function estimateDayMinutes(day: Pick<WorkoutDay, 'blocks' | 'exercises' | 'warmup' | 'cooldown'>): number {
  const seconds = routineSeconds(day.warmup) + estimateMainSeconds(day) + routineSeconds(day.cooldown);
  return Math.max(5, Math.round(seconds / 60));
}

/** "45s", "1 min", "2 min 30s" */
export function formatSeconds(total: number): string {
  if (total < 60) return `${total}s`;
  const m = Math.floor(total / 60);
  const s = total % 60;
  return s ? `${m} min ${s}s` : `${m} min`;
}
