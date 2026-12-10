import type { Exercise, WorkoutBlock, WorkoutExerciseItem } from '@/types/workout';
import type { ExperienceLevel } from '@/types/questionnaire';
import { BuildContext, markUsed, circuitPool, pickBest } from './sessionContext';
import { isSteadyCardio } from './styleRules';
import { estimateBlockSeconds } from './sessionTiming';

/**
 * Cardio sessions, either steady (an easy pace held for a while) or intervals
 * (hard efforts with easy recoveries). The machine or activity comes from the kit the person has,
 * their impact choice and level, and changes from one cardio day to the next.
 */

export interface CardioDay {
  title: string;
  exercises: WorkoutExerciseItem[];
  blocks: WorkoutBlock[];
  kind: 'steady' | 'intervals';
}

/** Longest steady effort by experience, in minutes */
const STEADY_CAP: Record<ExperienceLevel, number> = { complete_beginner: 30, beginner: 45, intermediate: 60, advanced: 90 };

/** Hard and easy seconds for intervals, and the most interval minutes in one session */
const INTERVALS: Record<ExperienceLevel, { work: number; easy: number; cap: number }> = {
  complete_beginner: { work: 30, easy: 90, cap: 12 },
  beginner: { work: 45, easy: 75, cap: 16 },
  intermediate: { work: 60, easy: 60, cap: 20 },
  advanced: { work: 60, easy: 30, cap: 24 },
};

/** Longest steady finish after intervals, in minutes */
const FINISH_CAP: Record<ExperienceLevel, number> = { complete_beginner: 15, beginner: 20, intermediate: 45, advanced: 60 };

const NAMES: Record<string, string> = {
  'treadmill-run': 'Treadmill',
  'treadmill-incline-walk': 'Incline Walk',
  'stationary-bike': 'Bike',
  'rowing-machine': 'Rower',
  elliptical: 'Elliptical',
  'stair-climber': 'Stair Climber',
  'outdoor-run': 'Run',
  'brisk-walk': 'Walk',
  'cardio-dance': 'Dance Cardio',
};

/** Ways to do this person's cardio, best fit first */
function modalities(ctx: BuildContext, forIntervals: boolean): Exercise[] {
  const options = ctx.usable.filter((ex) => isSteadyCardio(ex) && (!forIntervals || ex.id !== 'cardio-dance'));
  const score = (ex: Exercise): number => {
    let s = 0;
    if (ex.equipment === 'machine') s += 2; // a machine they own is the reason they listed it
    if (ctx.level === 'beginner' && ex.difficulty === 'intermediate') s -= 2;
    if (ctx.level !== 'beginner' && ex.id === 'brisk-walk') s -= 2;
    if (forIntervals && (ex.id === 'stationary-bike' || ex.id === 'rowing-machine' || ex.id === 'treadmill-run')) s += 1;
    return s;
  };
  return [...options].sort((a, b) => score(b) - score(a) - ((ctx.weeklyUsage.get(b.id) ?? 0) - (ctx.weeklyUsage.get(a.id) ?? 0)) * 3);
}

export function buildCardioDay(nth: number, ctx: BuildContext, steadyOnly: boolean): CardioDay {
  const exp = ctx.profile.experience;
  const intervalDaysAllowed = ctx.newLifter ? 1 : ctx.level === 'beginner' ? 2 : 3;
  const intervalDaysSoFar = ctx.counters.intervalDays ?? 0;
  const wantsIntervals = !steadyOnly && nth % 2 === 1 && intervalDaysSoFar < intervalDaysAllowed;
  const mainMinutes = ctx.budget.main;

  const options = modalities(ctx, wantsIntervals);
  const exercises: WorkoutExerciseItem[] = [];
  const blocks: WorkoutBlock[] = [];

  // No way to do steady cardio at all (should not happen: walking needs nothing): a cardio circuit instead
  if (options.length === 0) {
    return { ...cardioCircuit(ctx), kind: 'intervals' };
  }

  const primary = options[0];
  markUsed(ctx, primary);
  const name = NAMES[primary.id] ?? primary.name;

  if (wantsIntervals) {
    ctx.counters.intervalDays = intervalDaysSoFar + 1;
    const plan = INTERVALS[exp] ?? INTERVALS.beginner;
    const intervalMinutes = Math.min(mainMinutes, plan.cap);
    const rounds = Math.max(4, Math.floor((intervalMinutes * 60) / (plan.work + plan.easy)));
    blocks.push({
      id: 'intervals',
      label: 'Intervals',
      format: 'intervals',
      rounds,
      note: `${plan.work}s hard, ${plan.easy}s easy. Keep moving in the easy part.`,
    });
    exercises.push({
      exercise: primary,
      sets: rounds,
      reps: `${plan.work}s hard`,
      workSeconds: plan.work,
      restSeconds: plan.easy,
      block: 'intervals',
      intensityNote: 'Hard: about 8 out of 10, short sentences only. Easy: slow right down but keep going.',
    });
    const used = estimateBlockSeconds(blocks[0], exercises);
    let left = Math.floor((mainMinutes * 60 - used) / 60);
    if (left >= 5) {
      const finish = options[1] && options[1].id !== primary.id && left >= 10 ? options[1] : primary;
      if (finish !== primary) markUsed(ctx, finish);
      // A steady finish (longer for the experienced); time past that goes to core work
      const minutes = left >= 10 ? Math.min(FINISH_CAP[exp] ?? 30, Math.floor(left / 5) * 5) : left;
      left -= minutes;
      blocks.push({ id: 'steady', label: 'Steady finish', format: 'steady', note: 'Easy, even pace.' });
      exercises.push({
        exercise: finish,
        sets: 1,
        reps: `${minutes} min`,
        workSeconds: minutes * 60,
        restSeconds: 0,
        block: 'steady',
        intensityNote: 'Easy pace: you can talk in full sentences.',
      });
    }
    addCoreFinisher(left, ctx, exercises, blocks);
    return { title: `Cardio — ${name} Intervals`, exercises, blocks, kind: 'intervals' };
  }

  // Steady: one long effort, split across two activities when it is long and there is a choice
  const capped = Math.min(mainMinutes, STEADY_CAP[exp] ?? 45);
  const steadyMinutes = capped >= 10 ? Math.floor(capped / 5) * 5 : capped;
  const second = options.find((o) => o.id !== primary.id);
  const firstPart = Math.ceil(steadyMinutes / 2 / 5) * 5;
  const parts: [Exercise, number][] =
    steadyMinutes >= 40 && second
      ? [
          [primary, firstPart],
          [second, steadyMinutes - firstPart],
        ]
      : [[primary, steadyMinutes]];
  if (parts.length > 1) markUsed(ctx, second!);
  blocks.push({ id: 'steady', label: 'Steady cardio', format: 'steady', note: 'Easy to moderate: about 5 or 6 out of 10.' });
  for (const [ex, minutes] of parts) {
    exercises.push({
      exercise: ex,
      sets: 1,
      reps: `${minutes} min`,
      workSeconds: minutes * 60,
      restSeconds: 0,
      block: 'steady',
      intensityNote: 'Steady pace you could keep up while talking in full sentences.',
    });
  }

  addCoreFinisher(mainMinutes - steadyMinutes, ctx, exercises, blocks);
  return { title: `Cardio — Steady ${name}`, exercises, blocks, kind: 'steady' };
}

