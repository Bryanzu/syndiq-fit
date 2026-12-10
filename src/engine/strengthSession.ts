import type { Exercise, MuscleGroup, WorkoutBlock, WorkoutExerciseItem } from '@/types/workout';
import type { DayTemplate, TemplateSlot } from '@/data/templates';
import { isMainExercise } from '@/data/exercises';
import { isExerciseAvailable, isBodyweightOnlyEquipment, normalizeEquipmentSet } from './equipmentFilter';
import { isContraindicated, getInjurySubstitutionReason, findSafeAlternative } from './injuryRules';
import { adaptExerciseVolume, getTargetExerciseCount } from './volumeRules';
import { LOWER_BODY_MUSCLES, gluteKneeRank, gluteSlotScore, usesGluteFocus, withGluteSlot } from './gluteFocus';
import { isSteadyCardio } from './styleRules';
import { estimateMainSeconds } from './sessionTiming';
import { AXIAL_SPINAL_LOAD_IDS, BuildContext, ENHANCED_EXERCISES, getEnhancedExercise, markUsed } from './sessionContext';

/**
 * A strength (or full-body) session: one exercise per template slot, ranked by goal, level,
 * kit and weekly variety, then fitted to the time left after the warm-up and cool-down.
 */

const MAIN_EXERCISES = ENHANCED_EXERCISES.filter(isMainExercise);

export interface StrengthDay {
  exercises: WorkoutExerciseItem[];
  blocks: WorkoutBlock[];
  focusMuscles: MuscleGroup[];
}

export interface StrengthOptions {
  /** Minutes for the lifts, when only part of the session is strength work */
  mainMinutes?: number;
  maxExercises?: number;
  /** Already in the session */
  exclude?: Set<string>;
  /** After hard circuit work: no heavy main lifts (tier 1) while a lighter move fits the slot */
  lightOnly?: boolean;
}

