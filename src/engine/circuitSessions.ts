import type { Exercise, WorkoutBlock, WorkoutExerciseItem, WorkoutStyle } from '@/types/workout';
import type { ExperienceLevel } from '@/types/questionnaire';
import { FULL_BODY_DAYS } from '@/data/templates';
import { BuildContext, circuitPool, markUsed, pickBest } from './sessionContext';
import { estimateBlockSeconds, parseSeconds } from './sessionTiming';
import { isSteadyCardio } from './styleRules';
import { buildStrengthDay } from './strengthSession';

/**
 * Circuit sessions: HIIT, functional and Pilates-style low impact.
 * Each is one or more circuits ("blocks") of 3-5 moves done in a row, repeated for rounds.
 * Moves come from what the person can do (kit, injuries, impact, level), rotate through the
 * week, and the rounds are set to fill the main part of the session.
 */

export interface CircuitDay {
  title: string;
  exercises: WorkoutExerciseItem[];
  blocks: WorkoutBlock[];
}

// ─── Stations: the kind of move each place in a circuit wants ──────────────

type Station =
  | 'cardio'
  | 'lower'
  | 'upper'
  | 'core'
  | 'squat'
  | 'hinge'
  | 'push'
  | 'pull'
  | 'carry'
  | 'power'
  | 'pilates'
  | 'glutes'
  | 'back'
  | 'hold';

const PUSH = ['horizontal_push', 'vertical_push', 'isolation_chest', 'isolation_triceps', 'isolation_delts'];
const PULL = ['horizontal_pull', 'vertical_pull', 'isolation_biceps'];

function fitsStation(ex: Exercise, station: Station): boolean {
  const p = ex.movementPattern ?? '';
  const pm = ex.primaryMuscles;
  switch (station) {
    case 'cardio':
      return p === 'conditioning' && !isSteadyCardio(ex) && ex.equipment === 'bodyweight';
    case 'lower':
      return p === 'quad_dominant' || p === 'hip_hinge' || (p === 'isolation_legs' && pm.includes('glutes'));
    case 'upper':
      return PUSH.includes(p) || PULL.includes(p) || (p === 'conditioning' && pm.some((m) => m === 'front_delts' || m === 'chest'));
    case 'core':
      return p === 'core';
    case 'squat':
      return p === 'quad_dominant';
    case 'hinge':
      return p === 'hip_hinge';
    case 'push':
      return p === 'horizontal_push' || p === 'vertical_push';
    case 'pull':
      return p === 'horizontal_pull' || p === 'vertical_pull';
    case 'carry':
      return p === 'carry';
    case 'power':
      return p === 'conditioning' || ex.id === 'kettlebell-swing';
    case 'pilates':
      return ex.id.startsWith('pilates-') || ex.id === 'dead-bug' || ex.id === 'bird-dog';
    case 'glutes':
      return pm.includes('glutes') && p !== 'quad_dominant';
    case 'back':
      return pm.includes('lower_back') || pm.includes('upper_back') || pm.includes('rear_delts') || ex.id === 'superman';
    case 'hold':
      return /\d+\s*s\b/.test(ex.defaultReps) && (p === 'core' || p === 'quad_dominant');
  }
}

/** Fills each station from the pool, best fit first, never the same move twice in a block */
function fillStations(
  stations: Station[],
  pool: Exercise[],
  ctx: BuildContext,
  usedInSession: Set<string>,
  prefer?: (ex: Exercise) => number
): Exercise[] {
  const taken = new Set<string>(usedInSession);
  const out: Exercise[] = [];
  const score = (ex: Exercise) => (prefer ? prefer(ex) : 0);
  for (const station of stations) {
    const pick =
      pickBest(pool.filter((ex) => fitsStation(ex, station)), ctx, taken, score) ??
      pickBest(pool, ctx, taken, score);
    if (!pick) continue;
    taken.add(pick.id);
    out.push(pick);
  }
  return out;
}

interface Circuit {
  block: WorkoutBlock;
  items: WorkoutExerciseItem[];
}

