import type { DifficultyLevel, ProgressionPlan, WorkoutDay, WorkoutExerciseItem, WorkoutStyle } from '@/types/workout';
import { estimateDayMinutes, dayBlocks } from './sessionTiming';

/**
 * Progression in four-week cycles. Sessions get harder by working more densely, not longer:
 * the session still fits the time chosen. Week 4 is lighter so the body can catch up.
 *
 * Week 1  learn the moves at the given numbers
 * Week 2  timed work +5s, rest -5s; lifts aim for the top of the rep range
 * Week 3  timed work +10s, rest -10s; add a little weight to the main lifts
 * Week 4  deload: one set or round fewer, easier effort
 *
 * How the last session felt moves this a step: too hard eases off, too easy pushes on.
 */

export type SessionFeel = 'easy' | 'right' | 'hard';
export type CycleWeek = 1 | 2 | 3 | 4;

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

/** Week of the four-week cycle, counted from when the program was made */
export function weekOfCycle(createdAt: string | undefined, now: Date = new Date()): CycleWeek {
  const start = createdAt ? Date.parse(createdAt) : NaN;
  if (!Number.isFinite(start)) return 1;
  const weeks = Math.max(0, Math.floor((now.getTime() - start) / WEEK_MS));
  return ((weeks % 4) + 1) as CycleWeek;
}

/** Overall week number since the program started (1, 2, 3...) */
export function weekNumber(createdAt: string | undefined, now: Date = new Date()): number {
  const start = createdAt ? Date.parse(createdAt) : NaN;
  if (!Number.isFinite(start)) return 1;
  return Math.max(0, Math.floor((now.getTime() - start) / WEEK_MS)) + 1;
}

/** The step of the cycle to train at: the week, moved by how the last session felt */
export function effectiveStep(week: CycleWeek, feel?: SessionFeel): CycleWeek {
  if (week === 4) return 4;
  if (feel === 'hard') return Math.max(1, week - 1) as CycleWeek;
  if (feel === 'easy') return Math.min(3, week + 1) as CycleWeek;
  return week;
}

const WEEK_NOTES: Record<CycleWeek, string> = {
  1: 'Week 1: learn the moves. Finish every set with 2 or 3 reps in the tank.',
  2: 'Week 2: aim for the top of each rep range before adding weight.',
  3: 'Week 3: add a little weight to the main lifts while your form stays the same.',
  4: 'Week 4 is lighter: fewer sets and an easier effort so you recover and come back stronger.',
};

/**
 * The day as it should be trained this week. Timed work gets denser over the cycle, lifts get
 * coaching notes, and the deload week drops a set or round. Rest never drops below 10 seconds.
 * A step-down after a hard session also takes an accessory set off.
 */
export function progressDay(day: WorkoutDay, week: CycleWeek, feel?: SessionFeel): WorkoutDay {
  const step = effectiveStep(week, feel);
  const easedOff = feel === 'hard';
  if (step === 1 && !easedOff) return day;

  const shift = step === 2 ? 5 : step === 3 ? 10 : 0;
  const blocks = (day.blocks ?? []).map((b) => ({ ...b }));
  const blockOf = new Map(blocks.map((b) => [b.id, b]));

  const exercises: WorkoutExerciseItem[] = day.exercises.map((item, index) => {
    const next = { ...item };
    const block = blockOf.get(item.block ?? '');
    const format = block?.format ?? 'straight';

    if (format === 'circuit' || format === 'intervals') {
      // Same interval length, more of it working
      if (item.workSeconds && shift && /^\d+s/.test(item.reps)) {
        const move = Math.min(shift, Math.max(0, item.restSeconds - 10));
        next.workSeconds = item.workSeconds + move;
        next.restSeconds = item.restSeconds - move;
        next.reps = item.reps.replace(/^\d+s/, `${next.workSeconds}s`);
      }
      if (step === 4) next.sets = Math.max(2, item.sets - 1);
    } else if (format === 'superset' || format === 'straight') {
      if (step === 4) next.sets = Math.max(2, item.sets - 1);
      else if (easedOff && index > 0 && (item.exercise.tier ?? 3) >= 2) next.sets = Math.max(2, item.sets - 1);
      if (index === 0 || (item.exercise.tier ?? 3) === 1) {
        next.intensityNote = WEEK_NOTES[step];
      }
    }
    return next;
  });

  for (const b of blocks) {
    if (b.rounds && (b.format === 'circuit' || b.format === 'superset' || b.format === 'intervals')) {
      const member = exercises.find((x) => x.block === b.id);
      if (member) b.rounds = member.sets;
    }
  }

  const next: WorkoutDay = { ...day, exercises, blocks: blocks.length ? blocks : day.blocks };
  return { ...next, estimatedDuration: estimateDayMinutes(next) };
}

/** The cycle as text, for the plan page */
export function buildProgressionPlan(styles: WorkoutStyle[], level: DifficultyLevel): ProgressionPlan {
  const timed = styles.some((s) => s === 'hiit' || s === 'functional' || s === 'cardio' || s === 'low_impact');
  const lifts = styles.some((s) => s === 'strength' || s === 'full_body' || s === 'functional');
  const weeks = [
    'Week 1: learn the moves at the numbers shown.',
    [lifts && 'Week 2: reach the top of each rep range', timed && 'timed work gets 5 seconds longer, rest 5 shorter']
      .filter(Boolean)
      .join('; ') + '.',
    [lifts && 'Week 3: add a little weight to the main lifts', timed && 'timed work +10s, rest -10s']
      .filter(Boolean)
      .join('; ') + '.',
    'Week 4: lighter week with one set or round fewer, then start the cycle again a little stronger.',
  ];
  const rule =
    level === 'beginner'
      ? 'When every set feels comfortable with good form, move to the next step. Rate each session at the end and the plan adjusts.'
      : 'Add weight when you hit the top of the rep range on every set (double progression). Rate each session at the end and the plan adjusts.';
  return { weeks, rule };
}

/** Main moves of a day, flattened per block, for the plan summary */
export const dayFormatSummary = (day: WorkoutDay) =>
  dayBlocks(day)
    .map(({ block }) => block.format)
    .filter((f, i, all) => all.indexOf(f) === i);
