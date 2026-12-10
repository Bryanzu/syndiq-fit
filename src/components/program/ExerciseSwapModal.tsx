'use client';

import React, { useState, useMemo } from 'react';
import { plainReason } from '@/lib/exerciseCopy';
import { Sheet } from '@/components/ui/Sheet';
import { Exercise, WorkoutExerciseItem, MuscleGroup, WorkoutStyle } from '@/types/workout';
import { getExerciseById, exercises } from '@/data/exercises';
import { isContraindicated } from '@/engine/injuryRules';
import { isExerciseAvailable } from '@/engine/equipmentFilter';
import { adaptExerciseVolume } from '@/engine/volumeRules';
import { avoidsImpact, fitsStyle, isSteadyCardio } from '@/engine/styleRules';
import { UserProfile } from '@/types/questionnaire';
import {
  X,
  ArrowRightLeft,
  ShieldCheck,
  Check,
  Search,
  Dumbbell,
  Clock,
  AlertCircle,
  Sparkles,
} from 'lucide-react';

interface ExerciseSwapModalProps {
  item: WorkoutExerciseItem | null;
  profile: UserProfile;
  isOpen: boolean;
  onClose: () => void;
  onSelectAlternative: (newExercise: Exercise) => void;
  currentWorkoutExercises?: WorkoutExerciseItem[];
  /** The day's style: moves that suit it are listed first, and low-impact days get no jumping */
  style?: WorkoutStyle;
  /** Sets, reps and rest the new move would get in this slot (defaults to its own prescription) */
  prescribe?: (exercise: Exercise) => { sets: number; reps: string; restSeconds: number };
}