/**
 * Time a cardio session leaves (8+ minutes) becomes a short core circuit with no jumping:
 * three moves for a short gap, four for a longer one, and as many rounds as fit (2 to 4).
 */
function addCoreFinisher(minutes: number, ctx: BuildContext, exercises: WorkoutExerciseItem[], blocks: WorkoutBlock[]) {
  if (minutes < 8) return;
  const inSession = new Set(exercises.map((i) => i.exercise.id));
  const core = circuitPool(ctx, 'low_impact').filter((ex) => ex.movementPattern === 'core' && !inSession.has(ex.id));
  const taken = new Set<string>();
  const moves: Exercise[] = [];
  for (let i = 0; i < (minutes >= 15 ? 4 : 3); i++) {
    const pick = pickBest(core, ctx, taken);
    if (!pick) break;
    taken.add(pick.id);
    moves.push(pick);
    markUsed(ctx, pick);
  }
  if (moves.length === 0) return;
  const hold = ctx.level === 'beginner' ? 20 : 30;
  const reps = ctx.level === 'beginner' ? 8 : 10;
  const block: WorkoutBlock = {
    id: 'core',
    label: 'Core finisher',
    format: 'circuit',
    rounds: 2,
    restBetweenRounds: 45,
    note: 'Slow and controlled. 15s between moves, 45s after each round.',
  };
  const items: WorkoutExerciseItem[] = moves.map((ex) => {
    const timed = /\d+\s*s\b/.test(ex.defaultReps);
    const own = /pumps/.test(ex.defaultReps) ? ex.defaultReps : undefined;
    return {
      exercise: ex,
      sets: 2,
      reps: own ?? (timed ? `${hold}s${ex.perSide ? ' each side' : ''}` : ex.perSide ? `${reps} each side` : `${reps}`),
      ...(timed ? { workSeconds: hold * (ex.perSide ? 2 : 1) } : {}),
      restSeconds: 15,
      block: 'core',
      intensityNote: ex.cue,
    };
  });
  for (let r = 3; r <= 4; r++) {
    const fits = estimateBlockSeconds({ ...block, rounds: r }, items.map((i) => ({ ...i, sets: r }))) <= minutes * 60;
    if (!fits) break;
    block.rounds = r;
  }
  items.forEach((i) => (i.sets = block.rounds!));
  blocks.push(block);
  exercises.push(...items);
}

/** Bodyweight cardio moves in a circuit, for when there is nothing steady to do */
function cardioCircuit(ctx: BuildContext): Omit<CardioDay, 'kind'> {
  const pool = circuitPool(ctx, 'cardio');
  const taken = new Set<string>();
  const moves: Exercise[] = [];
  for (let i = 0; i < 4; i++) {
    const pick = pickBest(pool, ctx, taken);
    if (!pick) break;
    taken.add(pick.id);
    moves.push(pick);
    markUsed(ctx, pick);
  }
  const rounds = Math.max(2, Math.min(5, Math.floor(ctx.budget.main / 5)));
  return {
    title: 'Cardio — Bodyweight Circuit',
    blocks: [{ id: 'circuit-A', label: 'Cardio circuit', format: 'circuit', rounds, restBetweenRounds: 60, note: '40s on, 20s easy.' }],
    exercises: moves.map((ex) => ({ exercise: ex, sets: rounds, reps: '40s', workSeconds: 40, restSeconds: 20, block: 'circuit-A' })),
  };
}
