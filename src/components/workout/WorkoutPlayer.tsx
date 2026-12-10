'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import { Check, ChevronDown, ChevronRight, Minus, Pause, Play, Plus, SkipForward, Timer, Trophy } from 'lucide-react';
import { Exercise, MuscleGroup, RoutineItem } from '@/types/workout';
import type { SessionFeel } from '@/engine/progression';
import { formatSeconds } from '@/engine/sessionTiming';
import { useNow, useWorkoutSession } from '@/context/WorkoutSessionContext';
import { useModalScrollLock } from '@/hooks/useModalScrollLock';
import {
  WorkoutSession,
  blockOf,
  completedSets,
  formatClock,
  nextIncompleteIndex,
  phaseOf,
  routineOf,
  totalSets,
  workSecondsFor,
} from '@/lib/workoutSession';
import { LiftEntry, lastLift, logLift } from '@/lib/liftHistory';
import { toLocalISODate } from '@/lib/progress';
import { VideoModal } from '@/components/program/VideoModal';
import { ExerciseImage } from '@/components/program/ExerciseImage';
import { exercisePhoto } from '@/lib/photos';

const formatMuscle = (m: MuscleGroup) =>
  m.split('_').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');

const stripDayPrefix = (title: string) => title.replace(/^Day \d+\s*[—–-]\s*/, '');
const firstNumber = (reps: string) => parseInt(reps, 10) || 10;

const RING_RADIUS = 88;
const RING_LENGTH = 2 * Math.PI * RING_RADIUS;
const PHOTO_SHADE =
  'linear-gradient(180deg, rgba(7,9,13,0.66) 0%, rgba(7,9,13,0.25) 28%, rgba(7,9,13,0.6) 60%, rgba(7,9,13,0.94) 100%)';
const PRIMARY = 'tap flex h-[60px] flex-1 items-center justify-center gap-2 rounded-full bg-gym-lime text-[17px] font-bold text-gym-ink';
const ROUND = 'tap glass-inset flex size-[60px] shrink-0 items-center justify-center rounded-full disabled:opacity-40';

function Backdrop({ src = '/images/training-weights.jpg' }: { src?: string }) {
  return (
    <>
      <Image key={src} src={src} alt="" fill priority sizes="100vw" className="animate-fadeIn -z-20 object-cover" />
      <div className="absolute inset-0 -z-10" style={{ background: PHOTO_SHADE }} />
    </>
  );
}