export function ExerciseSwapModal({
  item,
  profile,
  isOpen,
  onClose,
  onSelectAlternative,
  currentWorkoutExercises = [],
  style,
  prescribe,
}: ExerciseSwapModalProps) {
  const [searchQuery, setSearchQuery] = useState('');

  // Format muscle helper
  const formatMuscle = (m: MuscleGroup) =>
    m
      .split('_')
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');

  // Compute eligible alternatives
  const availableAlternatives = useMemo(() => {
    if (!item) return [];
    const current = item.exercise;

    // Set of exercise IDs already assigned to this day's workout (excluding the item being replaced)
    const existingWorkoutIds = new Set(
      currentWorkoutExercises
        .map((i) => i.exercise.id)
        .filter((id) => id !== current.id)
    );

    // 1. Direct designated alternatives
    const direct: Exercise[] = (current.alternatives || [])
      .map((id) => getExerciseById(id))
      .filter((ex): ex is Exercise => {
        if (!ex) return false;
        if (ex.id === current.id) return false;
        // Exclude exercises already present in this workout day to prevent accidental duplicates
        if (existingWorkoutIds.has(ex.id)) return false;

        const isSafe = !isContraindicated(ex, profile.injuries);
        const isEquipReady = isExerciseAvailable(ex, profile.availableEquipment);
        return isSafe && isEquipReady;
      });

    // 2. Compatible pool matching same movement pattern or primary muscles
    const pool: Exercise[] = exercises.filter((ex) => {
      if (ex.id === current.id) return false;
      // Prevent duplicates: must not be in current workout day
      if (existingWorkoutIds.has(ex.id)) return false;
      if (direct.some((d) => d.id === ex.id)) return false;

      // Must share either movement pattern or at least one primary muscle group
      const sharesPattern =
        ex.movementPattern &&
        current.movementPattern &&
        ex.movementPattern === current.movementPattern;
      const sharesPrimary = ex.primaryMuscles.some((m) =>
        current.primaryMuscles.includes(m)
      );
      if (!sharesPattern && !sharesPrimary) return false;

      // Must pass joint safety constraints
      if (isContraindicated(ex, profile.injuries)) return false;

      // Must be executable with user's selected equipment
      if (!isExerciseAvailable(ex, profile.availableEquipment)) return false;

      // Experience level safety check for beginners: avoid heavy barbell grinds
      if (
        profile.experience === 'complete_beginner' &&
        ex.tier === 1 &&
        ex.equipment === 'barbell'
      ) {
        return false;
      }

      return true;
    });

    // Same kind of move: a steady effort for a steady effort; no jumping when it is to be avoided;
    // nothing that is only a warm-up or cool-down move
    const steady = isSteadyCardio(current);
    const noJumping = style === 'low_impact' || avoidsImpact(profile);
    const suits = (ex: Exercise) =>
      isSteadyCardio(ex) === steady &&
      !(noJumping && ex.highImpact) &&
      !(ex.roles && !ex.roles.includes('main'));

    // Merge and rank alternatives: direct alternatives first, then compatible pool; moves that suit the day's style first
    const styleRank = (ex: Exercise) => (style && !fitsStyle(ex, style) ? 1 : 0);
    let candidates = [...direct, ...pool]
      .filter(suits)
      .map((ex, order) => ({ ex, order }))
      .sort((a, b) => styleRank(a.ex) - styleRank(b.ex) || a.order - b.order)
      .map(({ ex }) => ex);

    // Filter by search query if user typed anything
    if (searchQuery.trim().length > 0) {
      const q = searchQuery.toLowerCase().trim();
      candidates = candidates.filter(
        (ex) =>
          ex.name.toLowerCase().includes(q) ||
          ex.equipment.toLowerCase().includes(q) ||
          ex.primaryMuscles.some((m) => m.toLowerCase().includes(q))
      );
    }

    return candidates;
  }, [item, profile, currentWorkoutExercises, searchQuery, style]);

  if (!isOpen || !item) return null;

  const currentExercise = item.exercise;

  return (
    <Sheet isOpen={isOpen} onClose={onClose} labelledBy="exercise-swap-title" zClass="z-[100]" maxWidth="max-w-2xl">
        {/* Header - Fixed/Sticky */}
        <div className="flex items-start justify-between p-4 sm:p-6 border-b border-gym-border bg-gym-cardAlt shrink-0 sticky top-0 z-20 transition-colors">
          <div className="flex items-center gap-3 pr-2">
            <div className="w-10 h-10 rounded-2xl bg-gym-lime/15 border border-gym-lime/40 flex items-center justify-center text-gym-limeDark dark:text-gym-lime shrink-0">
              <ArrowRightLeft className="w-5 h-5" />
            </div>
            <div>
              <h3
                id="exercise-swap-title"
                className="font-semibold text-lg sm:text-xl text-gym-text"
              >
                Replace Exercise
              </h3>
              <p className="text-xs sm:text-sm text-gym-textMuted mt-0.5">
                Replacing{' '}
                <span className="text-gym-limeDark dark:text-gym-lime font-bold">
                  {currentExercise.name}
                </span>
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close dialog"
            className="p-2 rounded-2xl text-gym-textMuted hover:text-gym-text hover:brightness-110 transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Current Exercise Context Pill - Sticky */}
        <div className="px-4 sm:px-6 py-2.5 sm:py-3 bg-gym-cardAlt border-b border-gym-border flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm shrink-0 transition-colors">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-gym-textMuted font-medium">Target:</span>
            {currentExercise.primaryMuscles.map((m) => (
              <span
                key={m}
                className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-gym-lime/15 text-gym-limeDark dark:text-gym-lime border border-gym-lime/30"
              >
                {formatMuscle(m)}
              </span>
            ))}
            {currentExercise.movementPattern && (
              <span className="px-2 py-0.5 rounded-md text-xs font-medium bg-gym-cardInner text-gym-silver ">
                {currentExercise.movementPattern.replace('_', ' ')}
              </span>
            )}
          </div>
          <span className="px-2.5 py-0.5 text-xs font-bold uppercase rounded bg-gym-cardInner text-gym-silver ">
            {currentExercise.equipment.replace('_', ' ')}
          </span>
        </div>

        {/* Search Bar - Sticky */}
        <div className="p-3.5 sm:p-5 border-b border-gym-border bg-gym-cardAlt shrink-0 transition-colors">
          <div className="relative">
            <Search className="w-4 h-4 text-gym-textMuted absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name or equipment"
              className="w-full bg-gym-card border border-gym-borderHover focus:border-gym-lime rounded-2xl pl-10 pr-4 py-2.5 text-xs sm:text-sm text-gym-text placeholder:text-gym-textMuted dark:placeholder:text-gym-textMuted focus:outline-none transition-colors"
            />
          </div>
        </div>

        {/* Candidate List - Independently Scrollable */}
        <div className="p-3.5 sm:p-6 overflow-y-auto overscroll-contain touch-pan-y space-y-3.5 flex-1 min-h-0 modal-content-scroll">
          {availableAlternatives.length === 0 ? (
            <div className="p-8 text-center rounded-3xl bg-gym-cardAlt space-y-3 my-4">
              <div className="w-12 h-12 mx-auto rounded-3xl bg-gym-cardInner flex items-center justify-center text-amber-500 dark:text-amber-400">
                <AlertCircle className="w-6 h-6" />
              </div>
              <h4 className="font-bold text-base text-gym-text">
                Nothing else fits
              </h4>
              <p className="text-xs sm:text-sm text-gym-textMuted max-w-md mx-auto leading-relaxed">
                All potential substitutes for{' '}
                <strong className="text-gym-text">
                  {currentExercise.name}
                </strong>{' '}
                are either already scheduled in this workout, require equipment you haven't
                selected, or conflict with your active injury restrictions.
              </p>
              <p className="text-xs text-gym-textMuted max-w-sm mx-auto">
                Tip: You can expand your equipment checklist or adjust joint settings in the
                questionnaire to unlock additional exercise variations.
              </p>
            </div>
          ) : (
            availableAlternatives.map((alt) => {
              // Calculate adapted prescription preview for this alternative
              const volume = prescribe ? prescribe(alt) : adaptExerciseVolume(alt, profile);

              return (
                <div
                  key={alt.id}
                  className="group rounded-3xl bg-gym-cardAlt hover:brightness-110 hover:border-gym-lime/60 p-4 sm:p-5 transition-all space-y-3 shadow-sm "
                >
                  {/* Top: Name, Equipment & Primary Muscles */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="font-bold text-base text-gym-text group-hover:text-gym-limeDark dark:group-hover:text-gym-lime transition-colors">
                          {alt.name}
                        </h4>
                        <span className="px-2 py-0.5 text-xs font-bold uppercase rounded bg-gym-cardInner text-gym-silver ">
                          {alt.equipment.replace('_', ' ')}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                        {alt.primaryMuscles.map((m) => (
                          <span
                            key={m}
                            className="px-2 py-0.5 rounded-full text-xs font-semibold bg-gym-lime/15 text-gym-limeDark dark:text-gym-lime border border-gym-lime/30"
                          >
                            {formatMuscle(m)}
                          </span>
                        ))}
                        {alt.movementPattern && (
                          <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-gym-cardInner text-gym-textMuted">
                            {alt.movementPattern.replace('_', ' ')}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Select Button */}
                    <button
                      type="button"
                      onClick={() => {
                        onSelectAlternative(alt);
                        onClose();
                      }}
                      className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-gym-lime hover:bg-gym-limeLight text-gym-ink font-semibold text-xs sm:text-sm transition-all shrink-0 self-start sm:self-auto min-h-[44px]"
                    >
                      <Check className="w-4 h-4 stroke-[2.5]" />
                      <span>Use this</span>
                    </button>
                  </div>

                  {/* Prescription Preview Grid */}
                  <div className="grid grid-cols-3 gap-2 py-2 px-3 rounded-2xl bg-gym-card text-center text-xs sm:text-sm">
                    <div>
                      <span className="text-xs font-semibold text-gym-textMuted uppercase tracking-wider block">
                        Sets
                      </span>
                      <span className="font-bold text-gym-text text-sm sm:text-base">
                        {volume.sets} Sets
                      </span>
                    </div>
                    <div className="border-x border-gym-border">
                      <span className="text-xs font-semibold text-gym-textMuted uppercase tracking-wider block">
                        Reps
                      </span>
                      <span className="font-bold text-gym-limeDark dark:text-gym-lime text-sm sm:text-base">
                        {volume.reps}
                      </span>
                    </div>
                    <div>
                      <span className="text-xs font-semibold text-gym-textMuted uppercase tracking-wider block">
                        Rest
                      </span>
                      <span className="font-bold text-gym-text text-sm sm:text-base flex items-center justify-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-gym-textMuted" />
                        {volume.restSeconds}s
                      </span>
                    </div>
                  </div>

                  {/* Why Included rationale */}
                  <p className="text-xs text-gym-textMuted line-clamp-2 leading-relaxed">
                    <span className="font-semibold text-gym-text">
                      Why:
                    </span>{' '}
                    {plainReason(alt)}
                  </p>
                </div>
              );
            })
          )}
        </div>

        {/* Safety Footer - Fixed/Sticky */}
        <div className="p-3.5 sm:p-4 bg-gym-cardAlt border-t border-gym-border flex items-center gap-2.5 text-xs text-gym-textMuted shrink-0 sticky bottom-0 z-10 transition-colors">
          <ShieldCheck className="w-4 h-4 text-gym-limeDark dark:text-gym-lime shrink-0" />
          <span>
            Only showing exercises that fit your equipment and injuries.
            Exercises already in today’s session are left out.
          </span>
        </div>
    </Sheet>
  );
}
