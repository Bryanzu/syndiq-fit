'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { WorkoutDay, WorkoutProgram } from '@/types/workout';
import type { SessionFeel } from '@/engine/progression';
import { logSession, setSessionFeel, toLocalISODate } from '@/lib/progress';
import { track } from '@/lib/analytics/client';
import {
  WORKOUT_LOGGED_EVENT,
  WorkoutSession,
  completedSets,
  loadWorkoutSession,
  nextStep,
  phaseOf,
  routineOf,
  saveWorkoutSession,
  workSecondsFor,
} from '@/lib/workoutSession';

interface WorkoutSessionContextValue {
  session: WorkoutSession | null;
  /** Whether the full-screen player is showing (otherwise the mini player is) */
  expanded: boolean;
  setExpanded: (expanded: boolean) => void;
  /**
   * Start the given day, or resume it if it is already in progress. Opens the player.
   * `day` is the day as it should be trained this week (with progression applied).
   */
  start: (program: WorkoutProgram, dayIndex: number, day?: WorkoutDay) => void;
  /**
   * True when an unfinished session exists for this day. Matched on the day itself, not the program id,
   * because re-opening a share link regenerates the program with a new id.
   */
  isActiveFor: (day: Pick<WorkoutDay, 'dayNumber' | 'title'>) => boolean;
  completeSet: () => void;
  skipRest: () => void;
  addRest: (seconds: number) => void;
  goTo: (exerciseIndex: number) => void;
  /** Start (or restart) the countdown for the current timed move or warm-up/cool-down move */
  startTimer: () => void;
  /** Pause or resume the running countdown */
  toggleTimer: () => void;
  /** Warm-up and cool-down: move to another move in the list */
  routineGoTo: (index: number) => void;
  /** Leave the warm-up or cool-down now */
  skipPhase: () => void;
  /** End the workout now. Logs it if any set was completed, otherwise discards it. */
  finish: () => void;
  /** Rate the finished session */
  rate: (feel: SessionFeel) => void;
  /** Dismiss the session entirely (after the summary, or to discard). */
  close: () => void;
}

const WorkoutSessionContext = createContext<WorkoutSessionContextValue | null>(null);

const vibrate = (pattern: number[]) => {
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) navigator.vibrate?.(pattern);
};

/** The session once the main work is over: into the cool-down if there is one, else finished */
function afterMain(s: WorkoutSession): WorkoutSession {
  if (s.day.cooldown?.length) {
    const first = s.day.cooldown[0];
    return {
      ...s,
      phase: 'cooldown',
      routineIndex: 0,
      rest: null,
      autoStart: false,
      timer: { kind: 'routine', endsAt: Date.now() + first.seconds * 1000, totalMs: first.seconds * 1000 },
    };
  }
  return { ...s, rest: null, timer: null, finishedAt: Date.now() };
}

/** Counts one set of the current exercise and moves on as the block says */
function withSetDone(s: WorkoutSession): WorkoutSession {
  const i = s.exerciseIndex;
  const item = s.day.exercises[i];
  const setsDone = [...s.setsDone];
  setsDone[i] = Math.min(item.sets, (setsDone[i] ?? 0) + 1);
  const next = nextStep(s.day, setsDone, i);
  if (next.index === -1) return afterMain({ ...s, setsDone });
  const totalMs = next.restSeconds * 1000;
  return {
    ...s,
    setsDone,
    exerciseIndex: next.index,
    timer: null,
    autoStart: next.autoStart,
    rest: totalMs > 0 ? { endsAt: Date.now() + totalMs, totalMs } : null,
  };
}

/** A countdown for the current move, if it is timed */
function timerFor(s: WorkoutSession): WorkoutSession['timer'] {
  if (phaseOf(s) !== 'main') {
    const item = routineOf(s)[s.routineIndex ?? 0];
    return item ? { kind: 'routine', endsAt: Date.now() + item.seconds * 1000, totalMs: item.seconds * 1000 } : null;
  }
  const seconds = workSecondsFor(s.day.exercises[s.exerciseIndex]);
  return seconds ? { kind: 'work', endsAt: Date.now() + seconds * 1000, totalMs: seconds * 1000 } : null;
}

