import type { DifficultyLevel, Exercise, MovementPattern, WorkoutStyle } from '@/types/workout';
import type { ExperienceLevel, FitnessGoal, UserProfile } from '@/types/questionnaire';

/**
 * Workout styles: what each one is, which exercises suit it, and which styles a goal points to.
 * The questionnaire only suggests styles from the goal; the person's own choice always wins,
 * and nothing here depends on gender.
 */

export const ALL_STYLES: WorkoutStyle[] = ['strength', 'hiit', 'full_body', 'functional', 'cardio', 'low_impact'];

export const STYLE_LABELS: Record<WorkoutStyle, string> = {
  strength: 'Strength',
  hiit: 'HIIT',
  full_body: 'Full body',
  functional: 'Functional',
  cardio: 'Cardio',
  low_impact: 'Pilates & low impact',
};

export const STYLE_BLURBS: Record<WorkoutStyle, string> = {
  strength: 'Lift weights, bands or your bodyweight to get stronger and build muscle.',
  hiit: 'Short, hard bursts with short rests. Big results in little time.',
  full_body: 'Every major muscle in each session. Simple and balanced.',
  functional: 'Carries, swings, lunges and squats: strength for everyday life.',
  cardio: 'Running, cycling, rowing or walking for heart and lungs.',
  low_impact: 'Pilates-style core, glutes and posture work. No jumping.',
};

/** What a session of each style is for, one line */
export const STYLE_PURPOSE: Record<WorkoutStyle, string> = {
  strength: 'Build strength and muscle with controlled sets and full rests.',
  hiit: 'Raise your fitness and burn energy with hard intervals and short rests.',
  full_body: 'Train every major muscle in one balanced session.',
  functional: 'Build practical, whole-body strength with carries, swings and squats.',
  cardio: 'Improve your heart and lung fitness.',
  low_impact: 'Strengthen your core, glutes and posture with slow, controlled moves and no jumping.',
};

/** Styles the questionnaire pre-selects for a goal. Only a starting point. */
export function suggestedStyles(goal: FitnessGoal): WorkoutStyle[] {
  switch (goal) {
    case 'fat_loss':
    case 'lean_toned':
      return ['strength', 'hiit'];
    case 'endurance':
      return ['cardio', 'hiit'];
    case 'general_fitness':
    case 'maintain_fitness':
      return ['full_body', 'cardio'];
    case 'athletic_performance':
      return ['strength', 'functional'];
    case 'core_emphasis':
      return ['strength', 'low_impact'];
    default:
      return ['strength'];
  }
}

/** The styles to build from. Profiles saved before styles were asked get strength, as they had. */
export function resolveStyles(profile: Pick<UserProfile, 'styles'>): WorkoutStyle[] {
  const chosen = (profile.styles ?? []).filter((s, i, all) => ALL_STYLES.includes(s) && all.indexOf(s) === i);
  return chosen.length > 0 ? chosen : ['strength'];
}

export function trainingLevel(experience: ExperienceLevel): DifficultyLevel {
  if (experience === 'advanced') return 'advanced';
  if (experience === 'intermediate') return 'intermediate';
  return 'beginner';
}

/** No jumping anywhere: asked for, or a new exerciser aged 61 or over */
export function avoidsImpact(profile: Pick<UserProfile, 'lowImpact' | 'age' | 'experience'>): boolean {
  if (profile.lowImpact) return true;
  return profile.age === '61+' && (profile.experience === 'complete_beginner' || profile.experience === 'beginner');
}

/** A continuous effort measured in minutes (a run, a ride, a walk) */
export const isSteadyCardio = (ex: Pick<Exercise, 'defaultReps'>): boolean => /\bmin\b/.test(ex.defaultReps);

const COMPOUND: MovementPattern[] = ['quad_dominant', 'hip_hinge', 'horizontal_push', 'vertical_push', 'horizontal_pull', 'vertical_pull'];

