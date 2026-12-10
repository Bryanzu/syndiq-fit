import type { MuscleGroup, WorkoutBlock, WorkoutDay, WorkoutExerciseItem, WorkoutProgram, WorkoutStyle } from '@/types/workout';
import type { UserProfile } from '@/types/questionnaire';
import { resolveTrainingFrequency } from './volumeRules';
import { validateWorkoutProgram } from './workoutValidator';
import { BuildContext, createContext } from './sessionContext';
import { planWeek, PlannedDay } from './weekPlanner';
import { buildStrengthDay } from './strengthSession';
import { buildFunctionalDay, buildHiitDay, buildLowImpactDay } from './circuitSessions';
import { buildCardioDay } from './cardioSession';
import { buildCooldown, buildWarmup } from './warmupCooldown';
import { buildProgressionPlan } from './progression';
import { estimateDayMinutes, routineSeconds, timeBudget } from './sessionTiming';
import { resolveStyles, sessionMinutes, STYLE_LABELS, STYLE_PURPOSE } from './styleRules';
import { equipmentNeededFor } from './equipmentNames';

/**
 * Builds a person's weekly program.
 *
 * 1. Plan the week from the styles they chose, their number of days and their level.
 * 2. Build each day: strength and full-body days fill movement slots; HIIT, functional and
 *    low-impact days are timed or rep circuits; cardio days are steady efforts or intervals.
 *    Every choice checks kit, injuries, dislikes, impact, age and level.
 * 3. Add a warm-up and a cool-down made for that session, and fit the whole thing to the time.
 * 4. Attach the four-week progression and check the result.
 *
 * Deterministic: the same answers always give the same program.
 */
export function generateWorkoutProgram(profile: UserProfile): WorkoutProgram {
  const ctx = createContext(profile);
  const styles = resolveStyles(profile);
  const frequency = resolveTrainingFrequency(profile.frequency, profile.experience, profile.goal, profile.age);
  const plan = planWeek(styles, frequency, ctx);
  // With HIIT in the week, cardio days stay steady: the hard efforts are already covered
  const steadyCardioOnly = styles.includes('hiit');

  const days = plan.map((planned, index) => buildDay(planned, index, ctx, steadyCardioOnly));

  const goal = getGoalLabel(profile.goal);
  const secondaryDesc =
    profile.secondaryGoals && profile.secondaryGoals.length > 0
      ? ` Also working on: ${profile.secondaryGoals.map(getGoalLabel).join(', ').toLowerCase()}.`
      : '';
  const legacyShape = styles.length === 1 && styles[0] === 'strength';
  const styleName = styles.length <= 2 ? styles.map((s) => STYLE_LABELS[s]).join(' + ') : 'Mixed training';

  const program: WorkoutProgram = {
    id: `syndiq-${Date.now()}`,
    name: legacyShape ? `${goal} · ${frequency} days a week` : `${goal} · ${styleName}`,
    description: `${frequency} days a week, ${profile.duration}-minute sessions with a warm-up and cool-down.${secondaryDesc}`,
    userProfile: profile,
    days,
    createdAt: new Date().toISOString(),
    styles,
    goalSummary: `${goal}: ${describeWeek(plan)}.`,
    progression: buildProgressionPlan(styles, ctx.level),
    version: 2,
  };

  const validation = validateWorkoutProgram(program);
  if (!validation.isValid) {
    console.warn('Syndiq fit Program Validation Issues:', validation.errors);
  }
  return program;
}

