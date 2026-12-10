import type { Exercise, WorkoutStyle } from '@/types/workout';

/** Readable names for kit an exercise lists in `needs` */
const KIT_NAMES: Record<string, string> = {
  treadmill: 'Treadmill',
  stationary_bike: 'Exercise bike',
  rowing_machine: 'Rowing machine',
  elliptical: 'Elliptical',
  stair_climber: 'Stair climber',
  plyo_box: 'Plyo box',
  medicine_ball: 'Medicine ball',
  jump_rope: 'Jump rope',
  skip_rope: 'Jump rope',
  kettlebells: 'Kettlebell',
  dumbbells: 'Dumbbells',
  resistance_bands: 'Resistance band',
};

const BENCH_IDS = new Set([
  'barbell-bench-press',
  'incline-barbell-press',
  'close-grip-bench-press',
  'dumbbell-bench-press',
  'incline-dumbbell-press',
  'dumbbell-fly',
  'dumbbell-row',
  'chest-supported-row',
  'incline-dumbbell-curl',
  'hip-thrust',
  'skull-crusher',
  'bulgarian-split-squat',
  'step-up',
  'bench-dip',
]);

const humanize = (id: string) => id.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase());

/** The kit one exercise needs, as names a person would use */
export function kitFor(ex: Exercise): string[] {
  const out: string[] = [];
  if (ex.needs) out.push(...ex.needs.map((group) => KIT_NAMES[group[0]] ?? humanize(group[0])));
  if (ex.id.startsWith('band-')) out.push('Resistance band');
  if (['pull-up', 'chin-up', 'hanging-leg-raise', 'hanging-knee-raise'].includes(ex.id)) out.push('Pull-up bar');
  if (ex.id === 'chest-dip') out.push('Dip station');
  if (ex.id === 'inverted-row') out.push('Low bar or rings');
  if (BENCH_IDS.has(ex.id)) out.push('Bench');
  if (!ex.needs) {
    if (ex.equipment === 'barbell') out.push('Barbell');
    else if (ex.equipment === 'dumbbell') out.push('Dumbbells');
    else if (ex.equipment === 'kettlebell') out.push('Kettlebell or dumbbell');
    else if (ex.equipment === 'cable') out.push('Cable machine');
    else if (ex.equipment === 'machine') out.push('Gym machines');
  }
  return out;
}

/** Everything a session needs, or "No equipment" */
export function equipmentNeededFor(exercises: Exercise[], style?: WorkoutStyle): string[] {
  const kit = new Set<string>();
  exercises.forEach((ex) => kitFor(ex).forEach((k) => kit.add(k)));
  if (style === 'low_impact') kit.add('Exercise mat');
  return kit.size > 0 ? [...kit] : ['No equipment'];
}