/**
 * The styles an exercise suits as main work. Exercises can list them; for the rest they are
 * worked out from the movement and the kit.
 */
export function exerciseStyles(ex: Exercise): WorkoutStyle[] {
  if (ex.styles) return ex.styles;
  const p = ex.movementPattern;
  if (p === 'mobility') return [];
  if (p === 'conditioning') {
    const out: WorkoutStyle[] = ['hiit'];
    if (ex.equipment !== 'bodyweight') out.push('functional');
    return out;
  }

  const styles: WorkoutStyle[] = ['strength'];
  const tier = ex.tier ?? 3;
  const isCompound = p ? COMPOUND.includes(p) : false;
  const freeWeight = ex.equipment === 'bodyweight' || ex.equipment === 'dumbbell' || ex.equipment === 'kettlebell';

  if ((isCompound && tier <= 2) || tier === 1 || p === 'core') styles.push('full_body');

  if (p === 'carry') styles.push('functional');
  else if (freeWeight && (p === 'quad_dominant' || p === 'hip_hinge')) styles.push('functional');
  else if (freeWeight && ex.equipment !== 'bodyweight' && p === 'horizontal_pull') styles.push('functional');
  else if (ex.isStrictBodyweight && p === 'horizontal_push') styles.push('functional');

  // Bodyweight moves that work well against the clock
  if (ex.isStrictBodyweight && tier !== 1 && (p === 'quad_dominant' || p === 'horizontal_push' || p === 'core')) {
    styles.push('hiit');
  }
  return styles;
}

/** Low-impact days also take controlled bodyweight and band work: no jumping, no heavy main lifts */
const LOW_IMPACT_PATTERNS: MovementPattern[] = ['horizontal_push', 'horizontal_pull', 'vertical_pull', 'hip_hinge', 'isolation_legs', 'isolation_delts', 'core'];
function suitsLowImpact(ex: Exercise): boolean {
  if (ex.highImpact || (ex.tier ?? 3) === 1 || isSteadyCardio(ex) || ex.needs) return false;
  if (!ex.movementPattern || !LOW_IMPACT_PATTERNS.includes(ex.movementPattern)) return false;
  return Boolean(ex.isStrictBodyweight) || ex.id.startsWith('band-');
}

/** Core moves that train bracing and anti-rotation, the core work functional circuits want */
const FUNCTIONAL_CORE = new Set(['plank-shoulder-tap', 'side-plank', 'dead-bug', 'hollow-body-hold', 'bird-dog', 'mountain-climber', 'plank']);

export const fitsStyle = (ex: Exercise, style: WorkoutStyle): boolean =>
  exerciseStyles(ex).includes(style) ||
  (style === 'low_impact' && suitsLowImpact(ex)) ||
  (style === 'functional' && FUNCTIONAL_CORE.has(ex.id));

/**
 * Longest session that suits a style at each level, in minutes. A longer choice is built to this
 * length, and the day says why: past it, newer trainees gain fatigue rather than results.
 */
const SESSION_CAP: Record<WorkoutStyle, Record<ExperienceLevel, number>> = {
  strength: { complete_beginner: 60, beginner: 75, intermediate: 105, advanced: 120 },
  full_body: { complete_beginner: 60, beginner: 75, intermediate: 105, advanced: 120 },
  hiit: { complete_beginner: 45, beginner: 60, intermediate: 75, advanced: 90 },
  functional: { complete_beginner: 45, beginner: 60, intermediate: 90, advanced: 120 },
  cardio: { complete_beginner: 45, beginner: 60, intermediate: 90, advanced: 120 },
  low_impact: { complete_beginner: 45, beginner: 60, intermediate: 75, advanced: 90 },
};

export function sessionMinutes(style: WorkoutStyle, experience: ExperienceLevel, chosen: number): number {
  return Math.min(chosen, SESSION_CAP[style]?.[experience] ?? chosen);
}
