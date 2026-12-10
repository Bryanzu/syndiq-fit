import { RoutineItem, WorkoutBlock, WorkoutDay, WorkoutExerciseItem } from '@/types/workout';
import type { SessionFeel } from '@/engine/progression';
import { parseSeconds } from '@/engine/sessionTiming';

export type SessionPhase = 'warmup' | 'main' | 'cooldown';

/** A running countdown: timed work (a hold, an interval, a steady effort) or a warm-up/cool-down move */
export interface SessionTimer {
  endsAt: number;
  totalMs: number;
  kind: 'work' | 'routine';
  /** Set while paused: time that was left */
  pausedLeftMs?: number;
}

/** An in-progress (or just-finished) workout. Kept in localStorage so it survives reloads and navigation. */
export interface WorkoutSession {
  programId: string;
  /** Snapshot of the day being trained, so later edits to the program don't change a session mid-way */
  day: WorkoutDay;
  startedAt: number;
  exerciseIndex: number;
  /** Sets completed per exercise, same order as `day.exercises` */
  setsDone: number[];
  rest: { endsAt: number; totalMs: number } | null;
  finishedAt: number | null;
  /** True once the finished session has been written to the workout log */
  logged?: boolean;
  /** Sessions saved before warm-ups existed have no phase: they are all main work */
  phase?: SessionPhase;
  /** Position in the warm-up or cool-down */
  routineIndex?: number;
  timer?: SessionTimer | null;
  /** When resting, start the next timed move by itself when the rest ends (circuits and intervals) */
  autoStart?: boolean;
  /** How the session felt, given on the summary */
  feel?: SessionFeel;
}

const STORAGE_KEY_SESSION = 'syndiq_workout_session';

/** Fired on `window` after a session is written to the workout log, so open pages can refresh. */
export const WORKOUT_LOGGED_EVENT = 'syndiq:workout-logged';

export function loadWorkoutSession(): WorkoutSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY_SESSION);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as WorkoutSession;
    if (!parsed?.day?.exercises?.length || !Array.isArray(parsed.setsDone)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveWorkoutSession(session: WorkoutSession | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (session) localStorage.setItem(STORAGE_KEY_SESSION, JSON.stringify(session));
    else localStorage.removeItem(STORAGE_KEY_SESSION);
  } catch (err) {
    console.error('Failed to save workout session:', err);
  }
}

export function totalSets(session: Pick<WorkoutSession, 'day'>): number {
  return session.day.exercises.reduce((sum, it) => sum + it.sets, 0);
}

export function completedSets(session: Pick<WorkoutSession, 'setsDone'>): number {
  return session.setsDone.reduce((sum, n) => sum + n, 0);
}

export const phaseOf = (session: Pick<WorkoutSession, 'phase'>): SessionPhase => session.phase ?? 'main';

export function routineOf(session: Pick<WorkoutSession, 'day' | 'phase'>): RoutineItem[] {
  const phase = phaseOf(session);
  if (phase === 'warmup') return session.day.warmup ?? [];
  if (phase === 'cooldown') return session.day.cooldown ?? [];
  return [];
}

/** Next exercise that still has sets left, searching forward from `from` and wrapping. -1 if none. */
export function nextIncompleteIndex(session: Pick<WorkoutSession, 'day' | 'setsDone'>, from: number): number {
  const count = session.day.exercises.length;
  for (let step = 1; step <= count; step++) {
    const i = (from + step) % count;
    if ((session.setsDone[i] ?? 0) < session.day.exercises[i].sets) return i;
  }
  return -1;
}

/** The block an exercise belongs to, or a plain straight-sets block for days saved before blocks existed */
export function blockOf(day: WorkoutDay, index: number): WorkoutBlock {
  const id = day.exercises[index]?.block;
  return day.blocks?.find((b) => b.id === id) ?? { id: id ?? 'main', label: '', format: 'straight' };
}