export function WorkoutSessionProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<WorkoutSession | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  // Start time of the last session counted as started, so a restored session isn't counted again
  const countedStart = useRef<number | null>(null);

  // Restore an in-progress session after a reload
  useEffect(() => {
    const saved = loadWorkoutSession();
    if (saved) {
      countedStart.current = saved.startedAt;
      setSession(saved);
      // A finished-but-unseen summary reopens; an active workout comes back as the mini player
      setExpanded(Boolean(saved.finishedAt));
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) saveWorkoutSession(session);
  }, [session, hydrated]);

  // Count a workout as started once, when a new session begins
  useEffect(() => {
    if (!hydrated || !session || session.finishedAt || countedStart.current === session.startedAt) return;
    countedStart.current = session.startedAt;
    track('workout_started');
  }, [session, hydrated]);

  // End the rest period when its timer runs out; in circuits the next timed move starts by itself
  const restEndsAt = session?.rest?.endsAt ?? null;
  useEffect(() => {
    if (restEndsAt === null) return;
    const id = window.setTimeout(() => {
      setSession((s) => {
        if (!s || !s.rest || s.rest.endsAt !== restEndsAt) return s;
        const rested = { ...s, rest: null };
        return s.autoStart ? { ...rested, autoStart: false, timer: timerFor(rested) } : rested;
      });
      vibrate([120, 60, 120]);
    }, Math.max(0, restEndsAt - Date.now()));
    return () => window.clearTimeout(id);
  }, [restEndsAt]);

  // When a countdown ends: timed work counts as a set done; a warm-up or cool-down move moves to the next
  const timerEndsAt = session?.timer && session.timer.pausedLeftMs === undefined ? session.timer.endsAt : null;
  useEffect(() => {
    if (timerEndsAt === null) return;
    const id = window.setTimeout(() => {
      setSession((s) => {
        if (!s || !s.timer || s.timer.endsAt !== timerEndsAt || s.finishedAt) return s;
        if (s.timer.kind === 'work') return withSetDone(s);
        const list = routineOf(s);
        const nextIndex = (s.routineIndex ?? 0) + 1;
        if (nextIndex < list.length) {
          const item = list[nextIndex];
          return { ...s, routineIndex: nextIndex, timer: { kind: 'routine', endsAt: Date.now() + item.seconds * 1000, totalMs: item.seconds * 1000 } };
        }
        return phaseOf(s) === 'warmup' ? { ...s, phase: 'main', routineIndex: 0, timer: null } : { ...s, timer: null, finishedAt: Date.now() };
      });
      vibrate([90]);
    }, Math.max(0, timerEndsAt - Date.now()));
    return () => window.clearTimeout(id);
  }, [timerEndsAt]);

  // Write a finished session to the workout log exactly once
  useEffect(() => {
    if (!session || !session.finishedAt || session.logged) return;
    logSession({
      date: toLocalISODate(new Date(session.finishedAt)),
      dayNumber: session.day.dayNumber,
      title: session.day.title,
      durationMin: Math.max(1, Math.round((session.finishedAt - session.startedAt) / 60000)),
      setsCompleted: completedSets(session),
      programId: session.programId,
    });
    window.dispatchEvent(new Event(WORKOUT_LOGGED_EVENT));
    track('workout_finished');
    setSession({ ...session, logged: true });
  }, [session]);

  const start = useCallback((program: WorkoutProgram, dayIndex: number, trainedDay?: WorkoutDay) => {
    const day = trainedDay ?? program.days[dayIndex];
    if (!day || day.exercises.length === 0) return;
    setSession((current) => {
      const sameDay =
        current && !current.finishedAt && current.day.dayNumber === day.dayNumber && current.day.title === day.title;
      if (sameDay) return current;
      const warm = Boolean(day.warmup?.length);
      return {
        programId: program.id,
        day,
        startedAt: Date.now(),
        exerciseIndex: 0,
        setsDone: day.exercises.map(() => 0),
        rest: null,
        finishedAt: null,
        phase: warm ? 'warmup' : 'main',
        routineIndex: 0,
        timer: null,
      };
    });
    setExpanded(true);
  }, []);

  const isActiveFor = useCallback(
    (day: Pick<WorkoutDay, 'dayNumber' | 'title'>) =>
      Boolean(session && !session.finishedAt && session.day.dayNumber === day.dayNumber && session.day.title === day.title),
    [session]
  );

  const completeSet = useCallback(() => {
    setSession((s) => (!s || s.finishedAt || phaseOf(s) !== 'main' ? s : withSetDone(s)));
  }, []);

  const skipRest = useCallback(
    () =>
      setSession((s) => {
        if (!s) return s;
        const rested = { ...s, rest: null };
        return s.autoStart ? { ...rested, autoStart: false, timer: timerFor(rested) } : rested;
      }),
    []
  );

  const addRest = useCallback((seconds: number) => {
    setSession((s) =>
      s && s.rest
        ? { ...s, rest: { endsAt: s.rest.endsAt + seconds * 1000, totalMs: s.rest.totalMs + seconds * 1000 } }
        : s
    );
  }, []);

  const goTo = useCallback((exerciseIndex: number) => {
    setSession((s) =>
      s && !s.finishedAt && exerciseIndex >= 0 && exerciseIndex < s.day.exercises.length
        ? { ...s, phase: 'main', exerciseIndex, rest: null, timer: null, autoStart: false }
        : s
    );
  }, []);

  const startTimer = useCallback(() => {
    setSession((s) => (s && !s.finishedAt ? { ...s, rest: null, timer: timerFor(s) } : s));
  }, []);

  const toggleTimer = useCallback(() => {
    setSession((s) => {
      if (!s?.timer) return s;
      const { timer } = s;
      if (timer.pausedLeftMs !== undefined) {
        return { ...s, timer: { kind: timer.kind, totalMs: timer.totalMs, endsAt: Date.now() + timer.pausedLeftMs } };
      }
      return { ...s, timer: { ...timer, pausedLeftMs: Math.max(0, timer.endsAt - Date.now()) } };
    });
  }, []);

  const routineGoTo = useCallback((index: number) => {
    setSession((s) => {
      if (!s || s.finishedAt) return s;
      const list = routineOf(s);
      if (index < 0 || index >= list.length) return s;
      return { ...s, routineIndex: index, timer: null };
    });
  }, []);

  const skipPhase = useCallback(() => {
    setSession((s) => {
      if (!s || s.finishedAt) return s;
      const phase = phaseOf(s);
      if (phase === 'warmup') return { ...s, phase: 'main', routineIndex: 0, timer: null };
      if (phase === 'cooldown') return { ...s, timer: null, finishedAt: Date.now() };
      return s;
    });
  }, []);

  const close = useCallback(() => {
    setSession(null);
    setExpanded(false);
  }, []);

  const finish = useCallback(() => {
    setSession((s) => {
      if (!s || s.finishedAt) return s;
      // Nothing done: discard instead of logging an empty workout
      if (completedSets(s) === 0) return null;
      return { ...s, rest: null, timer: null, finishedAt: Date.now() };
    });
    setExpanded(true);
  }, []);

  // Latest session for callbacks that write outside React state
  const sessionRef = useRef<WorkoutSession | null>(null);
  sessionRef.current = session;

  const rate = useCallback((feel: SessionFeel) => {
    const s = sessionRef.current;
    if (!s || !s.finishedAt) return;
    setSessionFeel(toLocalISODate(new Date(s.finishedAt)), s.day.dayNumber, feel);
    window.dispatchEvent(new Event(WORKOUT_LOGGED_EVENT));
    setSession((cur) => (cur && cur.finishedAt ? { ...cur, feel } : cur));
  }, []);

  // If finishing discarded the session, the player has nothing to show
  useEffect(() => {
    if (!session && expanded) setExpanded(false);
  }, [session, expanded]);

  const value = useMemo<WorkoutSessionContextValue>(
    () => ({
      session,
      expanded,
      setExpanded,
      start,
      isActiveFor,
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
    }),
    [session, expanded, start, isActiveFor, completeSet, skipRest, addRest, goTo, startTimer, toggleTimer, routineGoTo, skipPhase, finish, rate, close]
  );

  return <WorkoutSessionContext.Provider value={value}>{children}</WorkoutSessionContext.Provider>;
}

export function useWorkoutSession(): WorkoutSessionContextValue {
  const ctx = useContext(WorkoutSessionContext);
  if (!ctx) throw new Error('useWorkoutSession must be used inside WorkoutSessionProvider');
  return ctx;
}

/** Re-renders on an interval while `intervalMs` is set; returns the current time. */
export function useNow(intervalMs: number | null): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!intervalMs) return;
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);
  return now;
}