const setRounds = (c: Circuit, rounds: number) => {
  c.block.rounds = rounds;
  c.items.forEach((i) => (i.sets = rounds));
};
const circuitsSeconds = (circuits: Circuit[]) => circuits.reduce((s, c) => s + estimateBlockSeconds(c.block, c.items), 0);

/**
 * Sets every circuit to the fewest rounds, drops trailing circuits that do not fit even then,
 * and adds rounds one circuit at a time (first circuit first) while the total fits.
 * Returns the seconds the circuits take.
 */
function fitRounds(circuits: Circuit[], seconds: number, min: number, max: number): number {
  circuits.forEach((c) => setRounds(c, min));
  while (circuits.length > 1 && circuitsSeconds(circuits) > seconds) circuits.pop();
  for (let grew = true; grew; ) {
    grew = false;
    for (const c of circuits) {
      if ((c.block.rounds ?? min) >= max) continue;
      setRounds(c, (c.block.rounds ?? min) + 1);
      if (circuitsSeconds(circuits) <= seconds) grew = true;
      else setRounds(c, (c.block.rounds ?? min) - 1);
    }
  }
  return circuitsSeconds(circuits);
}

const flatten = (circuits: Circuit[]) => ({
  blocks: circuits.map((c) => c.block),
  items: circuits.flatMap((c) => c.items),
});

const LETTERS = 'ABCD';

// ─── HIIT ───────────────────────────────────────────────────────────────

/** Work and rest seconds by experience */
const HIIT_TIMING: Record<ExperienceLevel, { work: number; rest: number; between: number }> = {
  complete_beginner: { work: 20, rest: 40, between: 90 },
  beginner: { work: 30, rest: 30, between: 75 },
  intermediate: { work: 40, rest: 20, between: 60 },
  advanced: { work: 45, rest: 15, between: 60 },
};

/** Most HIIT a session holds, in minutes; time beyond it becomes strength work */
const HIIT_CAP: Record<ExperienceLevel, number> = { complete_beginner: 16, beginner: 20, intermediate: 25, advanced: 30 };

const HIIT_RECIPES: Station[][] = [
  ['cardio', 'lower', 'upper', 'core', 'cardio'],
  ['lower', 'cardio', 'upper', 'cardio', 'core'],
  ['cardio', 'core', 'lower', 'upper', 'cardio'],
];
const HIIT_TITLES = ['HIIT — Legs & Cardio', 'HIIT — Upper Body & Core', 'HIIT — Total Body Burn'];

export function buildHiitDay(nth: number, ctx: BuildContext): CircuitDay {
  const timing = HIIT_TIMING[ctx.profile.experience] ?? HIIT_TIMING.beginner;
  const movesPerBlock = ctx.level === 'beginner' ? 4 : 5;
  const pool = circuitPool(ctx, 'hiit');
  const used = new Set<string>();
  const mainSeconds = ctx.budget.main * 60;
  const hiitSeconds = Math.min(mainSeconds, (HIIT_CAP[ctx.profile.experience] ?? 20) * 60);
  const blockCount = hiitSeconds <= 16 * 60 ? 1 : hiitSeconds <= 30 * 60 ? 2 : 3;

  const circuits: Circuit[] = [];
  for (let b = 0; b < blockCount; b++) {
    const recipe = HIIT_RECIPES[(nth + b) % HIIT_RECIPES.length].slice(0, movesPerBlock);
    const moves = fillStations(recipe, pool, ctx, used);
    if (moves.length === 0) break;
    moves.forEach((m) => used.add(m.id));

    const block: WorkoutBlock = {
      id: `circuit-${LETTERS[b]}`,
      label: blockCount === 1 ? 'HIIT circuit' : `Circuit ${LETTERS[b]}`,
      format: 'circuit',
      restBetweenRounds: timing.between,
      note: `${timing.work}s work, ${timing.rest}s rest. Rest ${timing.between}s after each round.`,
    };
    circuits.push({
      block,
      items: moves.map((ex) => ({
        exercise: ex,
        sets: 2,
        reps: `${timing.work}s`,
        workSeconds: timing.work,
        restSeconds: timing.rest,
        intensityNote: ex.perSide ? 'Switch sides halfway, or alternate sides as you go.' : ex.cue,
        block: block.id,
      })),
    });
  }
  const spent = fitRounds(circuits, hiitSeconds, 2, ctx.level === 'advanced' ? 5 : 4);
  circuits.forEach((c) => c.items.forEach((i) => markUsed(ctx, i.exercise)));
  const { blocks, items } = flatten(circuits);

  addStrengthToFill(mainSeconds - spent, nth, ctx, items, blocks);
  return { title: HIIT_TITLES[nth % HIIT_TITLES.length], exercises: items, blocks };
}