export function buildStrengthDay(dayTemplate: DayTemplate, ctx: BuildContext, options: StrengthOptions = {}): StrengthDay {
  const { profile } = ctx;
  const gluteFocus = usesGluteFocus(profile);
  const targetExerciseCount = options.maxExercises ?? getTargetExerciseCount(profile.duration);
  const selectedIds = new Set<string>(options.exclude ?? []);
  const items: WorkoutExerciseItem[] = [];
  const essentialIds = new Set<string>();

  const prefersLoaded = !isBodyweightOnlyEquipment(profile.availableEquipment);
  const owned = [...normalizeEquipmentSet(profile.availableEquipment ?? [])];
  const ownsMachines = owned.some((id) => id.includes('machine') && id !== 'rowing_machine');
  const ownsKettlebells = owned.some((id) => id.startsWith('kettlebell'));
  // 0 = loaded movement on gear the person has, 1 = floor-only bodyweight, 2 = improvised substitute
  const equipmentFitRank = (ex: Exercise): number => {
    if (ex.equipment === 'machine' && !ownsMachines) return 2;
    if (ex.equipment === 'kettlebell' && !ownsKettlebells) return 2;
    return ex.isStrictBodyweight ? 1 : 0;
  };

  let activeSlots: TemplateSlot[] = [...dayTemplate.slots];

  // Glute focus (asked for, never assumed): lower-body days get a glute-led slot. The first of
  // the week is a main lift; later ones rotate through bridges, pull-throughs and swings.
  const dayTrainsLowerBody = dayTemplate.focusMuscles.some((m) => LOWER_BODY_MUSCLES.includes(m));
  if (gluteFocus && dayTrainsLowerBody) {
    const mainLift = (ctx.counters.gluteSlots ?? 0) === 0 && !ctx.newLifter;
    activeSlots = withGluteSlot(activeSlots, mainLift ? 1 : 2);
    ctx.counters.gluteSlots = (ctx.counters.gluteSlots ?? 0) + 1;
  }

  // Number of exercises from the session length: essential slots first
  if (activeSlots.length > targetExerciseCount) {
    const essential = activeSlots.filter((s) => s.isEssential);
    const optional = activeSlots.filter((s) => !s.isEssential);
    activeSlots = [...essential, ...optional].slice(0, targetExerciseCount);
  } else if (activeSlots.length < targetExerciseCount) {
    // Long sessions ask for more exercises than the template has: accessories that round the day out
    for (const extra of accessorySlots(activeSlots)) {
      if (activeSlots.length >= targetExerciseCount) break;
      activeSlots.push(extra);
    }
  }

  for (const slot of activeSlots) {
    let chosen: Exercise | undefined;
    let isSubstituted = false;
    let substitutionReason: string | undefined;

    // Why a safety-net pick was needed: an injury, if it ruled out a movement the person has the gear for
    const fallbackReason = (): string => {
      const blocked = MAIN_EXERCISES.find(
        (ex) =>
          ex.movementPattern === slot.pattern &&
          isExerciseAvailable(ex, profile.availableEquipment) &&
          isContraindicated(ex, profile.injuries)
      );
      return blocked ? getInjurySubstitutionReason(blocked, profile.injuries) : 'Swapped to fit your equipment';
    };

    let candidates = ctx.usable.filter(
      (ex) => !selectedIds.has(ex.id) && ex.movementPattern === slot.pattern && !isSteadyCardio(ex)
    );
    // Someone who has never trained gets no advanced moves while an easier one fits the slot
    if (ctx.newLifter) {
      const easier = candidates.filter((ex) => ex.difficulty !== 'advanced');
      if (easier.length > 0) candidates = easier;
    }
    if (options.lightOnly) {
      const lighter = candidates.filter((ex) => (ex.tier ?? 3) !== 1);
      if (lighter.length > 0) candidates = lighter;
    }

    if (candidates.length > 0) {
      candidates.sort((a, b) => {
        // Glute focus: the glute slot goes to a glute-led movement, the second knee slot to a lunge
        if (gluteFocus) {
          const diff = gluteSlotScore(b, slot) - gluteSlotScore(a, slot);
          if (diff !== 0) return diff;
        }

        // Goal priority (muscles asked for > main goal > second goals)
        const goalDiff =
          getGoalPriorityScore(b, profile.goal, profile.secondaryGoals, profile.musclePreferences) -
          getGoalPriorityScore(a, profile.goal, profile.secondaryGoals, profile.musclePreferences);
        if (goalDiff !== 0) return goalDiff;

        // Beginners: technical lifts only when nothing simpler fits
        if (ctx.level === 'beginner') {
          const hard = Number(a.difficulty === 'advanced') - Number(b.difficulty === 'advanced');
          if (hard !== 0) return hard;
        }

        if (slot.tierPreference) {
          const tierDiff = Math.abs((a.tier || 2) - slot.tierPreference) - Math.abs((b.tier || 2) - slot.tierPreference);
          if (tierDiff !== 0) return tierDiff;
        }

        // With kit available, loaded movements beat floor-only ones for strength slots;
        // movements only possible by improvising with other gear rank last
        if (prefersLoaded && slot.pattern !== 'core' && slot.pattern !== 'conditioning') {
          const rankDiff = equipmentFitRank(a) - equipmentFitRank(b);
          if (rankDiff !== 0) return rankDiff;
        }

        // Weekly variety: prefer movements not yet used on earlier days
        const usedDiff = (ctx.weeklyUsage.get(a.id) || 0) - (ctx.weeklyUsage.get(b.id) || 0);
        if (usedDiff !== 0) return usedDiff;

        // New lifters: machines and dumbbells before barbells
        if (ctx.newLifter) {
          const order = (ex: Exercise) => (ex.equipment === 'machine' ? 0 : ex.equipment === 'dumbbell' ? 1 : ex.equipment === 'barbell' ? 3 : 2);
          const eqDiff = order(a) - order(b);
          if (eqDiff !== 0) return eqDiff;
        }

        // Advanced strength: barbell compounds first
        if (profile.experience === 'advanced' && (profile.goal === 'build_strength' || profile.goal === 'overall_strength')) {
          const bar = Number(b.equipment === 'barbell') - Number(a.equipment === 'barbell');
          if (bar !== 0) return bar;
        }

        const muscleDiff =
          Number(b.primaryMuscles.some((m) => slot.preferredMuscles.includes(m))) -
          Number(a.primaryMuscles.some((m) => slot.preferredMuscles.includes(m)));
        if (muscleDiff !== 0) return muscleDiff;

        if (gluteFocus && slot.pattern === 'quad_dominant') {
          const rank = gluteKneeRank(a, profile.experience) - gluteKneeRank(b, profile.experience);
          if (rank !== 0) return rank;
        }
        return 0;
      });
      chosen = candidates[0];
    } else {
      // No direct fit: start from the ideal move for the slot and find a safe alternative to it
      const ideal = MAIN_EXERCISES.find((ex) => ex.movementPattern === slot.pattern && !selectedIds.has(ex.id));
      if (ideal) {
        const alt = findSafeAlternative(ideal, profile.injuries, profile.availableEquipment, getEnhancedExercise);
        if (alt && !selectedIds.has(alt.id) && ctx.isUsable(alt)) {
          chosen = alt;
          isSubstituted = true;
          substitutionReason =
            ctx.isSenior && AXIAL_SPINAL_LOAD_IDS.has(ideal.id)
              ? 'Swapped to go easier on your spine'
              : getInjurySubstitutionReason(ideal, profile.injuries);
        }
      }
    }

    // Safety net: any usable move for the slot's muscles, then for the day's muscles or core
    if (!chosen) {
      chosen = ctx.usable.find(
        (ex) => !selectedIds.has(ex.id) && !isSteadyCardio(ex) && ex.primaryMuscles.some((m) => slot.preferredMuscles.includes(m))
      );
      if (chosen) {
        isSubstituted = true;
        substitutionReason = fallbackReason();
      }
    }
    if (!chosen) {
      chosen = ctx.usable.find(
        (ex) =>
          !selectedIds.has(ex.id) &&
          !isSteadyCardio(ex) &&
          (ex.primaryMuscles.some((m) => dayTemplate.focusMuscles.includes(m)) || ex.movementPattern === 'core')
      );
      if (chosen) {
        isSubstituted = true;
        substitutionReason = fallbackReason();
      }
    }

    if (chosen) {
      selectedIds.add(chosen.id);
      if (slot.isEssential) essentialIds.add(chosen.id);
      markUsed(ctx, chosen);
      const volume = adaptExerciseVolume(chosen, profile);
      items.push({
        exercise: chosen,
        sets: volume.sets,
        reps: volume.reps,
        restSeconds: volume.restSeconds,
        intensityNote: volume.intensityNote,
        isSubstituted,
        substitutionReason,
      });
    }
  }

  const { exercises, blocks } = fitStrengthToTime(items, ctx, essentialIds, (options.mainMinutes ?? ctx.budget.main) * 60);
  return { exercises, blocks, focusMuscles: dayTemplate.focusMuscles };
}