/** A countdown ring: rest, timed work or a warm-up move */
function Ring({ label, leftMs, totalMs, paused }: { label: string; leftMs: number; totalMs: number; paused?: boolean }) {
  const fraction = totalMs > 0 ? Math.min(1, Math.max(0, leftMs / totalMs)) : 0;
  return (
    <div className="relative size-44">
      <svg viewBox="0 0 200 200" className="size-full -rotate-90" aria-hidden>
        <circle cx="100" cy="100" r={RING_RADIUS} fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth="9" />
        <circle
          cx="100"
          cy="100"
          r={RING_RADIUS}
          fill="none"
          stroke="#C6F432"
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={RING_LENGTH}
          strokeDashoffset={RING_LENGTH * (1 - fraction)}
          style={{ transition: 'stroke-dashoffset 0.25s linear' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-[13px] font-semibold text-white/80">{paused ? 'Paused' : label}</span>
        <span className="text-5xl font-bold tabular-nums tracking-tight" role="timer">
          {formatClock(leftMs)}
        </span>
      </div>
    </div>
  );
}

function Stepper({
  label,
  value,
  unit,
  step,
  onChange,
}: {
  label: string;
  value: number;
  unit?: string;
  step: number;
  onChange: (next: number) => void;
}) {
  return (
    <div className="glass-inset flex items-center justify-between rounded-[22px] p-1.5">
      <button
        type="button"
        aria-label={`Less ${label.toLowerCase()}`}
        onClick={() => onChange(Math.max(0, value - step))}
        className="tap flex size-11 items-center justify-center rounded-full bg-white/10"
      >
        <Minus className="h-4 w-4" strokeWidth={2.6} />
      </button>
      <div className="text-center leading-tight">
        <p className="text-xl font-bold tabular-nums tracking-tight">
          {value}
          {unit && <span className="text-sm font-medium text-white/75"> {unit}</span>}
        </p>
        <p className="text-[11px] font-medium text-white/75">{label}</p>
      </div>
      <button
        type="button"
        aria-label={`More ${label.toLowerCase()}`}
        onClick={() => onChange(value + step)}
        className="tap flex size-11 items-center justify-center rounded-full bg-white/10"
      >
        <Plus className="h-4 w-4" strokeWidth={2.6} />
      </button>
    </div>
  );
}

/** The exercise's own photo (start and end position), on white so the body position reads clearly */
function MediaCard({ exercise }: { exercise: Exercise }) {
  return (
    <div className="relative mx-3 aspect-[4/3] max-h-[34vh] shrink-0 overflow-hidden rounded-[28px] bg-white shadow-float">
      <ExerciseImage key={exercise.id} exercise={exercise} fit="contain" animate eager alt={`${exercise.name}: start and end position`} />
    </div>
  );
}

const PHASES = [
  { id: 'warmup', label: 'Warm-up' },
  { id: 'main', label: 'Workout' },
  { id: 'cooldown', label: 'Cool-down' },
] as const;

function PhaseBar({ session }: { session: WorkoutSession }) {
  const phase = phaseOf(session);
  const at = PHASES.findIndex((p) => p.id === phase);
  const shown = PHASES.filter((p) => p.id === 'main' || (p.id === 'warmup' ? session.day.warmup?.length : session.day.cooldown?.length));
  if (shown.length === 1) return null;
  return (
    <ol className="mx-auto mt-3 flex w-full max-w-xl shrink-0 gap-1.5 px-4" aria-label="Session parts">
      {shown.map((p) => {
        const i = PHASES.findIndex((x) => x.id === p.id);
        const state = i < at ? 'done' : i === at ? 'now' : 'later';
        return (
          <li
            key={p.id}
            aria-current={state === 'now' ? 'step' : undefined}
            className={`flex-1 rounded-full px-2 py-1.5 text-center text-[12px] font-semibold ${
              state === 'now' ? 'bg-gym-lime text-gym-ink' : state === 'done' ? 'glass-inset text-gym-lime' : 'glass-inset text-white/70'
            }`}
          >
            {state === 'done' && <Check className="-mt-0.5 mr-1 inline h-3 w-3" strokeWidth={3.4} />}
            {p.label}
          </li>
        );
      })}
    </ol>
  );
}

const FEELS: { id: SessionFeel; label: string; then: string }[] = [
  { id: 'easy', label: 'Too easy', then: 'Next session steps up a little.' },
  { id: 'right', label: 'Just right', then: 'Next session follows the plan.' },
  { id: 'hard', label: 'Too hard', then: 'Next session eases off a little.' },
];

/**
 * Full-screen guided workout over a photo: the warm-up, the main work one move at a time (sets,
 * supersets, circuits, intervals and steady cardio each run their own way), then the cool-down,
 * and a summary that asks how it felt. Collapses to the MiniPlayer.
 */
export function WorkoutPlayer() {
  const {
    session,
    expanded,
    setExpanded,
    completeSet,
    skipRest,
    addRest,
    goTo,
    startTimer,
    toggleTimer,
    routineGoTo,
    skipPhase,
    finish,
    rate,
    close,
  } = useWorkoutSession();
  const [videoExercise, setVideoExercise] = useState<Exercise | null>(null);
  const [showSteps, setShowSteps] = useState(false);
  const [weight, setWeight] = useState(0);
  const [reps, setReps] = useState(10);
  const [previous, setPrevious] = useState<LiftEntry | null>(null);

  const open = Boolean(session && expanded);
  useModalScrollLock(open);
  const now = useNow(open ? 250 : null);

  // Escape collapses the player, unless another dialog (e.g. the demo video) is on top of it
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && document.querySelectorAll('[role="dialog"]').length <= 1) setExpanded(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, setExpanded]);

  // Moving to another exercise: prefill from the last time it was done
  const currentItem = session ? session.day.exercises[session.exerciseIndex] : undefined;
  const currentId = currentItem?.exercise.id;
  const currentReps = currentItem?.reps;
  useEffect(() => {
    if (!currentId || !currentReps) return;
    const last = lastLift(currentId);
    const counted = last && last.reps > 0 ? last : null;
    setPrevious(counted);
    setWeight(counted?.weight ?? 0);
    setReps(counted?.reps ?? firstNumber(currentReps));
    setShowSteps(false);
  }, [currentId, currentReps]);

  if (!session || !expanded) return null;

  const { day } = session;
  const done = completedSets(session);
  const total = totalSets(session);
  const title = stripDayPrefix(day.title);
  const phase = phaseOf(session);
  const timer = session.timer ?? null;
  const timerLeft = timer ? timer.pausedLeftMs ?? timer.endsAt - now : 0;
  const timerPaused = timer?.pausedLeftMs !== undefined;

  /* ---------------------------------------------------------------- */
  /* Summary                                                           */
  /* ---------------------------------------------------------------- */
  if (session.finishedAt) {
    const minutes = Math.max(1, Math.round((session.finishedAt - session.startedAt) / 60000));
    const exercisesDone = session.setsDone.filter((n, i) => n >= day.exercises[i].sets).length;
    const chosen = FEELS.find((f) => f.id === session.feel);
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="workout-summary-title"
        className="on-photo animate-sheetUp fixed inset-0 isolate z-[90] flex flex-col justify-end overflow-hidden bg-[#07090D]"
      >
        <Backdrop />
        <div className="glass animate-panelUp mx-auto m-3 w-[calc(100%-1.5rem)] max-w-xl space-y-6 rounded-[40px] p-6 text-center">
          <span className="mx-auto flex size-20 items-center justify-center rounded-full bg-gym-lime text-gym-ink">
            <Trophy className="h-9 w-9" strokeWidth={2} />
          </span>
          <div className="space-y-1">
            <p className="text-[13px] font-semibold text-gym-lime">Workout complete</p>
            <h2 id="workout-summary-title" className="text-[1.75rem] font-bold leading-tight tracking-[-0.03em]">
              {title}
            </h2>
          </div>
          <dl className="grid grid-cols-3 gap-2">
            {[
              [String(minutes), 'minutes'],
              [`${done}/${total}`, 'sets'],
              [`${exercisesDone}/${day.exercises.length}`, 'exercises'],
            ].map(([value, label]) => (
              <div key={label} className="glass-inset rounded-[22px] px-2 py-4">
                <dt className="text-2xl font-bold tabular-nums tracking-tight">{value}</dt>
                <dd className="text-xs text-white/80">{label}</dd>
              </div>
            ))}
          </dl>
          <div className="space-y-2.5">
            <p id="feel-label" className="text-[15px] font-semibold">
              How did that feel?
            </p>
            <div role="radiogroup" aria-labelledby="feel-label" className="grid grid-cols-3 gap-2">
              {FEELS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  role="radio"
                  aria-checked={session.feel === f.id}
                  onClick={() => rate(f.id)}
                  className={`tap min-h-[52px] rounded-full px-2 text-[14px] font-semibold transition-colors ${
                    session.feel === f.id ? 'bg-gym-lime text-gym-ink' : 'glass-inset'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <p className="min-h-[1.25rem] text-[13px] text-white/80" aria-live="polite">
              {chosen ? chosen.then : 'Your answer tunes the next session.'}
            </p>
          </div>
          <button type="button" onClick={close} className="btn-primary w-full !min-h-[60px] !text-[17px]">
            Done
          </button>
        </div>
      </div>
    );
  }

  const header = (subtitle: string) => (
    <header className="mx-auto flex w-full max-w-xl shrink-0 items-center justify-between gap-2 px-4 pt-3">
      <button type="button" onClick={() => setExpanded(false)} className="glass-btn" aria-label="Minimise workout">
        <ChevronDown className="h-[22px] w-[22px]" strokeWidth={2.4} />
      </button>
      <div className="min-w-0 text-center">
        <p className="truncate text-sm font-semibold">{title}</p>
        <p className="text-[13px] tabular-nums text-white/80">
          {formatClock(now - session.startedAt)} · {subtitle}
        </p>
      </div>
      <button type="button" onClick={finish} className="glass-btn px-4 text-sm font-semibold">
        End
      </button>
    </header>
  );

  /* ---------------------------------------------------------------- */
  /* Warm-up and cool-down                                             */
  /* ---------------------------------------------------------------- */
  if (phase !== 'main') {
    const list = routineOf(session);
    const r = Math.min(session.routineIndex ?? 0, list.length - 1);
    const move: RoutineItem = list[r];
    const running = timer?.kind === 'routine';
    const warm = phase === 'warmup';
    const left = list.slice(r).reduce((s, x) => s + x.seconds, 0) - (running ? (move.seconds * 1000 - timerLeft) / 1000 : 0);
    return (
      <>
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${warm ? 'Warm-up' : 'Cool-down'}: ${title}`}
          className="on-photo animate-sheetUp fixed inset-0 isolate z-[90] flex flex-col overflow-hidden bg-[#07090D] pt-[env(safe-area-inset-top)]"
        >
          <Backdrop src={exercisePhoto(move.exercise)} />
          {header(`about ${Math.max(1, Math.round(left / 60))} min left`)}
          <PhaseBar session={session} />

          <div className="modal-content-scroll mx-auto flex w-full max-w-xl flex-1 flex-col overflow-y-auto px-3 pb-3 pt-4">
            <MediaCard exercise={move.exercise} />
            <section key={`${phase}-${r}`} className="animate-riseIn px-3 pb-4 pt-4" aria-live="polite">
              <p className="text-[13px] font-semibold text-gym-lime">
                {warm ? 'Warm-up' : 'Cool-down'} · {r + 1} of {list.length}
              </p>
              <h2 className="mt-1 text-[2rem] font-bold leading-[1.05] tracking-[-0.04em]">{move.exercise.name}</h2>
              <p className="mt-1.5 text-[17px] font-semibold text-white/90">{move.dose}</p>
              <p className="mt-1 text-[13px] text-white/75">
                {warm
                  ? 'Start easy and build up. You should feel warm, not tired.'
                  : 'Ease into each stretch and breathe out slowly. No bouncing.'}
              </p>
            </section>

            <section className="glass shrink-0 space-y-4 rounded-[36px] p-4">
              {running && (
                <div className="flex justify-center pt-1">
                  <Ring label={warm ? 'Warm-up' : 'Hold'} leftMs={timerLeft} totalMs={timer!.totalMs} paused={timerPaused} />
                </div>
              )}
              <div className="flex items-center gap-2.5">
                <button type="button" onClick={() => setVideoExercise(move.exercise)} className={ROUND} aria-label="Watch demo">
                  <Play className="h-[22px] w-[22px] fill-current" />
                </button>
                {running ? (
                  <button type="button" onClick={toggleTimer} className={PRIMARY}>
                    {timerPaused ? <Play className="h-5 w-5 fill-current" /> : <Pause className="h-5 w-5" />}
                    {timerPaused ? 'Resume' : 'Pause'}
                  </button>
                ) : (
                  <button type="button" onClick={startTimer} className={PRIMARY}>
                    <Timer className="h-5 w-5" /> {r === 0 ? `Start ${warm ? 'warm-up' : 'cool-down'}` : 'Start'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => (r < list.length - 1 ? routineGoTo(r + 1) : skipPhase())}
                  className={ROUND}
                  aria-label={r < list.length - 1 ? 'Next move' : warm ? 'Start the workout' : 'Finish'}
                >
                  <ChevronRight className="h-[22px] w-[22px]" strokeWidth={2.4} />
                </button>
              </div>
              <div className="flex items-center justify-between gap-3 px-2 text-[13px]">
                <span className="truncate text-white/80">{list[r + 1] ? `Next: ${list[r + 1].exercise.name}` : warm ? 'Then the workout' : 'Last one'}</span>
                <button type="button" onClick={skipPhase} className="tap min-h-[44px] shrink-0 font-semibold text-gym-lime">
                  {warm ? 'Skip warm-up' : 'Finish workout'}
                </button>
              </div>
            </section>

            <section className="glass mt-3 shrink-0 rounded-[32px] px-4 py-3" aria-label={warm ? 'Warm-up moves' : 'Cool-down moves'}>
              <h3 className="px-1 pb-1 pt-1.5 text-[13px] font-semibold text-white/80">{warm ? 'Warm-up' : 'Cool-down'}</h3>
              <ul>
                {list.map((it, i) => (
                  <li key={`${it.exercise.id}-${i}`}>
                    <button type="button" onClick={() => routineGoTo(i)} aria-current={i === r ? 'step' : undefined} className="tap flex w-full items-center gap-3 px-1 py-2.5 text-left">
                      <span
                        className={`flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                          i < r ? 'bg-gym-lime text-gym-ink' : i === r ? 'glass-inset ring-2 ring-gym-lime' : 'glass-inset text-white/75'
                        }`}
                      >
                        {i < r ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : i + 1}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className={`block truncate text-[15px] font-semibold ${i === r ? '' : 'text-white/85'}`}>{it.exercise.name}</span>
                        <span className="text-xs text-white/75">{it.dose}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </div>
        <VideoModal exercise={videoExercise} isOpen={Boolean(videoExercise)} onClose={() => setVideoExercise(null)} />
      </>
    );
  }

  /* ---------------------------------------------------------------- */
  /* Main work                                                         */
  /* ---------------------------------------------------------------- */
  const index = session.exerciseIndex;
  const item = day.exercises[index];
  const exercise = item.exercise;
  const block = blockOf(day, index);
  const grouped = block.format === 'superset' || block.format === 'circuit';
  const setsDoneHere = session.setsDone[index] ?? 0;
  const exerciseComplete = setsDoneHere >= item.sets;
  const currentSet = Math.min(item.sets, setsDoneHere + 1);
  const workSeconds = workSecondsFor(item);
  const timed = workSeconds !== null;
  const distance = /\d\s*m$/.test(item.reps);
  const usesLoad = !timed && !distance && exercise.equipment !== 'bodyweight';
  const working = timer?.kind === 'work';
  const unit = grouped || block.format === 'intervals' ? 'Round' : 'Set';
  const blockLine = block.format !== 'straight' && block.label ? `${block.label} · ${unit.toLowerCase()} ${currentSet} of ${item.sets}` : `Exercise ${index + 1} of ${day.exercises.length}`;
  const nextItem = day.exercises[index + 1];

  const restRemaining = session.rest ? session.rest.endsAt - now : 0;
  const resting = Boolean(session.rest) && restRemaining > 0;

  const logThisSet = () => {
    // Every set is logged (the body map counts them); holds, carries and cardio record no weight or reps
    const counted = !timed && !distance;
    const entry = { date: toLocalISODate(), weight: usesLoad ? weight : 0, reps: counted ? reps : 0 };
    logLift(exercise.id, entry);
    if (counted) setPrevious(entry);
  };
  const setDone = () => {
    logThisSet();
    completeSet();
  };

  return (
    <>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Workout in progress: ${title}`}
        className="on-photo animate-sheetUp fixed inset-0 isolate z-[90] flex flex-col overflow-hidden bg-[#07090D] pt-[env(safe-area-inset-top)]"
      >
        <Backdrop src={exercisePhoto(exercise)} />
        {header(`${done} of ${total} sets`)}
        <PhaseBar session={session} />

        {/* One segment per exercise */}
        <ol className="mx-auto mt-3 flex w-full max-w-xl shrink-0 gap-1 px-4" aria-label={`Exercise ${index + 1} of ${day.exercises.length}`}>
          {day.exercises.map((it, i) => {
            const complete = (session.setsDone[i] ?? 0) >= it.sets;
            return (
              <li
                key={`${it.exercise.id}-${i}`}
                className={`h-1 flex-1 rounded-full transition-colors duration-500 ${
                  complete ? 'bg-gym-lime' : i === index ? 'bg-white/75' : 'bg-white/25'
                }`}
              />
            );
          })}
        </ol>

        <div className="modal-content-scroll mx-auto flex w-full max-w-xl flex-1 flex-col overflow-y-auto px-3 pb-3 pt-4">
          <MediaCard exercise={exercise} />
          <section key={exercise.id} className="animate-riseIn px-3 pb-4 pt-4" aria-live="polite">
            <p className="text-[13px] font-semibold text-gym-lime">{blockLine}</p>
            <h2 className="mt-1 text-[2rem] font-bold leading-[1.05] tracking-[-0.04em]">{exercise.name}</h2>
            <p className="mt-1.5 text-[15px] text-white/85">
              {exercise.primaryMuscles.map(formatMuscle).join(', ')}
              <span aria-hidden> · </span>
              <span className="capitalize">{exercise.equipment}</span>
            </p>
            {item.intensityNote && <p className="mt-1 text-[13px] text-white/75">{item.intensityNote}</p>}
          </section>

          {/* Controls */}
          <section className="glass shrink-0 space-y-4 rounded-[36px] p-4">
            {resting ? (
              <div className="flex flex-col items-center pt-2 text-center">
                <Ring label={block.format === 'intervals' ? 'Easy' : 'Rest'} leftMs={restRemaining} totalMs={session.rest!.totalMs} />
                <p className="mt-3 text-sm text-white/85">
                  Next: {exercise.name}
                  {item.sets > 1 && ` · ${unit.toLowerCase()} ${currentSet} of ${item.sets}`}
                </p>
                {session.autoStart && <p className="mt-0.5 text-[13px] text-white/70">Starts by itself when the rest ends</p>}
              </div>
            ) : working ? (
              <div className="flex flex-col items-center pt-2 text-center">
                <Ring label={block.format === 'intervals' ? 'Hard' : 'Work'} leftMs={timerLeft} totalMs={timer!.totalMs} paused={timerPaused} />
                <p className="mt-3 text-sm text-white/85">
                  {unit} {currentSet} of {item.sets} · {item.reps}
                </p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-3 gap-2">
                  <div className="glass-inset rounded-[22px] py-3.5 text-center">
                    <p className="text-2xl font-bold tabular-nums tracking-tight">
                      {exerciseComplete ? item.sets : currentSet}
                      <span className="text-[15px] font-medium text-white/75"> / {item.sets}</span>
                    </p>
                    <p className="text-xs text-white/80">{unit}</p>
                  </div>
                  <div className="glass-inset rounded-[22px] py-3.5 text-center">
                    <p className="truncate px-1 text-2xl font-bold tabular-nums tracking-tight text-gym-lime">{item.reps}</p>
                    <p className="text-xs text-white/80">{timed || distance ? 'Target' : 'Reps'}</p>
                  </div>
                  <div className="glass-inset rounded-[22px] py-3.5 text-center">
                    <p className="text-2xl font-bold tabular-nums tracking-tight">
                      {previous ? (usesLoad ? previous.weight : previous.reps) : '–'}
                      {previous && <span className="text-[15px] font-medium text-white/75"> {usesLoad ? 'kg' : 'reps'}</span>}
                    </p>
                    <p className="text-xs text-white/80">Last time</p>
                  </div>
                </div>

                {!timed && !distance && !exerciseComplete && (
                  <div className={`grid gap-2 ${usesLoad ? 'grid-cols-2' : 'grid-cols-1'}`}>
                    {usesLoad && <Stepper label="Weight" unit="kg" value={weight} step={2.5} onChange={setWeight} />}
                    <Stepper label="Reps done" value={reps} step={1} onChange={setReps} />
                  </div>
                )}
              </>
            )}

            <div className="flex items-center gap-2.5">
              <button type="button" onClick={() => setVideoExercise(exercise)} className={ROUND} aria-label="Watch demo">
                <Play className="h-[22px] w-[22px] fill-current" />
              </button>
              {resting ? (
                <>
                  <button type="button" onClick={() => addRest(15)} className="tap glass-inset flex h-[60px] items-center gap-1 rounded-full px-5 text-[15px] font-semibold">
                    <Plus className="h-4 w-4" /> 15s
                  </button>
                  <button type="button" onClick={skipRest} className={PRIMARY}>
                    <SkipForward className="h-5 w-5" /> Skip rest
                  </button>
                </>
              ) : working ? (
                <>
                  <button type="button" onClick={toggleTimer} className="tap glass-inset flex h-[60px] items-center gap-1.5 rounded-full px-5 text-[15px] font-semibold">
                    {timerPaused ? <Play className="h-4 w-4 fill-current" /> : <Pause className="h-4 w-4" />}
                    {timerPaused ? 'Resume' : 'Pause'}
                  </button>
                  <button type="button" onClick={setDone} className={PRIMARY}>
                    <Check className="h-[22px] w-[22px]" strokeWidth={3} /> Done
                  </button>
                </>
              ) : exerciseComplete ? (
                <button type="button" onClick={() => goTo(nextIncompleteIndex(session, index))} className={PRIMARY}>
                  Next unfinished
                </button>
              ) : timed ? (
                <button type="button" onClick={startTimer} className={PRIMARY}>
                  <Timer className="h-5 w-5" /> Start {formatSeconds(workSeconds!)}
                </button>
              ) : (
                <button type="button" onClick={setDone} className={PRIMARY}>
                  <Check className="h-[22px] w-[22px]" strokeWidth={3} /> {unit} done
                </button>
              )}
              {!resting && !working && (
                <button
                  type="button"
                  onClick={() => goTo(index + 1)}
                  disabled={index === day.exercises.length - 1}
                  className={ROUND}
                  aria-label="Next exercise"
                >
                  <ChevronRight className="h-[22px] w-[22px]" strokeWidth={2.4} />
                </button>
              )}
            </div>

            <div className="flex items-center justify-between gap-3 px-2 text-[13px]">
              <span className="truncate text-white/80">
                {timed && !working && !resting && !exerciseComplete ? (
                  <button type="button" onClick={setDone} className="tap min-h-[44px] font-semibold text-white/85 underline-offset-2 hover:underline">
                    Mark done without timer
                  </button>
                ) : nextItem ? (
                  `Then: ${nextItem.exercise.name}`
                ) : (
                  'Last exercise'
                )}
              </span>
              <button type="button" onClick={() => setShowSteps((v) => !v)} aria-expanded={showSteps} className="tap min-h-[44px] shrink-0 font-semibold text-gym-lime">
                {showSteps ? 'Hide steps' : 'How to'}
              </button>
            </div>

            {showSteps && (
              <ol className="animate-riseIn space-y-2.5 px-2 pb-1">
                {exercise.instructions.map((step, i) => (
                  <li key={i} className="flex gap-3 text-sm leading-snug text-white/90">
                    <span className="glass-inset flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold text-gym-lime">
                      {i + 1}
                    </span>
                    <span className="pt-0.5">{step}</span>
                  </li>
                ))}
              </ol>
            )}
          </section>

          {/* Queue, grouped by block */}
          <section className="glass mt-3 shrink-0 rounded-[32px] px-4 py-3" aria-label="Exercises in this workout">
            <h3 className="px-1 pb-1 pt-1.5 text-[13px] font-semibold text-white/80">This workout</h3>
            <ul>
              {day.exercises.map((it, i) => {
                const n = session.setsDone[i] ?? 0;
                const complete = n >= it.sets;
                const current = i === index;
                const b = blockOf(day, i);
                const startsBlock = b.format !== 'straight' && b.label && day.exercises[i - 1]?.block !== it.block;
                return (
                  <li key={`${it.exercise.id}-${i}`}>
                    {startsBlock && <p className="px-1 pb-0.5 pt-2.5 text-[12px] font-semibold text-gym-lime">{b.label}{b.rounds ? ` · ${b.rounds} rounds` : ''}</p>}
                    <button type="button" onClick={() => goTo(i)} aria-current={current ? 'step' : undefined} className="tap flex w-full items-center gap-3 px-1 py-2.5 text-left">
                      <span
                        className={`flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                          complete ? 'bg-gym-lime text-gym-ink' : current ? 'glass-inset ring-2 ring-gym-lime' : 'glass-inset text-white/75'
                        }`}
                      >
                        {complete ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : i + 1}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className={`block truncate text-[15px] font-semibold ${current ? '' : 'text-white/85'}`}>{it.exercise.name}</span>
                        <span className="text-xs tabular-nums text-white/75">
                          {it.sets} × {it.reps}
                        </span>
                      </span>
                      <span className="shrink-0 text-[13px] tabular-nums text-white/80">
                        {n}/{it.sets}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
      </div>

      <VideoModal exercise={videoExercise} isOpen={Boolean(videoExercise)} onClose={() => setVideoExercise(null)} />
    </>
  );
}
