'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import type { RoutineItem, WorkoutBlock, WorkoutDay, WorkoutProgram } from '@/types/workout';
import type { CycleWeek, SessionFeel } from '@/engine/progression';
import { effectiveStep } from '@/engine/progression';
import { STYLE_LABELS } from '@/engine/styleRules';
import { SessionEntry, toLocalISODate } from '@/lib/progress';
import { ExerciseImage } from './ExerciseImage';
import { Activity, CalendarCheck, ChevronDown, Clock, Dumbbell, Info, Play, RotateCcw, TrendingUp } from 'lucide-react';

/** "02  Warm-up" with an optional line on the right */
export function SectionHeading({ step, title, aside, id }: { step: string; title: string; aside?: React.ReactNode; id?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 pb-2">
      <h3 id={id} className="flex items-baseline gap-2.5 text-base font-semibold text-gym-text sm:text-lg">
        <span className="text-xs font-bold tabular-nums tracking-[0.14em] text-gym-limeDark dark:text-gym-lime">{step}</span>
        {title}
      </h3>
      {aside && <span className="t-small shrink-0">{aside}</span>}
    </div>
  );
}

const LEVEL: Record<string, string> = { beginner: 'Beginner', intermediate: 'Intermediate', advanced: 'Advanced' };

const FEEL_WORD: Record<SessionFeel, string> = { easy: 'too easy', right: 'just right', hard: 'too hard' };