/** Indexes of the exercises in the same block, in order */
export function blockMembers(day: WorkoutDay, index: number): number[] {
  const id = day.exercises[index]?.block;
  if (!id || !day.blocks?.length) return [index];
  return day.exercises.map((x, i) => (x.block === id ? i : -1)).filter((i) => i >= 0);
}

/**
 * Seconds of work for a timed item: its own work time, or a time read from "30s", "45 sec" or
 * "20 min" (both sides for a one-sided hold). Distances ("30-40m") and reps are not timed.
 */
export function workSecondsFor(item: WorkoutExerciseItem): number | null {
  if (item.workSeconds) return item.workSeconds;
  if (/\d\s*m\b/.test(item.reps)) return null;
  const seconds = parseSeconds(item.reps);
  return seconds === null ? null : seconds * (item.exercise.perSide ? 2 : 1);
}

/** Holds, intervals and steady efforts run on a timer; distances and reps are ticked off by hand */
export const isTimedItem = (item: WorkoutExerciseItem) => workSecondsFor(item) !== null;

export interface NextStep {
  /** -1 when every set is done */
  index: number;
  restSeconds: number;
  /** The next move starts by itself after the rest */
  autoStart: boolean;
  /** Text for the rest screen: "Next: round 2", "Next: Push-up" */
  label: string;
}

/**
 * What comes after a set of `index` is done (setsDone already counts it).
 * Straight sets: the same exercise until its sets are done, resting between them.
 * Supersets and circuits: the next move in the block with a short change-over, then the block's
 * rest after each round. Intervals: hard, then easy, for each round.
 */
export function nextStep(day: WorkoutDay, setsDone: number[], index: number): NextStep {
  const item = day.exercises[index];
  const block = blockOf(day, index);
  const members = blockMembers(day, index);
  const round = setsDone[index] ?? 0;
  const timedNext = (i: number) => (block.format === 'circuit' || block.format === 'intervals') && isTimedItem(day.exercises[i]);

  if ((block.format === 'superset' || block.format === 'circuit') && members.length > 1) {
    const pos = members.indexOf(index);
    // Later in this round
    for (const i of members.slice(pos + 1)) {
      if ((setsDone[i] ?? 0) < round && (setsDone[i] ?? 0) < day.exercises[i].sets) {
        const rest = block.format === 'superset' ? 0 : item.restSeconds;
        return { index: i, restSeconds: rest, autoStart: timedNext(i), label: `Next: ${day.exercises[i].exercise.name}` };
      }
    }
    // Next round of this block
    const first = members.find((i) => (setsDone[i] ?? 0) < day.exercises[i].sets);
    if (first !== undefined) {
      return {
        index: first,
        restSeconds: block.restBetweenRounds ?? item.restSeconds,
        autoStart: timedNext(first),
        label: `Next: round ${(setsDone[first] ?? 0) + 1} of ${day.exercises[first].sets}`,
      };
    }
  } else if (round < item.sets) {
    return {
      index,
      restSeconds: item.restSeconds,
      autoStart: block.format === 'intervals' && isTimedItem(item),
      label: block.format === 'intervals' ? `Easy, then round ${round + 1} of ${item.sets}` : `Next: set ${round + 1} of ${item.sets}`,
    };
  }

  // This exercise (or, for a superset or circuit, the whole block) is done: the next one with sets left
  const grouped = block.format === 'superset' || block.format === 'circuit';
  const next = nextIncompleteIndex({ day, setsDone }, grouped ? members[members.length - 1] : index);
  if (next === -1) return { index: -1, restSeconds: 0, autoStart: false, label: '' };
  const blockRest = grouped ? block.restBetweenRounds ?? 60 : item.restSeconds;
  return { index: next, restSeconds: blockRest, autoStart: false, label: `Next: ${day.exercises[next].exercise.name}` };
}

export function formatClock(ms: number): string {
  const totalSeconds = Math.max(0, Math.round(ms / 1000));
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}
