'use client';

import React, { useEffect, useMemo, useState, Suspense } from 'react';
import { flushSync } from 'react-dom';
import Link from 'next/link';
import Image from 'next/image';
import { useSearchParams, useRouter } from 'next/navigation';
import { WorkoutProgram, WorkoutExerciseItem, WorkoutDay, Exercise, MuscleGroup } from '@/types/workout';
import { loadActiveProgram, saveActiveProgram, clearActiveProgram } from '@/lib/storage';
import { decodeProfileFromQuery, encodeProfileToQuery } from '@/lib/share';
import { generateWorkoutProgram } from '@/engine/programAssembler';
import { PlanHeader } from '@/components/program/PlanHeader';
import { DayTabs } from '@/components/program/DayTabs';
import { ExerciseCard } from '@/components/program/ExerciseCard';
import { ExerciseDetailModal } from '@/components/program/ExerciseDetailModal';
import { ExerciseSwapModal } from '@/components/program/ExerciseSwapModal';
import { VideoModal } from '@/components/program/VideoModal';
import { ShareQrModal } from '@/components/program/ShareQrModal';
import { BodyFigure } from '@/components/body/BodyFigure';
import { calculateWorkoutDuration } from '@/engine/volumeRules';
import { dayBlocks, estimateDayMinutes } from '@/engine/sessionTiming';
import { progressDay, weekOfCycle } from '@/engine/progression';
import { equipmentNeededFor } from '@/engine/equipmentNames';
import { swapPrescription } from '@/lib/swapPrescription';
import { SessionEntry, lastFeel, loadWorkoutLog, logSession, setSessionFeel, toLocalISODate } from '@/lib/progress';
import { WORKOUT_LOGGED_EVENT } from '@/lib/workoutSession';
import {
  BlockHeading,
  CompletionSection,
  RebuildNote,
  RoutineSection,
  SectionHeading,
  SessionOverview,
} from '@/components/program/SessionSections';
import { Sheet } from '@/components/ui/Sheet';
import { toast } from '@/components/ui/Toaster';
import { useWorkoutSession } from '@/context/WorkoutSessionContext';
import { track } from '@/lib/analytics/client';
import { Sparkles, Trash2, X, Play } from 'lucide-react';

function ProgramContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [program, setProgram] = useState<WorkoutProgram | null>(null);
  const [activeDayIndex, setActiveDayIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const workout = useWorkoutSession();

  // Row-to-sheet morph: which row carries the shared name, and whether the open sheet does
  const [morphIndex, setMorphIndex] = useState<number | null>(null);
  const [detailIndex, setDetailIndex] = useState<number | null>(null);
  const [sheetMorph, setSheetMorph] = useState(false);

  const canMorph = () =>
    typeof document !== 'undefined' &&
    'startViewTransition' in document &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /** Opens the instructions; where the browser supports it, the row grows into the sheet. */
  const openDetails = (item: WorkoutExerciseItem, idx: number) => {
    if (!canMorph()) {
      setSheetMorph(false);
      setSelectedItemForDetails(item);
      return;
    }
    flushSync(() => setMorphIndex(idx));
    (document as any).startViewTransition(() => {
      flushSync(() => {
        setMorphIndex(null);
        setSheetMorph(true);
        setDetailIndex(idx);
        setSelectedItemForDetails(item);
      });
    });
  };

  /** Closes the instructions, shrinking the sheet back into its row. */
  const closeDetails = () => {
    if (!canMorph() || !sheetMorph || detailIndex === null) {
      setSelectedItemForDetails(null);
      return;
    }
    const idx = detailIndex;
    const transition = (document as any).startViewTransition(() => {
      flushSync(() => {
        setSelectedItemForDetails(null);
        setMorphIndex(idx);
      });
    });
    transition.finished.finally(() => {
      setMorphIndex(null);
      setDetailIndex(null);
      setSheetMorph(false);
    });
  };

  // Active muscle highlight state for Body Visualizer
  const [hoveredPrimary, setHoveredPrimary] = useState<MuscleGroup[]>([]);
  const [hoveredSecondary, setHoveredSecondary] = useState<MuscleGroup[]>([]);

  // Modals state
  const [selectedItemForDetails, setSelectedItemForDetails] = useState<WorkoutExerciseItem | null>(null);
  const [selectedExerciseForVideo, setSelectedExerciseForVideo] = useState<Exercise | null>(null);
  const [selectedItemForSwap, setSelectedItemForSwap] = useState<WorkoutExerciseItem | null>(null);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [isClearModalOpen, setIsClearModalOpen] = useState(false);

  // The workout log: when each day was last done and how it felt, which moves the next session a step
  const [log, setLog] = useState<SessionEntry[]>([]);
  useEffect(() => {
    const refresh = () => setLog(loadWorkoutLog());
    refresh();
    window.addEventListener(WORKOUT_LOGGED_EVENT, refresh);
    return () => window.removeEventListener(WORKOUT_LOGGED_EVENT, refresh);
  }, []);

  // Progression applies to plans built with blocks; older plans are shown as they were saved
  const trainedDay = useMemo<WorkoutDay | null>(() => {
    if (!program) return null;
    const day = program.days[activeDayIndex] || program.days[0];
    if (!day) return null;
    if (!program.version || !day.blocks?.length) return day;
    return progressDay(day, weekOfCycle(program.createdAt), lastFeel(program, log));
  }, [program, activeDayIndex, log]);

  // Load active plan from query param or localStorage
  useEffect(() => {
    const q = searchParams.get('p');
    if (q) {
      const decodedProfile = decodeProfileFromQuery(q);
      if (decodedProfile) {
        const generated = generateWorkoutProgram(decodedProfile);
        setProgram(generated);
        saveActiveProgram(generated);
        track('share_opened');
        setIsLoading(false);
        return;
      }
    }

    const saved = loadActiveProgram();
    if (saved) {
      setProgram(saved);
    }
    setIsLoading(false);
  }, [searchParams]);

  // Handle PDF Generation
  const handleDownloadPdf = async () => {
    if (!program) return;
    setIsGeneratingPdf(true);
    try {
      const { generateWorkoutPdf } = await import('@/lib/pdfGenerator');
      await generateWorkoutPdf(program);
    } catch (err) {
      console.error('PDF export failed:', err);
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  // Handle Exercise Swap: the new move takes the slot's place in its block
  const handleSelectAlternative = (newExercise: Exercise) => {
    if (!program || !selectedItemForSwap) return;

    const currentDay = program.days[activeDayIndex];
    if (!currentDay) return;
    const slot = selectedItemForSwap;
    const index = currentDay.exercises.findIndex((x) => x.exercise.id === slot.exercise.id && x.block === slot.block);
    if (index === -1) return;

    // Defensive duplicate check: exercise cannot already be in today's routine (excluding the replaced slot)
    const isDuplicate = currentDay.exercises.some((item, i) => i !== index && item.exercise.id === newExercise.id);
    if (isDuplicate) {
      toast(`${newExercise.name} is already in today's session. Pick a different exercise.`);
      return;
    }

    const base = currentDay.exercises[index];
    const format = currentDay.blocks?.find((b) => b.id === base.block)?.format;
    const updatedExercises: WorkoutExerciseItem[] = currentDay.exercises.map((item, i) =>
      i === index
        ? {
            ...item,
            exercise: newExercise,
            ...swapPrescription(base, newExercise, program.userProfile, format),
            isSubstituted: true,
            substitutionReason: 'Your swap',
          }
        : item
    );

    const updatedDay: WorkoutDay = { ...currentDay, exercises: updatedExercises };
    if (currentDay.blocks?.length) {
      updatedDay.estimatedDuration = estimateDayMinutes(updatedDay);
      if (currentDay.style) {
        updatedDay.equipmentNeeded = equipmentNeededFor(
          [...updatedExercises.map((i) => i.exercise), ...(currentDay.warmup ?? []).map((i) => i.exercise)],
          currentDay.style
        );
      }
    } else {
      // Plans saved before blocks existed keep their own estimate
      updatedDay.estimatedDuration = calculateWorkoutDuration(updatedExercises);
    }

    const updatedDays = [...program.days];
    updatedDays[activeDayIndex] = updatedDay;
    const updatedProgram = { ...program, days: updatedDays };
    setProgram(updatedProgram);
    saveActiveProgram(updatedProgram);
  };

  // Handle program reset / clear
  const handleConfirmClearProgram = () => {
    clearActiveProgram();
    setProgram(null);
    setIsClearModalOpen(false);
    // Remove query params to ensure refreshing page doesn't repopulate
    router.replace('/program');
  };

  if (isLoading) {
    return (
      <div className="page py-6 sm:py-10 space-y-8" aria-busy="true" aria-label="Loading workout program">
        <div className="space-y-3">
          <div className="skeleton h-4 w-28" />
          <div className="skeleton h-9 w-3/4 max-w-md" />
          <div className="skeleton h-4 w-full max-w-lg" />
        </div>
        <div className="flex gap-2">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="skeleton h-10 w-24 !rounded-full" />
          ))}
        </div>
        <div className="space-y-4 max-w-2xl">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="skeleton h-24 w-full" />
          ))}
        </div>
      </div>
    );
  }

  // Empty state if no program exists
  if (!program) {
    return (
      <div className="page py-8 sm:py-14 max-w-3xl animate-fadeIn">
        <div className="relative isolate overflow-hidden rounded-3xl">
          <Image
            src="/images/workout-empty.jpg"
            alt=""
            fill
            className="object-cover -z-20"
            sizes="(max-width: 768px) 100vw, 768px"
            priority
          />
          <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/90 via-black/55 to-black/20" />
          <div className="p-7 sm:p-10 pt-44 sm:pt-60 space-y-4 text-white">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-gym-lime">Ready when you are</p>
            <h1 className="text-3xl sm:text-4xl font-light tracking-tight leading-tight">
              No active <strong className="font-semibold">workout program</strong>
            </h1>
            <p className="text-sm sm:text-base text-white/75 max-w-lg leading-relaxed">
              Answer nine quick questions and your week is ready. Your last answers are saved.
            </p>
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <Link href="/questionnaire" className="btn-primary px-7">
                <Sparkles className="w-4 h-4" /> Create new program
              </Link>
              <Link href="/meal-planner" className="btn bg-white/15 text-white backdrop-blur hover:bg-gym-card/25">
                Plan my meals
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const baseDay = program.days[activeDayIndex] || program.days[0];
  const dayIndex = program.days.indexOf(baseDay);
  // The day as it is trained this week: the cycle's step, moved by how the last session felt
  const week = weekOfCycle(program.createdAt);
  const feel = lastFeel(program, log);
  const currentDay = trainedDay ?? baseDay;
  const blocks = dayBlocks(currentDay);
  const lastDone = [...log]
    .filter((e) => e.dayNumber === currentDay.dayNumber && Date.parse(e.completedAt) >= Date.parse(program.createdAt))
    .pop();

  const startWorkout = () => workout.start(program, dayIndex, currentDay);
  const logWithoutPlayer = () => {
    logSession({
      date: toLocalISODate(),
      dayNumber: currentDay.dayNumber,
      title: currentDay.title,
      durationMin: currentDay.estimatedDuration,
      setsCompleted: currentDay.exercises.reduce((n, i) => n + i.sets, 0),
      programId: program.id,
    });
    window.dispatchEvent(new Event(WORKOUT_LOGGED_EVENT));
    toast(`Day ${currentDay.dayNumber} marked as done`);
  };
  const rateToday = (f: 'easy' | 'right' | 'hard') => {
    setSessionFeel(toLocalISODate(), currentDay.dayNumber, f);
    window.dispatchEvent(new Event(WORKOUT_LOGGED_EVENT));
  };

  // Derive muscle highlights for body map
  const activeDayPrimary = hoveredPrimary.length > 0 ? hoveredPrimary : currentDay.focusMuscles;
  const activeDaySecondary = hoveredSecondary;
  const muscleIntensity: Partial<Record<MuscleGroup, number>> = {};
  activeDaySecondary.forEach((m) => (muscleIntensity[m] = 0.35));
  activeDayPrimary.forEach((m) => (muscleIntensity[m] = 1));

  const shareUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/program?p=${encodeProfileToQuery(program.userProfile)}`
      : '';

  return (
    <>
      <div className="page pb-8 pt-1 sm:py-10 space-y-8">
        <PlanHeader
          program={program}
          onDownloadPdf={handleDownloadPdf}
          onOpenShare={() => setIsShareModalOpen(true)}
          onClearProgram={() => setIsClearModalOpen(true)}
          isGeneratingPdf={isGeneratingPdf}
        />

        <div className="space-y-3">
          <h2 className="text-xl font-bold tracking-tight text-gym-text">Your week</h2>
          <DayTabs
            days={program.days}
            activeDayIndex={activeDayIndex}
            onSelectDay={(idx) => {
              setActiveDayIndex(idx);
              setHoveredPrimary([]);
              setHoveredSecondary([]);
            }}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          <div className="lg:col-span-7 min-w-0 space-y-9">
            <div className="space-y-3">
              <div className="flex items-baseline justify-between gap-3">
                <h3 className="text-base sm:text-lg font-semibold text-gym-text">
                  {currentDay.title.replace(/^Day \d+\s*[—–-]\s*/, '')}
                </h3>
                <span className="t-small shrink-0">
                  {currentDay.exercises.length} exercises · ~{currentDay.estimatedDuration} min
                </span>
              </div>
              <button type="button" onClick={startWorkout} className="btn-primary w-full sm:w-auto sm:px-7">
                <Play className="w-4 h-4 fill-current" />
                {workout.isActiveFor(currentDay) ? 'Resume workout' : 'Start workout'}
              </button>
            </div>

            {program.version ? (
              <SessionOverview program={program} day={currentDay} week={week} feel={feel} />
            ) : (
              <RebuildNote />
            )}

            {currentDay.warmup && currentDay.warmup.length > 0 && (
              <RoutineSection
                step="02"
                title="Warm-up"
                items={currentDay.warmup}
                minutes={currentDay.warmupMinutes}
                intro="Raises your heart rate, loosens the joints you are about to use and wakes up the muscles that work today."
                onOpenVideo={(it) => setSelectedExerciseForVideo(it.exercise)}
              />
            )}

            <section aria-labelledby="main-workout-title">
              <SectionHeading
                step={program.version ? '03' : '01'}
                id="main-workout-title"
                title="Main workout"
                aside={`${currentDay.exercises.length} exercises`}
              />
              {blocks.map(({ block, items }) => (
                <div key={block.id}>
                  <BlockHeading block={block} showLabel={blocks.length > 1 || block.format !== 'straight'} />
                  <div className="divide-line">
                    {items.map((item) => {
                      const idx = currentDay.exercises.indexOf(item);
                      return (
                        <ExerciseCard
                          key={`${item.exercise.id}-${idx}`}
                          item={item}
                          index={idx}
                          format={block.format}
                          onOpenDetails={() => openDetails(item, idx)}
                          morphName={morphIndex === idx ? 'exercise-surface' : undefined}
                          onOpenVideo={() => setSelectedExerciseForVideo(item.exercise)}
                          onOpenSwap={() => setSelectedItemForSwap(item)}
                          onHoverMuscles={(pri, sec) => {
                            setHoveredPrimary(pri);
                            setHoveredSecondary(sec);
                          }}
                          onLeaveMuscles={() => {
                            setHoveredPrimary([]);
                            setHoveredSecondary([]);
                          }}
                        />
                      );
                    })}
                  </div>
                </div>
              ))}
            </section>

            {currentDay.cooldown && currentDay.cooldown.length > 0 && (
              <RoutineSection
                step="04"
                title="Cool-down"
                items={currentDay.cooldown}
                minutes={currentDay.cooldownMinutes}
                intro="Brings your breathing and heart rate down slowly, then stretches what you trained. Breathe out as you ease into each stretch."
                onOpenVideo={(it) => setSelectedExerciseForVideo(it.exercise)}
              />
            )}

            {program.version ? (
              <CompletionSection
                last={lastDone}
                active={workout.isActiveFor(currentDay)}
                onStart={startWorkout}
                onLog={logWithoutPlayer}
                onRate={rateToday}
              />
            ) : null}
          </div>

          <div className="lg:col-span-5 min-w-0 lg:sticky lg:top-24 space-y-4">
            <div className="flex items-baseline justify-between gap-3">
              <h3 className="t-eyebrow">Muscles worked</h3>
              <span className="t-small hidden lg:inline">Hover an exercise to highlight</span>
            </div>

            <div className="surface grid grid-cols-2 gap-2 !rounded-[32px] p-4">
              <BodyFigure view="front" build={program.userProfile.gender} selected={null} intensity={muscleIntensity} interactive={false} className="mx-auto w-full max-w-[11rem]" />
              <BodyFigure view="back" build={program.userProfile.gender} selected={null} intensity={muscleIntensity} interactive={false} className="mx-auto w-full max-w-[11rem]" />
            </div>

            <p className="t-small leading-relaxed">
              Day {currentDay.dayNumber} trains{' '}
              <strong className="text-gym-limeDark dark:text-gym-lime font-semibold">
                {currentDay.focusMuscles.map((m) => m.replace('_', ' ')).join(', ')}
              </strong>{' '}
              today.
            </p>
          </div>
        </div>
      </div>

      {/* Modals rendered outside animated stacking context */}
      <ExerciseDetailModal
        item={selectedItemForDetails}
        isOpen={Boolean(selectedItemForDetails)}
        onClose={closeDetails}
        morph={sheetMorph}
        format={currentDay.blocks?.find((b) => b.id === selectedItemForDetails?.block)?.format}
        onOpenVideo={() => {
          if (selectedItemForDetails) {
            setSelectedExerciseForVideo(selectedItemForDetails.exercise);
          }
        }}
        onOpenSwap={() => {
          if (selectedItemForDetails) {
            const item = selectedItemForDetails;
            setSheetMorph(false);
            setSelectedItemForDetails(null);
            setSelectedItemForSwap(item);
          }
        }}
      />

      <VideoModal
        exercise={selectedExerciseForVideo}
        isOpen={Boolean(selectedExerciseForVideo)}
        onClose={() => setSelectedExerciseForVideo(null)}
      />

      <ExerciseSwapModal
        item={selectedItemForSwap}
        profile={program.userProfile}
        currentWorkoutExercises={currentDay.exercises}
        style={currentDay.style}
        prescribe={(ex) => {
          const slot = selectedItemForSwap!;
          const base = baseDay.exercises.find((x) => x.exercise.id === slot.exercise.id && x.block === slot.block) ?? slot;
          const format = currentDay.blocks?.find((b) => b.id === slot.block)?.format;
          return swapPrescription(base, ex, program.userProfile, format);
        }}
        isOpen={Boolean(selectedItemForSwap)}
        onClose={() => setSelectedItemForSwap(null)}
        onSelectAlternative={handleSelectAlternative}
      />

      <ShareQrModal
        shareUrl={shareUrl}
        isOpen={isShareModalOpen}
        onClose={() => setIsShareModalOpen(false)}
      />

      {/* Clear Active Program Confirmation */}
      <Sheet
        isOpen={isClearModalOpen}
        onClose={() => setIsClearModalOpen(false)}
        labelledBy="clear-program-title"
        maxWidth="max-w-md"
      >
        <div className="p-6 sm:p-8 space-y-6">
          <div className="flex items-start justify-between">
            <span className="flex size-12 items-center justify-center rounded-3xl bg-red-500/10 text-red-500">
              <Trash2 className="w-6 h-6" />
            </span>
            <button type="button" onClick={() => setIsClearModalOpen(false)} className="btn-icon" aria-label="Close dialog">
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="space-y-2">
            <h3 id="clear-program-title" className="t-section !text-xl">
              Clear Active Workout Program?
            </h3>
            <p className="t-small leading-relaxed">
              This removes the current schedule from this device. Your questionnaire answers are kept, so you can
              generate a new program anytime.
            </p>
            <p className="t-small pt-2 border-t hairline">
              Your meal plan, food inventory and feedback are not affected.
            </p>
          </div>

          <div className="flex flex-col-reverse sm:flex-row gap-2.5">
            <button type="button" onClick={() => setIsClearModalOpen(false)} className="btn-secondary flex-1">
              Keep Program
            </button>
            <button type="button" onClick={handleConfirmClearProgram} className="btn flex-1 bg-red-600 text-white hover:bg-red-700">
              Yes, Clear Program
            </button>
          </div>
        </div>
      </Sheet>
    </>
  );
}

export default function ProgramPage() {
  return (
    <Suspense
      fallback={
        <div className="page py-6 sm:py-10 space-y-8" aria-busy="true" aria-label="Loading workout program">
        <div className="space-y-3">
          <div className="skeleton h-4 w-28" />
          <div className="skeleton h-9 w-3/4 max-w-md" />
          <div className="skeleton h-4 w-full max-w-lg" />
        </div>
        <div className="flex gap-2">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="skeleton h-10 w-24 !rounded-full" />
          ))}
        </div>
        <div className="space-y-4 max-w-2xl">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="skeleton h-24 w-full" />
          ))}
        </div>
      </div>
      }
    >
      <ProgramContent />
    </Suspense>
  );
}
