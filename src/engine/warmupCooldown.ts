import type { Exercise, MuscleGroup, RoutineItem, WorkoutExerciseItem, WorkoutStyle } from '@/types/workout';
import { exercises } from '@/data/exercises';
import { isExerciseAvailable } from './equipmentFilter';
import { isContraindicated } from './injuryRules';
import { BuildContext, getEnhancedExercise } from './sessionContext';
import { isSteadyCardio } from './styleRules';
import { formatSeconds, parseSeconds } from './sessionTiming';

/**
 * Warm-ups and cool-downs matched to the session.
 *
 * Warm-up (5-10 min): raise the pulse, loosen the joints the session uses, switch on the main
 * muscles, then (for lifting days) two light ramp-up sets of the first lift.
 * Cool-down (5-10 min): bring the heart rate down, stretch the muscles that worked,
 * then slow breathing.
 */

const LOWER: MuscleGroup[] = ['quads', 'hamstrings', 'glutes', 'calves'];
const UPPER: MuscleGroup[] = ['chest', 'lats', 'upper_back', 'traps', 'front_delts', 'side_delts', 'rear_delts', 'biceps', 'triceps', 'forearms'];

/** Seconds a single rep of a routine move takes */
const REP_SECONDS: Record<string, number> = {
  inchworm: 8,
  'worlds-greatest-stretch': 8,
  'cossack-squat': 5,
  'scapular-push-up': 3,
  'leg-swings': 2,
  'lateral-leg-swings': 2,
  'walking-knee-hug': 4,
  'hip-90-90-switch': 5,
  'cat-cow-stretch': 5,
  'bird-dog': 4,
};

const byId = (id: string): Exercise | undefined => getEnhancedExercise(id) ?? exercises.find((e) => e.id === id);

function canDo(ex: Exercise | undefined, ctx: BuildContext): ex is Exercise {
  if (!ex) return false;
  if (isContraindicated(ex, ctx.profile.injuries)) return false;
  if (ctx.avoidImpact && ex.highImpact) return false;
  return isExerciseAvailable(ex, ctx.profile.availableEquipment);
}

/** A routine item with a readable dose and its time */
function dose(ex: Exercise, opts: { seconds?: number; reps?: number; hold?: boolean }): RoutineItem {
  const sides = ex.perSide ? 2 : 1;
  const each = ex.perSide ? ' each side' : '';
  if (opts.reps) {
    const seconds = Math.round(opts.reps * (REP_SECONDS[ex.id] ?? 3) * sides);
    return { exercise: ex, dose: `${opts.reps}${ex.perSide ? each : ' reps'}`, seconds };
  }
  const s = opts.seconds ?? 30;
  return { exercise: ex, dose: `${opts.hold ? 'Hold ' : ''}${formatSeconds(s)}${each}`, seconds: s * sides };
}

/** The natural dose for a warm-up move: its own reps, or a time */
function warmDose(ex: Exercise, seconds: number): RoutineItem {
  const timed = parseSeconds(ex.defaultReps) !== null;
  if (timed) return dose(ex, { seconds });
  const reps = parseInt(ex.defaultReps, 10);
  return dose(ex, { reps: Number.isFinite(reps) ? Math.min(reps, 10) : 8 });
}

interface SessionShape {
  style: WorkoutStyle;
  exercises: WorkoutExerciseItem[];
}

function musclesWorked(session: SessionShape): MuscleGroup[] {
  const weight = new Map<MuscleGroup, number>();
  for (const item of session.exercises) {
    item.exercise.primaryMuscles.forEach((m) => weight.set(m, (weight.get(m) ?? 0) + item.sets * 2));
    item.exercise.secondaryMuscles.forEach((m) => weight.set(m, (weight.get(m) ?? 0) + item.sets));
  }
  return [...weight.entries()].sort((a, b) => b[1] - a[1]).map(([m]) => m);
}

function focusOf(session: SessionShape): { lower: boolean; upper: boolean; hinge: boolean } {
  const top = musclesWorked(session).slice(0, 6);
  return {
    lower: top.some((m) => LOWER.includes(m)),
    upper: top.some((m) => UPPER.includes(m)),
    hinge: session.exercises.some((i) => i.exercise.movementPattern === 'hip_hinge'),
  };
}