// ─── Functional ─────────────────────────────────────────────────────────

/** Circuits for 1, 2 or 3 blocks; the strength circuit alternates its lead pattern day to day */
function functionalRecipes(count: number, nth: number): { label: string; stations: Station[] }[] {
  const strength: Station[] = nth % 2 === 0 ? ['squat', 'push', 'hinge', 'pull'] : ['hinge', 'pull', 'squat', 'push'];
  if (count === 1) return [{ label: 'Functional circuit', stations: [...strength, 'carry'] }];
  const power = { label: 'Power & carry', stations: ['power', 'carry', 'core', 'lower'] as Station[] };
  const finisher = { label: 'Finisher', stations: ['power', 'core', 'upper'] as Station[] };
  return [{ label: 'Strength circuit', stations: strength }, power, ...(count === 3 ? [finisher] : [])];
}
const FUNCTIONAL_TITLES = ['Functional — Squat, Push & Carry', 'Functional — Hinge, Pull & Power', 'Functional — Total Body'];

/** Reps for a station in a rep-based circuit, by level */
const CIRCUIT_REPS: Record<string, number> = { beginner: 8, intermediate: 10, advanced: 12 };

function circuitDose(ex: Exercise, ctx: BuildContext): Pick<WorkoutExerciseItem, 'reps' | 'workSeconds'> {
  const timed = parseSeconds(ex.defaultReps);
  if (timed !== null) {
    // Carries keep their distance; holds and cardio moves get a level-based time
    if (/m\b/.test(ex.defaultReps) && !/min/.test(ex.defaultReps)) return { reps: ex.defaultReps };
    const seconds = ctx.level === 'beginner' ? 30 : ctx.level === 'intermediate' ? 40 : 45;
    return { reps: `${seconds}s`, workSeconds: seconds * (ex.perSide ? 2 : 1) };
  }
  // Never more than the move's own top number: three get-ups a side is plenty
  const own = ex.defaultReps.match(/(\d+)(?:\s*-\s*(\d+))?/);
  const top = own ? Number(own[2] ?? own[1]) : Infinity;
  const reps = Math.min(CIRCUIT_REPS[ctx.level], top);
  return { reps: ex.perSide ? `${reps} each side` : `${reps}` };
}

export function buildFunctionalDay(nth: number, ctx: BuildContext): CircuitDay {
  const pool = circuitPool(ctx, 'functional');
  const used = new Set<string>();
  const mainSeconds = ctx.budget.main * 60;
  const circuitSeconds = Math.min(mainSeconds, 45 * 60);
  const blockCount = circuitSeconds <= 25 * 60 ? 1 : circuitSeconds <= 40 * 60 ? 2 : 3;
  const restBetweenMoves = ctx.level === 'beginner' ? 30 : 20;
  const between = ctx.level === 'beginner' ? 120 : 90;
  // Loaded moves first when there is kit for them
  const preferLoaded = (ex: Exercise) => (ex.equipment === 'bodyweight' ? 0 : 1);

  const circuits: Circuit[] = [];
  functionalRecipes(blockCount, nth).forEach((recipe, b) => {
    const moves = fillStations(recipe.stations, pool, ctx, used, preferLoaded);
    if (moves.length === 0) return;
    moves.forEach((m) => used.add(m.id));
    const block: WorkoutBlock = {
      id: `circuit-${LETTERS[b]}`,
      label: recipe.label,
      format: 'circuit',
      restBetweenRounds: between,
      note: `Move to the next exercise after ${restBetweenMoves}s. Rest ${between}s after each round.`,
    };
    circuits.push({
      block,
      items: moves.map((ex) => ({
        exercise: ex,
        sets: 3,
        ...circuitDose(ex, ctx),
        restSeconds: restBetweenMoves,
        intensityNote: ex.cue,
        block: block.id,
      })),
    });
  });
  const spent = fitRounds(circuits, circuitSeconds, 2, ctx.level === 'beginner' ? 3 : 4);
  circuits.forEach((c) => c.items.forEach((i) => markUsed(ctx, i.exercise)));
  const { blocks, items } = flatten(circuits);

  addStrengthToFill(mainSeconds - spent, nth + 1, ctx, items, blocks);
  return { title: FUNCTIONAL_TITLES[nth % FUNCTIONAL_TITLES.length], exercises: items, blocks };
}