/**
 * Fits the main workout into the time left after warming up and cooling down:
 * 1. pair accessories into supersets (never the first, heaviest lift),
 * 2. take a set off accessories (never below 2),
 * 3. drop the last optional accessory.
 * A session well under time gets extra sets on its lifts instead.
 */
function fitStrengthToTime(
  input: WorkoutExerciseItem[],
  ctx: BuildContext,
  essentialIds: Set<string>,
  target: number
): { exercises: WorkoutExerciseItem[]; blocks: WorkoutBlock[] } {
  let items = input.map((i) => ({ ...i }));
  // Pair key per item: items sharing one run as a superset
  let pairOf = new Map<WorkoutExerciseItem, number>();

  const build = () => assignBlocks(items, pairOf);
  const estimate = () => estimateMainSeconds({ exercises: items, ...build() });

  // 1. Supersets, one pair at a time, from the end of the session
  let pairCount = 0;
  while (estimate() > target * 1.03) {
    const pair = findSupersetPair(items, pairOf);
    if (!pair) break;
    const [i, j] = pair;
    const partner = items[j];
    items = [...items.slice(0, j), ...items.slice(j + 1)];
    items.splice(i + 1, 0, partner);
    pairOf = new Map(pairOf);
    pairOf.set(items[i], pairCount);
    pairOf.set(partner, pairCount);
    const rounds = Math.max(items[i].sets, partner.sets);
    items[i].sets = rounds;
    partner.sets = rounds;
    pairCount++;
  }

  // 2. One set fewer on accessories, last first
  let trimmed = true;
  while (estimate() > target * 1.05 && trimmed) {
    trimmed = false;
    for (let k = items.length - 1; k >= 1; k--) {
      const item = items[k];
      if (item.sets <= 2) continue;
      const pairKey = pairOf.get(item);
      const group = pairKey === undefined ? [item] : items.filter((x) => pairOf.get(x) === pairKey);
      group.forEach((g) => (g.sets -= 1));
      trimmed = true;
      if (estimate() <= target * 1.05) break;
    }
  }

  // 3. Still long: drop optional accessories from the end, keeping at least three exercises
  while (estimate() > target * 1.1 && items.length > 3) {
    const k = [...items.keys()].reverse().find((idx) => idx > 0 && !essentialIds.has(items[idx].exercise.id));
    if (k === undefined) break;
    const removed = items[k];
    const pairKey = pairOf.get(removed);
    items = items.filter((x) => x !== removed);
    if (pairKey !== undefined) {
      pairOf = new Map([...pairOf].filter(([x]) => x !== removed));
      // Its partner goes back to straight sets
      items.filter((x) => pairOf.get(x) === pairKey).forEach((x) => pairOf.delete(x));
    }
  }

  // Under time: add a set at a time, big lifts first, up to a sensible cap
  if (estimate() < target * 0.88) {
    const cap = (item: WorkoutExerciseItem) => {
      if (ctx.newLifter) return 3;
      if (ctx.isSenior) return 4;
      return (item.exercise.tier || 3) <= 2 ? 5 : 4;
    };
    let added = true;
    while (added && estimate() < target * 0.95) {
      added = false;
      for (const item of items) {
        if (pairOf.has(item) || item.sets >= cap(item)) continue;
        item.sets += 1;
        added = true;
        if (estimate() >= target * 0.95) break;
      }
    }
  }

  const { blocks, ids } = build();
  return { exercises: items.map((item, idx) => ({ ...item, block: ids[idx] })), blocks };
}