/** 01 Overview: what the session is, how hard and long it is, the kit, and where it sits in the cycle */
export function SessionOverview({
  program,
  day,
  week,
  feel,
}: {
  program: WorkoutProgram;
  day: WorkoutDay;
  week: CycleWeek;
  feel?: SessionFeel;
}) {
  const step = effectiveStep(week, feel);
  const weekLine = program.progression?.weeks[step - 1];
  const moved = step !== week ? (feel === 'hard' ? 'eased off a step' : 'stepped up') : null;
  const facts = [
    day.style && { icon: Activity, text: STYLE_LABELS[day.style] },
    day.difficulty && { icon: TrendingUp, text: LEVEL[day.difficulty] },
    { icon: Clock, text: `About ${day.estimatedDuration} min` },
  ].filter(Boolean) as { icon: typeof Clock; text: string }[];

  return (
    <section aria-labelledby="overview-title" className="space-y-3">
      <SectionHeading step="01" id="overview-title" title="Overview" />
      <div className="surface space-y-4 p-4 sm:p-5">
        {day.purpose && <p className="text-[15px] leading-relaxed text-gym-text">{day.purpose}</p>}

        <ul className="flex flex-wrap gap-2" aria-label="Session details">
          {facts.map(({ icon: Icon, text }) => (
            <li key={text} className="chip">
              <Icon className="h-3.5 w-3.5 text-gym-textMuted" aria-hidden />
              {text}
            </li>
          ))}
        </ul>

        {day.equipmentNeeded && day.equipmentNeeded.length > 0 && (
          <div className="flex items-start gap-2.5 text-sm">
            <Dumbbell className="mt-0.5 h-4 w-4 shrink-0 text-gym-textMuted" aria-hidden />
            <p className="leading-relaxed text-gym-textMuted">
              <span className="font-semibold text-gym-text">You need: </span>
              {day.equipmentNeeded.join(', ')}
            </p>
          </div>
        )}

        {day.timeNote && (
          <div className="flex items-start gap-2.5 text-sm">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-gym-textMuted" aria-hidden />
            <p className="leading-relaxed text-gym-textMuted">{day.timeNote}</p>
          </div>
        )}

        {weekLine && (
          <div className="surface-alt flex items-start gap-3 p-3.5 text-sm">
            <TrendingUp className="mt-0.5 h-4 w-4 shrink-0 text-gym-limeDark dark:text-gym-lime" aria-hidden />
            <div className="space-y-0.5 leading-relaxed">
              <p className="font-semibold text-gym-text">
                Week {week} of 4{moved && <span className="font-normal text-gym-textMuted"> · {moved} because your last session felt {FEEL_WORD[feel!]}</span>}
              </p>
              <p className="text-gym-textMuted">{weekLine.replace(/^Week \d:\s*(\w)/, (_, first: string) => first.toUpperCase())}</p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

/** 02 Warm-up and 04 Cool-down: each move with its time or reps; tap a move for how to do it */
export function RoutineSection({
  step,
  title,
  items,
  minutes,
  intro,
  onOpenVideo,
}: {
  step: string;
  title: string;
  items: RoutineItem[];
  minutes?: number;
  intro: string;
  onOpenVideo: (item: RoutineItem) => void;
}) {
  const [open, setOpen] = useState<number | null>(null);
  const headingId = `${title.toLowerCase().replace(/[^a-z]/g, '')}-title`;
  return (
    <section aria-labelledby={headingId}>
      <SectionHeading step={step} id={headingId} title={title} aside={minutes ? `About ${minutes} min` : undefined} />
      <p className="t-small pb-1 leading-relaxed">{intro}</p>
      <ol className="divide-line">
        {items.map((item, i) => {
          const expanded = open === i;
          return (
            <li key={`${item.exercise.id}-${i}`} className="py-3">
              <div className="flex items-center gap-3.5">
                <div className="relative size-14 shrink-0 overflow-hidden rounded-2xl bg-white" aria-hidden>
                  <ExerciseImage exercise={item.exercise} fit="cover" />
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(expanded ? null : i)}
                  aria-expanded={expanded}
                  className="group flex min-w-0 flex-1 items-center justify-between gap-2 text-left"
                >
                  <span className="min-w-0">
                    <span className="block text-[15px] font-semibold leading-snug text-gym-text group-hover:text-gym-limeDark dark:group-hover:text-gym-lime">
                      {item.exercise.name}
                    </span>
                    <span className="block text-sm font-medium text-gym-limeDark dark:text-gym-lime">{item.dose}</span>
                  </span>
                  <ChevronDown className={`h-4 w-4 shrink-0 text-gym-textMuted transition-transform ${expanded ? 'rotate-180' : ''}`} />
                </button>
                <button
                  type="button"
                  onClick={() => onOpenVideo(item)}
                  className="btn-icon shrink-0"
                  aria-label={`Watch ${item.exercise.name} demo`}
                >
                  <Play className="h-4 w-4 fill-current" />
                </button>
              </div>
              {expanded && (
                <div className="animate-riseIn mt-3 space-y-2 pl-[4.375rem] text-sm">
                  {item.exercise.cue && <p className="font-medium text-gym-text">{item.exercise.cue}</p>}
                  <ol className="list-decimal space-y-1 pl-4 leading-snug text-gym-textMuted">
                    {item.exercise.instructions.map((s, k) => (
                      <li key={k}>{s}</li>
                    ))}
                  </ol>
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

const FORMAT_LABEL: Record<WorkoutBlock['format'], string> = {
  straight: 'Sets',
  superset: 'Superset',
  circuit: 'Circuit',
  intervals: 'Intervals',
  steady: 'Steady',
};

/** Heading for one block of the main workout: its name, how it runs and its note */
export function BlockHeading({ block, showLabel }: { block: WorkoutBlock; showLabel: boolean }) {
  if (!showLabel && !block.note) return null;
  return (
    <div className="pt-4">
      {showLabel && (
        <p className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold text-gym-text">{block.label}</span>
          {block.format !== 'straight' && <span className="chip-accent">{FORMAT_LABEL[block.format]}</span>}
          {block.rounds && block.format !== 'straight' && <span className="chip">{block.rounds} rounds</span>}
        </p>
      )}
      {block.note && <p className="t-small mt-1 leading-relaxed">{block.note}</p>}
    </div>
  );
}

const shortDate = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
};

/**
 * 05 Finish: start the guided workout (which times it, logs it and asks how it felt), or log a
 * session done without it. Shows the last time this day was done.
 */
export function CompletionSection({
  last,
  active,
  onStart,
  onLog,
  onRate,
}: {
  last?: SessionEntry;
  active: boolean;
  onStart: () => void;
  onLog: () => void;
  onRate: (feel: SessionFeel) => void;
}) {
  const loggedToday = Boolean(last && last.date === toLocalISODate());
  return (
    <section aria-labelledby="finish-title" className="space-y-3">
      <SectionHeading step="05" id="finish-title" title="Finish and track" />
      <div className="surface space-y-4 p-4 sm:p-5">
        <p className="text-sm leading-relaxed text-gym-textMuted">
          The guided workout times your session, counts your sets and weights, and asks how it felt at the end. Your
          answer moves the next session a step easier or harder.
        </p>

        {last && (
          <div className="flex items-start gap-2.5 text-sm">
            <CalendarCheck className="mt-0.5 h-4 w-4 shrink-0 text-gym-limeDark dark:text-gym-lime" aria-hidden />
            <p className="leading-relaxed text-gym-text">
              Last done {shortDate(last.date)}
              {last.durationMin ? ` · ${last.durationMin} min` : ''}
              {last.setsCompleted ? ` · ${last.setsCompleted} sets` : ''}
              {last.feel ? ` · felt ${FEEL_WORD[last.feel]}` : ''}
            </p>
          </div>
        )}

        {loggedToday && !last?.feel && (
          <div className="space-y-2">
            <p id="page-feel-label" className="text-sm font-semibold text-gym-text">
              How did today's session feel?
            </p>
            <div role="radiogroup" aria-labelledby="page-feel-label" className="flex flex-wrap gap-2">
              {(['easy', 'right', 'hard'] as SessionFeel[]).map((f) => (
                <button key={f} type="button" role="radio" aria-checked={false} onClick={() => onRate(f)} className="btn-secondary btn-sm capitalize">
                  {FEEL_WORD[f]}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="flex flex-col gap-2.5 sm:flex-row">
          <button type="button" onClick={onStart} className="btn-primary sm:px-7">
            <Play className="h-4 w-4 fill-current" />
            {active ? 'Resume workout' : 'Start guided workout'}
          </button>
          {!loggedToday && (
            <button type="button" onClick={onLog} className="btn-secondary">
              <CalendarCheck className="h-4 w-4" /> Mark done without the player
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

/** Programs saved before warm-ups and styles existed still work; this offers the rebuild */
export function RebuildNote() {
  return (
    <div className="surface-alt flex flex-col gap-3 p-4 text-sm sm:flex-row sm:items-center sm:justify-between">
      <p className="leading-relaxed text-gym-textMuted">
        This plan was made before warm-ups, cool-downs and workout styles. Rebuild it from your saved answers to get them.
      </p>
      <Link href="/questionnaire?edit=1" className="btn-secondary btn-sm shrink-0">
        <RotateCcw className="h-4 w-4" /> Rebuild plan
      </Link>
    </div>
  );
}