// ─── Pilates & low impact ───────────────────────────────────────────────

const LOW_IMPACT_BLOCKS: { label: string; stations: Station[] }[] = [
  { label: 'Core control', stations: ['pilates', 'pilates', 'core', 'pilates'] },
  { label: 'Glutes & hips', stations: ['glutes', 'glutes', 'squat', 'glutes'] },
  { label: 'Back & posture', stations: ['back', 'back', 'core', 'push'] },
  { label: 'Total body', stations: ['hold', 'push', 'glutes', 'core'] },
];
const LOW_IMPACT_TITLES = ['Pilates — Core Control', 'Pilates — Glutes & Hips', 'Pilates — Back & Posture', 'Pilates — Total Body'];

export function buildLowImpactDay(nth: number, ctx: BuildContext, recovery = false): CircuitDay {
  const pool = circuitPool(ctx, 'low_impact');
  const used = new Set<string>();
  const mainSeconds = ctx.budget.main * 60;
  // A recovery day stays light: two short circuits and an easy walk or ride
  const blockCount = recovery ? Math.min(2, Math.max(1, Math.round(mainSeconds / (10 * 60)))) : Math.min(4, Math.max(1, Math.round(mainSeconds / (10 * 60))));
  const holdSeconds = ctx.level === 'beginner' ? 20 : ctx.level === 'intermediate' ? 30 : 45;
  const reps = ctx.level === 'beginner' ? 8 : ctx.level === 'intermediate' ? 10 : 12;

  const circuits: Circuit[] = [];
  for (let b = 0; b < blockCount; b++) {
    const recipe = LOW_IMPACT_BLOCKS[(nth + b) % LOW_IMPACT_BLOCKS.length];
    const moves = fillStations(recipe.stations, pool, ctx, used);
    if (moves.length === 0) break;
    moves.forEach((m) => used.add(m.id));

    const block: WorkoutBlock = {
      id: `circuit-${LETTERS[b]}`,
      label: recipe.label,
      format: 'circuit',
      restBetweenRounds: 45,
      note: 'Slow and controlled. 15s between moves, 45s after each round.',
    };
    const blockItems: WorkoutExerciseItem[] = moves.map((ex) => {
      const timed = parseSeconds(ex.defaultReps) !== null && !/pumps/.test(ex.defaultReps);
      const dose = /pumps/.test(ex.defaultReps)
        ? { reps: ex.defaultReps }
        : timed
        ? { reps: `${holdSeconds}s${ex.perSide ? ' each side' : ''}`, workSeconds: holdSeconds * (ex.perSide ? 2 : 1) }
        : { reps: ex.perSide ? `${reps} each side` : `${reps}` };
      return {
        exercise: ex,
        sets: 2,
        ...dose,
        restSeconds: 15,
        intensityNote: ex.cue ?? 'Move slowly and breathe out on the effort.',
        block: block.id,
      };
    });
    circuits.push({ block, items: blockItems });
  }
  const spent = fitRounds(circuits, mainSeconds, 2, recovery ? 2 : 3);
  circuits.forEach((c) => c.items.forEach((i) => markUsed(ctx, i.exercise)));
  const { blocks, items } = flatten(circuits);

  // Long sessions: an easy, steady walk, ride or glide for part of the rest
  const left = mainSeconds - spent;
  if (left >= 10 * 60) {
    const steady = pickBest(
      ctx.usable.filter((ex) => isSteadyCardio(ex) && !ex.highImpact),
      ctx,
      new Set(),
      (ex) => (ex.id === 'brisk-walk' || ex.equipment === 'machine' ? 1 : 0)
    );
    if (steady) {
      const minutes = Math.min(recovery ? 25 : 30, Math.floor(left / 60 / 5) * 5);
      markUsed(ctx, steady);
      blocks.push({ id: 'steady', label: 'Easy cardio', format: 'steady', note: 'Easy pace: you can talk in full sentences.' });
      items.push({ exercise: steady, sets: 1, reps: `${minutes} min`, workSeconds: minutes * 60, restSeconds: 0, block: 'steady', intensityNote: 'Easy pace, nose breathing if you can.' });
    }
  }

  const named = LOW_IMPACT_TITLES[nth % LOW_IMPACT_TITLES.length];
  const title = recovery ? named.replace('Pilates', 'Active Recovery') : named;
  return { title, exercises: items, blocks };
}

