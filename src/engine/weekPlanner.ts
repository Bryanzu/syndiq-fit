import type { WorkoutStyle } from '@/types/workout';
import { TEMPLATES_BY_FREQUENCY, FULL_BODY_DAYS, DayTemplate } from '@/data/templates';
import type { BuildContext } from './sessionContext';

/**
 * Lays out the week from the styles chosen (most wanted first) and the number of days.
 *
 * - Every chosen style gets at least one day when there are enough days.
 * - Extra days go round the styles in order of preference.
 * - HIIT and functional days are capped so there is time to recover between them; days over
 *   the cap become cardio if chosen, otherwise easy recovery days (low-impact, then steady cardio).
 * - The week opens with the style wanted most, and the same style, or two hard days, rarely
 *   land back to back.
 */

export interface PlannedDay {
  style: WorkoutStyle;
  /** Which day of this style it is, from 0 */
  nth: number;
  /** Strength and full-body days: the slots to fill */
  template?: DayTemplate;
  /** An easy day added for recovery rather than chosen: low-impact circuits or steady cardio */
  recovery?: boolean;
}

const HARD: WorkoutStyle[] = ['hiit', 'functional'];

function capFor(style: WorkoutStyle, ctx: BuildContext): number {
  if (style === 'hiit') return ctx.newLifter ? 2 : ctx.level === 'beginner' ? 3 : 4;
  if (style === 'functional') return ctx.level === 'beginner' ? 3 : 5;
  if (style === 'full_body') return ctx.level === 'beginner' ? 4 : 6;
  return 7;
}

export function planWeek(styles: WorkoutStyle[], frequency: number, ctx: BuildContext): PlannedDay[] {
  const days = Math.max(1, Math.min(7, frequency));
  const chosen = styles.slice(0, days);
  const counts = new Map<WorkoutStyle, number>(chosen.map((s) => [s, 1]));

  const recoveryDays = new Map<WorkoutStyle, number>();
  let recoveryTurn = 0;
  for (let left = days - chosen.length, turn = 0; left > 0; turn++) {
    const open = chosen.filter((s) => (counts.get(s) ?? 0) < capFor(s, ctx));
    if (open.length === 0) {
      if (chosen.includes('cardio')) counts.set('cardio', (counts.get('cardio') ?? 0) + 1);
      else {
        const easy: WorkoutStyle = recoveryTurn++ % 2 === 0 ? 'low_impact' : 'cardio';
        recoveryDays.set(easy, (recoveryDays.get(easy) ?? 0) + 1);
      }
      left--;
      continue;
    }
    const style = open[turn % open.length];
    counts.set(style, (counts.get(style) ?? 0) + 1);
    left--;
  }

  // Order: most days first, never the same style twice running if avoidable, no two hard days running
  const remaining = new Map(counts);
  recoveryDays.forEach((n, s) => remaining.set(s, (remaining.get(s) ?? 0) + n));
  const order: WorkoutStyle[] = [];
  const rank = (s: WorkoutStyle) => (chosen.indexOf(s) === -1 ? chosen.length : chosen.indexOf(s));
  for (let i = 0; i < days; i++) {
    const prev = order[order.length - 1];
    const options = [...remaining.entries()].filter(([, n]) => n > 0).map(([s]) => s);
    const score = (s: WorkoutStyle) =>
      (remaining.get(s) ?? 0) * 10 - (s === prev ? 100 : 0) - (prev && HARD.includes(prev) && HARD.includes(s) ? 50 : 0) - rank(s);
    options.sort((a, b) => score(b) - score(a));
    const next = i === 0 ? chosen[0] : options[0];
    order.push(next);
    remaining.set(next, (remaining.get(next) ?? 0) - 1);
  }

  // Strength days use the split for their own count; full-body days rotate A, B, C
  const strengthCount = order.filter((s) => s === 'strength').length;
  const strengthTemplate = TEMPLATES_BY_FREQUENCY[Math.min(6, strengthCount)] ?? TEMPLATES_BY_FREQUENCY[3];
  const seen = new Map<WorkoutStyle, number>();

  return order.map((style) => {
    const nth = seen.get(style) ?? 0;
    seen.set(style, nth + 1);
    if (style === 'strength') return { style, nth, template: strengthTemplate.days[nth % strengthTemplate.days.length] };
    if (style === 'full_body') return { style, nth, template: FULL_BODY_DAYS[nth % FULL_BODY_DAYS.length] };
    // Days of a style beyond those chosen are the added recovery days
    const recovery = nth >= (counts.get(style) ?? 0);
    return recovery ? { style, nth, recovery } : { style, nth };
  });
}