// ─── Warm-up ────────────────────────────────────────────────────────────

export function buildWarmup(session: SessionShape, minutes: number, ctx: BuildContext): RoutineItem[] {
  const target = minutes * 60;
  const items: RoutineItem[] = [];
  const add = (item: RoutineItem | undefined) => {
    if (item && !items.some((i) => i.exercise.id === item.exercise.id)) items.push(item);
  };
  const pick = (...ids: string[]) => ids.map(byId).find((ex) => canDo(ex, ctx));
  const total = () => items.reduce((s, i) => s + i.seconds, 0);
  const focus = focusOf(session);
  const first = session.exercises[0];

  // 1. Pulse raiser: the session's own machine at an easy pace, or a gentle move on the spot
  const steady = first && isSteadyCardio(first.exercise) ? first.exercise : undefined;
  const pulse = steady
    ? { exercise: steady, dose: '', seconds: 0 }
    : (() => {
        const gentle = ctx.avoidImpact || ctx.level === 'beginner' || session.style === 'low_impact';
        const ex = gentle ? pick('march-in-place', 'step-jacks') : pick('jog-in-place', 'jumping-jacks', 'march-in-place');
        return ex ? { exercise: ex, dose: '', seconds: 0 } : undefined;
      })();

  // 2. Mobility for the joints the session uses
  const mobility: (Exercise | undefined)[] = [];
  if (session.style === 'low_impact') {
    mobility.push(pick('cat-cow-stretch'), pick('hip-circles'), pick('torso-twists'), pick('arm-circles'));
  } else if (session.style === 'cardio') {
    mobility.push(pick('leg-swings'), pick('lateral-leg-swings'), pick('hip-circles'), pick('arm-circles'));
  } else {
    if (focus.lower) mobility.push(pick('leg-swings'), pick('worlds-greatest-stretch', 'lateral-leg-swings'), pick('hip-circles'));
    if (focus.upper) mobility.push(pick('arm-circles'), pick('band-pull-apart', 'shoulder-rolls'), pick('torso-twists'));
    if (!focus.lower && !focus.upper) mobility.push(pick('inchworm'), pick('torso-twists'), pick('arm-circles'));
    if (session.style === 'hiit' || session.style === 'functional') mobility.push(pick('inchworm', 'worlds-greatest-stretch'));
  }

  // 3. Activation: wake up the main movers
  const activation: (Exercise | undefined)[] = [];
  if (session.style !== 'cardio') {
    if (focus.lower) activation.push(focus.hinge ? pick('bodyweight-good-morning', 'glute-bridge') : pick('bodyweight-squat', 'glute-bridge'));
    if (focus.upper) activation.push(pick('scapular-push-up', 'band-pull-apart'));
    if (session.style === 'low_impact') activation.push(pick('bird-dog', 'glute-bridge'));
    if (session.style === 'hiit') activation.push(pick('high-knees', 'step-jacks'));
  }

  // 4. Lifting days: two light sets of the first lift
  const rampUp: RoutineItem | undefined =
    first && (session.style === 'strength' || session.style === 'full_body') && first.exercise.equipment !== 'bodyweight' && !isSteadyCardio(first.exercise)
      ? { exercise: first.exercise, dose: '2 light sets: 10 reps, then 5', seconds: 150 }
      : undefined;

  // Fill the time: pulse first, the rest in order while it fits
  const reserved = (rampUp?.seconds ?? 0) + 60; // at least a minute of pulse raiser
  for (const ex of [...mobility, ...activation]) {
    if (!ex) continue;
    const item = warmDose(ex, 30);
    if (total() + item.seconds + reserved > target + 20) continue;
    add(item);
  }
  if (pulse) {
    const pulseSeconds = Math.max(60, Math.min(steady ? 300 : 240, Math.round((target - total() - (rampUp?.seconds ?? 0)) / 15) * 15));
    const item = steady
      ? { exercise: steady, dose: `${formatSeconds(pulseSeconds)} easy, building up`, seconds: pulseSeconds }
      : { exercise: pulse.exercise, dose: `${formatSeconds(pulseSeconds)}, start easy`, seconds: pulseSeconds };
    items.unshift(item);
  }
  if (rampUp) items.push(rampUp);
  return items;
}