// ─── Shared: strength work for the time a circuit day leaves ──────────────

/**
 * Circuits are kept to a sensible length. A long session gets the rest as strength work:
 * a full-body set of lifts for 15+ minutes, or a short core and pull superset for less.
 */
function addStrengthToFill(seconds: number, nth: number, ctx: BuildContext, items: WorkoutExerciseItem[], blocks: WorkoutBlock[]) {
  if (seconds < 8 * 60) return;
  const minutes = Math.floor(seconds / 60);
  const base = FULL_BODY_DAYS[nth % FULL_BODY_DAYS.length];
  // Balance the session: movements the circuits already worked twice or more go last and are optional,
  // so the lifts train what the circuits did not
  const worked = new Map<string, number>();
  items.forEach((i) => i.exercise.movementPattern && worked.set(i.exercise.movementPattern, (worked.get(i.exercise.movementPattern) ?? 0) + 1));
  const tired = (s: { pattern: string }) => (worked.get(s.pattern) ?? 0) >= 2;
  const template = {
    ...base,
    slots: [
      ...base.slots.filter((s) => !tired(s)),
      ...base.slots.filter(tired).map((s) => ({ ...s, isEssential: false })),
    ],
  };
  const strength = buildStrengthDay(template, ctx, {
    mainMinutes: minutes,
    maxExercises: Math.max(2, Math.min(6, Math.round(minutes / 8))),
    exclude: new Set(items.map((i) => i.exercise.id)),
    // Heavy barbell work after hard circuits invites poor form: moderate lifts instead
    lightOnly: true,
  });
  // Never run over: drop the last lifts until the block fits the time left
  const total = () =>
    strength.blocks.reduce((sum, b) => sum + estimateBlockSeconds(b, strength.exercises.filter((x) => (x.block ?? 'main') === b.id)), 0);
  while (strength.exercises.length > 1 && total() > seconds * 1.1) {
    const last = strength.exercises.pop()!;
    const blockId = last.block ?? 'main';
    if (!strength.exercises.some((x) => (x.block ?? 'main') === blockId)) strength.blocks = strength.blocks.filter((b) => b.id !== blockId);
  }
  if (total() > seconds * 1.25) return;
  // A superset left with one move is just straight sets
  strength.blocks = strength.blocks.map((b) =>
    b.format === 'superset' && strength.exercises.filter((x) => x.block === b.id).length < 2
      ? { id: b.id, label: 'Accessories', format: 'straight' as const }
      : b
  );
  const prefix = 'strength-';
  strength.blocks.forEach((b, i) =>
    blocks.push({ ...b, id: prefix + b.id, label: i === 0 ? (minutes >= 15 ? 'Strength' : 'Strength finisher') : b.label })
  );
  strength.exercises.forEach((x) => items.push({ ...x, block: prefix + (x.block ?? 'main') }));
}

export const isCircuitStyle = (style: WorkoutStyle) => style === 'hiit' || style === 'functional' || style === 'low_impact';