/** Two accessories that can share a superset: different movements, different main muscles */
function findSupersetPair(items: WorkoutExerciseItem[], pairOf: Map<WorkoutExerciseItem, number>): [number, number] | null {
  const free = (k: number) => k >= 1 && !pairOf.has(items[k]) && (items[k].exercise.tier ?? 3) >= 2 && !isSteadyCardio(items[k].exercise);
  for (let j = items.length - 1; j >= 2; j--) {
    if (!free(j)) continue;
    for (let i = j - 1; i >= 1; i--) {
      if (!free(i)) continue;
      const a = items[i].exercise;
      const b = items[j].exercise;
      if (a.movementPattern === b.movementPattern) continue;
      if (a.primaryMuscles.some((m) => b.primaryMuscles.includes(m))) continue;
      // Two heavy compounds back to back is too much; one of the pair must be an accessory
      if ((a.tier ?? 3) === 2 && (b.tier ?? 3) === 2) continue;
      return [i, j];
    }
  }
  return null;
}

const LETTERS = 'ABCDEFGH';

/** Groups items into blocks: runs of straight sets, and each superset pair */
function assignBlocks(
  items: WorkoutExerciseItem[],
  pairOf: Map<WorkoutExerciseItem, number>
): { blocks: WorkoutBlock[]; ids: string[] } {
  const blocks: WorkoutBlock[] = [];
  const ids: string[] = [];
  let supersets = 0;
  let straightRuns = 0;
  items.forEach((item, idx) => {
    const pairKey = pairOf.get(item);
    const prev = idx > 0 ? items[idx - 1] : undefined;
    const continues = prev && (pairKey === undefined ? !pairOf.has(prev) : pairOf.get(prev) === pairKey);
    if (!continues) {
      if (pairKey === undefined) {
        const first = straightRuns === 0;
        straightRuns++;
        blocks.push({ id: first ? 'main' : `straight-${straightRuns}`, label: first ? 'Main lifts' : 'Accessories', format: 'straight' });
      } else {
        const members = items.filter((x) => pairOf.get(x) === pairKey);
        const rest = Math.min(120, Math.max(60, ...members.map((m) => m.restSeconds)));
        blocks.push({
          id: `superset-${LETTERS[supersets]}`,
          label: `Superset ${LETTERS[supersets]}`,
          format: 'superset',
          rounds: Math.max(...members.map((m) => m.sets)),
          restBetweenRounds: rest,
          note: `Do one set of each back to back, then rest ${rest}s.`,
        });
        supersets++;
      }
    }
    ids.push(blocks[blocks.length - 1].id);
  });
  return { blocks, ids };
}

