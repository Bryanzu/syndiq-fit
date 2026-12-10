import type { DifficultyLevel, Exercise, WorkoutStyle } from '@/types/workout';
import type { UserProfile } from '@/types/questionnaire';
import { exercises, isMainExercise } from '@/data/exercises';
import { enhanceExercise } from './patternClassifier';
import { isExerciseAvailable, isBodyweightOnlyEquipment, normalizeEquipmentSet } from './equipmentFilter';
import { isContraindicated } from './injuryRules';
import { avoidsImpact, fitsStyle, isSteadyCardio, trainingLevel } from './styleRules';
import { timeBudget, TimeBudget } from './sessionTiming';

/** The library with tier and movement pattern filled in */
export const ENHANCED_EXERCISES: Exercise[] = exercises.map(enhanceExercise);
const enhancedById = new Map(ENHANCED_EXERCISES.map((e) => [e.id, e]));
export const getEnhancedExercise = (id: string): Exercise | undefined => enhancedById.get(id);

/** Exercises with high axial compressive loading on the spine, left out for people aged 51+ */
export const AXIAL_SPINAL_LOAD_IDS = new Set(['barbell-back-squat', 'conventional-deadlift', 'barbell-overhead-press', 'good-morning']);

/** Everything a day builder needs to know about the person, worked out once per program */
export interface BuildContext {
  profile: UserProfile;
  level: DifficultyLevel;
  /** Never trained before: no advanced moves at all */
  newLifter: boolean;
  isSenior: boolean;
  avoidImpact: boolean;
  bodyweightOnly: boolean;
  /** Normalised kit the person has */
  kit: Set<string>;
  budget: TimeBudget;
  /** Times each exercise has been used on earlier days, so the week rotates through moves */
  weeklyUsage: Map<string, number>;
  /** Running counts across the week (glute slots given, HIIT days built...) */
  counters: Record<string, number>;
  /** Main exercises this person can do: kit, injuries, dislikes, age and impact all checked */
  usable: Exercise[];
  isUsable: (exercise: Exercise) => boolean;
}

export function createContext(profile: UserProfile): BuildContext {
  const isSenior = profile.age === '51-60' || profile.age === '61+';
  const avoidImpact = avoidsImpact(profile);
  const disliked = new Set(profile.dislikedExercises ?? []);

  const isUsable = (ex: Exercise): boolean =>
    isMainExercise(ex) &&
    !disliked.has(ex.id) &&
    !isContraindicated(ex, profile.injuries) &&
    isExerciseAvailable(ex, profile.availableEquipment) &&
    !(isSenior && AXIAL_SPINAL_LOAD_IDS.has(ex.id)) &&
    !(avoidImpact && ex.highImpact);

  return {
    profile,
    level: trainingLevel(profile.experience),
    newLifter: profile.experience === 'complete_beginner',
    isSenior,
    avoidImpact,
    bodyweightOnly: isBodyweightOnlyEquipment(profile.availableEquipment),
    kit: normalizeEquipmentSet(profile.availableEquipment ?? []),
    budget: timeBudget(profile.duration),
    weeklyUsage: new Map(),
    counters: {},
    usable: ENHANCED_EXERCISES.filter(isUsable),
    isUsable,
  };
}

export function markUsed(ctx: BuildContext, exercise: Exercise) {
  ctx.weeklyUsage.set(exercise.id, (ctx.weeklyUsage.get(exercise.id) ?? 0) + 1);
}

const DIFFICULTY_RANK: Record<DifficultyLevel, number> = { beginner: 0, intermediate: 1, advanced: 2 };

/** How far a move's difficulty is from the person's level (0 is a perfect match) */
export function difficultyGap(ex: Exercise, level: DifficultyLevel): number {
  return Math.abs(DIFFICULTY_RANK[ex.difficulty ?? 'intermediate'] - DIFFICULTY_RANK[level]);
}

/** Too hard for this person: advanced moves for anyone at beginner level */
export const tooHard = (ex: Exercise, ctx: BuildContext) => ctx.level === 'beginner' && ex.difficulty === 'advanced';

/** Moves for a timed circuit of the given style: usable, not a steady effort, right level */
export function circuitPool(ctx: BuildContext, style: WorkoutStyle): Exercise[] {
  return ctx.usable.filter((ex) => fitsStyle(ex, style) && !isSteadyCardio(ex) && !tooHard(ex, ctx));
}

/**
 * Picks the best move from a list: least used this week, closest to the person's level,
 * then the library order. Deterministic, so the same answers give the same plan.
 */
export function pickBest(
  candidates: Exercise[],
  ctx: BuildContext,
  taken: Set<string>,
  prefer?: (ex: Exercise) => number
): Exercise | undefined {
  let best: Exercise | undefined;
  let bestScore = -Infinity;
  for (const ex of candidates) {
    if (taken.has(ex.id)) continue;
    const score =
      (prefer ? prefer(ex) * 10 : 0) - (ctx.weeklyUsage.get(ex.id) ?? 0) * 6 - difficultyGap(ex, ctx.level);
    if (score > bestScore) {
      best = ex;
      bestScore = score;
    }
  }
  return best;
}