// ─── Cool-down ──────────────────────────────────────────────────────────

/** Stretches for each muscle, best first */
const STRETCHES: Partial<Record<MuscleGroup, string[]>> = {
  quads: ['standing-quad-stretch', 'kneeling-hip-flexor-stretch'],
  hamstrings: ['standing-hamstring-stretch'],
  glutes: ['figure-four-stretch', 'butterfly-stretch'],
  calves: ['calf-stretch'],
  chest: ['chest-stretch'],
  front_delts: ['chest-stretch'],
  biceps: ['chest-stretch'],
  lats: ['childs-pose', 'standing-side-stretch'],
  upper_back: ['cross-body-shoulder-stretch', 'childs-pose'],
  rear_delts: ['cross-body-shoulder-stretch'],
  side_delts: ['cross-body-shoulder-stretch'],
  traps: ['cross-body-shoulder-stretch'],
  triceps: ['overhead-triceps-stretch'],
  abs: ['cobra-stretch'],
  obliques: ['standing-side-stretch', 'supine-spinal-twist'],
  lower_back: ['childs-pose', 'supine-spinal-twist'],
};

/** Standing stretches first, then kneeling, then lying down: a gradual way to the floor */
const POSITION: Record<string, number> = {
  'standing-quad-stretch': 0,
  'standing-hamstring-stretch': 0,
  'calf-stretch': 0,
  'chest-stretch': 0,
  'cross-body-shoulder-stretch': 0,
  'overhead-triceps-stretch': 0,
  'standing-side-stretch': 0,
  'kneeling-hip-flexor-stretch': 1,
  'childs-pose': 1,
  'cat-cow-stretch': 1,
  'cobra-stretch': 2,
  'figure-four-stretch': 2,
  'supine-spinal-twist': 2,
  'butterfly-stretch': 2,
  'hip-90-90-switch': 2,
  'box-breathing': 3,
};

export function buildCooldown(session: SessionShape, minutes: number, ctx: BuildContext): RoutineItem[] {
  const target = minutes * 60;
  const items: RoutineItem[] = [];
  const holdSeconds = minutes >= 8 ? 45 : 30;

  // 1. Bring the heart rate down after hard or steady work
  const first = session.exercises[0]?.exercise;
  let recovery: RoutineItem | undefined;
  if (first && isSteadyCardio(first)) {
    recovery = { exercise: first, dose: '2 min very easy', seconds: 120 };
  } else if (session.style === 'hiit' || session.style === 'functional' || session.style === 'cardio') {
    const walk = byId('march-in-place');
    if (canDo(walk, ctx)) recovery = { exercise: walk, dose: '1 min slow, long breaths out', seconds: 60 };
  }

  // 3. Always finish with slow breathing
  const breathing = byId('box-breathing');
  const finish = canDo(breathing, ctx) ? { exercise: breathing, dose: '1 min', seconds: 60 } : undefined;

  // 2. Stretch what worked, most-worked muscles first
  const budget = target - (recovery?.seconds ?? 0) - (finish?.seconds ?? 0);
  const chosen = new Set<string>();
  let used = 0;
  const muscles = musclesWorked(session);
  // Whole-body sessions also get the hips and back, which every session uses
  const order = [...muscles, 'glutes', 'hamstrings', 'lower_back', 'quads', 'chest'] as MuscleGroup[];
  for (const muscle of order) {
    for (const id of STRETCHES[muscle] ?? []) {
      if (chosen.has(id)) continue;
      const ex = byId(id);
      if (!canDo(ex, ctx)) continue;
      const item = dose(ex, { seconds: holdSeconds, hold: true });
      if (used + item.seconds > budget + 15) continue;
      chosen.add(id);
      used += item.seconds;
      items.push(item);
      break;
    }
  }
  items.sort((a, b) => (POSITION[a.exercise.id] ?? 1) - (POSITION[b.exercise.id] ?? 1));

  return [...(recovery ? [recovery] : []), ...items, ...(finish ? [finish] : [])];
}