function buildDay(planned: PlannedDay, index: number, ctx: BuildContext, steadyCardioOnly: boolean): WorkoutDay {
  let title: string;
  let exercises: WorkoutExerciseItem[];
  let blocks: WorkoutBlock[];
  let focusMuscles: MuscleGroup[] | undefined;
  let purpose = STYLE_PURPOSE[planned.style];

  // Each day is built for its own length: the time chosen, or the most that suits the level
  const targetMinutes = sessionMinutes(planned.style, ctx.profile.experience, ctx.profile.duration);
  ctx.budget = timeBudget(targetMinutes);

  switch (planned.style) {
    case 'strength':
    case 'full_body': {
      const template = planned.template!;
      const day = buildStrengthDay(template, ctx);
      title = cleanTitle(template.title);
      ({ exercises, blocks } = day);
      focusMuscles = day.focusMuscles;
      purpose = `${STYLE_PURPOSE[planned.style]} Focus: ${readableMuscles(day.focusMuscles.slice(0, 3))}.`;
      break;
    }
    case 'hiit':
      ({ title, exercises, blocks } = buildHiitDay(planned.nth, ctx));
      break;
    case 'functional':
      ({ title, exercises, blocks } = buildFunctionalDay(planned.nth, ctx));
      break;
    case 'low_impact':
      ({ title, exercises, blocks } = buildLowImpactDay(planned.nth, ctx, planned.recovery));
      if (planned.recovery) purpose = 'An easier day to recover: core, glutes and mobility with no jumping.';
      break;
    case 'cardio': {
      const day = buildCardioDay(planned.nth, ctx, steadyCardioOnly || Boolean(planned.recovery));
      ({ title, exercises, blocks } = day);
      purpose = planned.recovery
        ? 'An easy day to recover: steady cardio at a pace you could hold while talking.'
        : day.kind === 'steady'
        ? 'Build your aerobic base at an easy, steady pace you could hold while talking.'
        : 'Push your fitness with hard efforts and easy recoveries.';
      break;
    }
  }

  const session = { style: planned.style, exercises };
  const warmup = buildWarmup(session, ctx.budget.warmup, ctx);
  const cooldown = buildCooldown(session, ctx.budget.cooldown, ctx);

  const day: WorkoutDay = {
    dayNumber: index + 1,
    title,
    focusMuscles: focusMuscles ?? topMuscles(exercises),
    estimatedDuration: 0,
    exercises,
    style: planned.style,
    purpose,
    difficulty: ctx.level,
    equipmentNeeded: equipmentNeededFor(
      [...exercises.map((i) => i.exercise), ...warmup.map((i) => i.exercise)],
      planned.style
    ),
    blocks,
    warmup,
    cooldown,
    warmupMinutes: Math.max(1, Math.round(routineSeconds(warmup) / 60)),
    cooldownMinutes: Math.max(1, Math.round(routineSeconds(cooldown) / 60)),
    targetMinutes,
    ...(targetMinutes < ctx.profile.duration
      ? {
          timeNote: `Built for about ${targetMinutes} minutes, not ${ctx.profile.duration}: at your level, a longer ${STYLE_IN_SENTENCE[planned.style]} session adds tiredness rather than results. Use spare time for a walk or extra stretching.`,
        }
      : {}),
  };
  day.estimatedDuration = estimateDayMinutes(day);
  // Well short of the time with nothing sensible left to add: say so rather than pad it out
  if (!day.timeNote && day.estimatedDuration < targetMinutes * 0.85) {
    const limits = ctx.profile.injuries.some((i) => i !== 'none') ? 'your equipment and injuries' : 'your equipment';
    day.timeNote = `About ${day.estimatedDuration} minutes: that covers the useful moves for ${limits} without filler. Add a walk or a longer stretch if you want the full ${targetMinutes}.`;
  }
  return day;
}

/** "Day 1 — Upper Body Heavy Push & Pull" → "Upper Body Heavy Push & Pull": days get their number from their place */
const cleanTitle = (title: string) => title.replace(/^Day \d+\s*[—–-]\s*/, '');

function topMuscles(items: WorkoutExerciseItem[]): MuscleGroup[] {
  const weight = new Map<MuscleGroup, number>();
  for (const item of items) item.exercise.primaryMuscles.forEach((m) => weight.set(m, (weight.get(m) ?? 0) + item.sets));
  return [...weight.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([m]) => m);
}

const MUSCLE_NAMES: Partial<Record<MuscleGroup, string>> = {
  upper_back: 'upper back',
  lower_back: 'lower back',
  front_delts: 'shoulders',
  side_delts: 'shoulders',
  rear_delts: 'rear shoulders',
  abs: 'core',
};
function readableMuscles(muscles: MuscleGroup[]): string {
  const names = [...new Set(muscles.map((m) => MUSCLE_NAMES[m] ?? m))];
  return names.length <= 1 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

/** Styles as they read mid-sentence: "2 HIIT days", "1 Pilates and low-impact day" */
const STYLE_IN_SENTENCE: Record<WorkoutStyle, string> = {
  strength: 'strength',
  hiit: 'HIIT',
  full_body: 'full-body',
  functional: 'functional',
  cardio: 'cardio',
  low_impact: 'Pilates and low-impact',
};

function describeWeek(plan: PlannedDay[]): string {
  const counts = new Map<WorkoutStyle, number>();
  plan.forEach((p) => counts.set(p.style, (counts.get(p.style) ?? 0) + 1));
  const parts = [...counts.entries()].map(([s, n]) => `${n} ${STYLE_IN_SENTENCE[s]} ${n === 1 ? 'day' : 'days'}`);
  return parts.length <= 1 ? parts.join('') : `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`;
}

export function getGoalLabel(goal: string): string {
  const map: Record<string, string> = {
    fat_loss: 'Lose fat',
    muscle_building: 'Build muscle',
    lean_toned: 'Lean and toned',
    general_fitness: 'General fitness',
    build_strength: 'Max strength',
    overall_strength: 'All-round strength',
    beginner_strength: 'Starter strength',
    chest_emphasis: 'Bigger chest',
    back_emphasis: 'Wider back',
    shoulder_emphasis: 'Broader shoulders',
    arm_emphasis: 'Bigger arms',
    leg_emphasis: 'Stronger legs',
    glute_emphasis: 'Glutes',
    core_emphasis: 'Core',
    endurance: 'Endurance',
    maintain_fitness: 'Stay in shape',
    athletic_performance: 'Athletic',
  };
  return map[goal] || 'Your program';
}
