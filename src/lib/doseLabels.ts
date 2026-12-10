import type { BlockFormat, WorkoutExerciseItem } from '@/types/workout';

/** The dose and the rest of a main-workout item, worded for how its block runs */
export function doseLabels(item: WorkoutExerciseItem, format: BlockFormat = 'straight'): { dose: string; rest: string | null } {
  if (format === 'steady') return { dose: item.reps, rest: null };
  if (format === 'intervals') return { dose: `${item.sets} × ${item.reps}`, rest: `${item.restSeconds}s easy` };
  if (format === 'circuit') {
    return { dose: `${item.sets} rounds × ${item.reps}`, rest: item.restSeconds ? `${item.restSeconds}s to next move` : null };
  }
  // A superset rests after the pair, which its block note gives
  if (format === 'superset') return { dose: `${item.sets} × ${item.reps}`, rest: null };
  return { dose: `${item.sets} × ${item.reps}`, rest: `${item.restSeconds}s rest` };
}