/**
 * Extra slots for long sessions, in order: arms after the day's pulling and pressing, rear and
 * side delts, calves or hamstrings after leg work, core; then a lighter second variation of the
 * day's main lifts. Isolation work and core are never doubled, so no two lateral raises.
 */
function accessorySlots(slots: TemplateSlot[]): TemplateSlot[] {
  const patterns = new Set<string>(slots.map((s) => s.pattern));
  const out: TemplateSlot[] = [];
  const add = (pattern: TemplateSlot['pattern'], preferredMuscles: TemplateSlot['preferredMuscles']) => {
    if (patterns.has(pattern)) return;
    patterns.add(pattern);
    out.push({ pattern, preferredMuscles, isEssential: false, tierPreference: 3 });
  };
  const pushes = slots.some((s) => s.pattern === 'horizontal_push' || s.pattern === 'vertical_push');
  const pulls = slots.some((s) => s.pattern === 'horizontal_pull' || s.pattern === 'vertical_pull');
  const legs = slots.some((s) => s.pattern === 'quad_dominant' || s.pattern === 'hip_hinge');
  if (pulls) add('isolation_biceps', ['biceps']);
  if (pushes) add('isolation_triceps', ['triceps']);
  if (pushes || pulls) add('isolation_delts', ['rear_delts', 'side_delts']);
  if (legs) add('isolation_legs', ['calves', 'hamstrings']);
  add('core', ['abs', 'obliques']);
  const compounds = ['quad_dominant', 'hip_hinge', 'horizontal_push', 'horizontal_pull', 'vertical_push', 'vertical_pull'];
  for (const s of slots) {
    if (s.isEssential && compounds.includes(s.pattern)) out.push({ ...s, isEssential: false, tierPreference: 2 });
  }
  return out;
}

function getGoalPriorityScore(
  exercise: Exercise,
  primaryGoal: string,
  secondaryGoals?: string[],
  userPreferences?: MuscleGroup[]
): number {
  if (userPreferences && userPreferences.length > 0 && exercise.primaryMuscles.some((m) => userPreferences.includes(m))) {
    return 3;
  }
  if (matchesGoal(exercise, primaryGoal)) return 2;
  if (secondaryGoals && secondaryGoals.some((sg) => matchesGoal(exercise, sg))) return 1;
  return 0;
}

function matchesGoal(exercise: Exercise, goal: string): boolean {
  const pm = exercise.primaryMuscles;
  if (goal === 'chest_emphasis' && pm.includes('chest')) return true;
  if (goal === 'back_emphasis' && (pm.includes('lats') || pm.includes('upper_back'))) return true;
  if (goal === 'shoulder_emphasis' && (pm.includes('front_delts') || pm.includes('side_delts'))) return true;
  if (goal === 'arm_emphasis' && (pm.includes('biceps') || pm.includes('triceps'))) return true;
  if (goal === 'leg_emphasis' && (pm.includes('quads') || pm.includes('hamstrings'))) return true;
  if (goal === 'glute_emphasis' && (pm.includes('glutes') || pm.includes('hamstrings'))) return true;
  if (goal === 'core_emphasis' && (pm.includes('abs') || pm.includes('obliques'))) return true;
  if (goal === 'lean_toned' && (pm.includes('glutes') || pm.includes('abs'))) return true;
  if ((goal === 'build_strength' || goal === 'overall_strength') && exercise.tier === 1) return true;
  if ((goal === 'muscle_building' || goal === 'beginner_strength') && (exercise.tier === 1 || exercise.tier === 2)) return true;
  if (goal === 'athletic_performance' && (exercise.tier === 1 || exercise.movementPattern === 'conditioning' || exercise.movementPattern === 'carry')) {
    return true;
  }
  // Fat loss and endurance keep the main lifts: heavy work holds on to muscle
  if ((goal === 'fat_loss' || goal === 'endurance') && exercise.movementPattern === 'conditioning') return true;
  return false;
}
