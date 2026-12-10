import type { BlockFormat, Exercise, WorkoutExerciseItem } from '@/types/workout';
import type { UserProfile } from '@/types/questionnaire';
import { adaptExerciseVolume } from '@/engine/volumeRules';
import { parseSeconds } from '@/engine/sessionTiming';

export type Prescription = Pick<WorkoutExerciseItem, 'sets' | 'reps' | 'restSeconds' | 'workSeconds' | 'intensityNote'>;

/** "10" ↔ "10 each side", to match the new move */
function sided(reps: string, perSide: boolean | undefined): string {
  const base = reps.replace(/\s*each side$/, '');
  return perSide && /^\d/.test(base) && !/pumps/.test(base) ? `${base} each side` : base;
}

/**
 * Sets, reps and rest for a move swapped into a slot. Circuits, intervals and steady efforts keep
 * the slot's timing so the block still runs as written; a superset keeps its rounds so the pair
 * stays in step; straight sets are prescribed for the new move.
 */
export function swapPrescription(
  slot: WorkoutExerciseItem,
  next: Exercise,
  profile: UserProfile,
  format: BlockFormat = 'straight'
): Prescription {
  if (format === 'circuit' || format === 'intervals' || format === 'steady') {
    const timedSlot = Boolean(slot.workSeconds);
    const nextTimed = parseSeconds(next.defaultReps) !== null && !/\d\s*m\b/.test(next.defaultReps);
    const reps = timedSlot ? slot.reps : nextTimed ? next.defaultReps : sided(slot.reps, next.perSide);
    return {
      sets: slot.sets,
      reps,
      restSeconds: slot.restSeconds,
      workSeconds: timedSlot ? slot.workSeconds : undefined,
      intensityNote: next.cue ?? slot.intensityNote,
    };
  }
  const volume = adaptExerciseVolume(next, profile);
  return {
    sets: format === 'superset' ? slot.sets : volume.sets,
    reps: volume.reps,
    restSeconds: format === 'superset' ? slot.restSeconds : volume.restSeconds,
    intensityNote: volume.intensityNote || slot.intensityNote,
  };
}
