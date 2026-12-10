export type MuscleGroup =
  | 'chest'
  | 'lats'
  | 'upper_back'
  | 'traps'
  | 'front_delts'
  | 'side_delts'
  | 'rear_delts'
  | 'biceps'
  | 'triceps'
  | 'forearms'
  | 'abs'
  | 'obliques'
  | 'lower_back'
  | 'quads'
  | 'hamstrings'
  | 'glutes'
  | 'calves';

export type InjuryArea =
  | 'shoulder'
  | 'knee'
  | 'lower_back'
  | 'hip'
  | 'wrist'
  | 'elbow'
  | 'ankle'
  | 'neck'
  | 'other'
  | 'none';

export type EquipmentType = 'barbell' | 'dumbbell' | 'cable' | 'machine' | 'bodyweight' | 'kettlebell';

export type MovementPattern =
  | 'horizontal_push'
  | 'vertical_push'
  | 'horizontal_pull'
  | 'vertical_pull'
  | 'quad_dominant'
  | 'hip_hinge'
  | 'isolation_chest'
  | 'isolation_delts'
  | 'isolation_biceps'
  | 'isolation_triceps'
  | 'isolation_legs'
  | 'core'
  | 'conditioning'
  | 'carry'
  /** Warm-up drills and stretches */
  | 'mobility';

/**
 * The kinds of training a person can ask for. A week can mix several.
 * - strength: resistance training with weights, machines, bands or bodyweight
 * - hiit: short hard work intervals with short rests
 * - full_body: whole-body sessions, every major muscle each time
 * - functional: practical full-body movements (carries, swings, slams, step-ups)
 * - cardio: heart and lungs: steady efforts and intervals
 * - low_impact: Pilates-style control, core, balance and mobility, no jumping
 */
export type WorkoutStyle = 'strength' | 'hiit' | 'full_body' | 'functional' | 'cardio' | 'low_impact';

/** Where a move can go in a session. Most are main work; some only warm up or cool down. */
export type ExerciseRole = 'main' | 'warmup' | 'cooldown';

export type DifficultyLevel = 'beginner' | 'intermediate' | 'advanced';

export interface Exercise {
  id: string;
  name: string;
  primaryMuscles: MuscleGroup[];
  secondaryMuscles: MuscleGroup[];
  equipment: EquipmentType;
  contraindications: InjuryArea[];
  instructions: string[];
  whyIncluded: string;
  youtubeId: string;
  youtubeUrl: string;
  alternatives: string[];
  defaultSets: number;
  defaultReps: string;
  defaultRestSeconds: number;
  intensityNote?: string;
  movementPattern?: MovementPattern;
  tier?: 1 | 2 | 3; // 1 = Main Compound, 2 = Secondary Compound, 3 = Isolation / Accessory
  category?: string;
  difficulty?: DifficultyLevel;
  exerciseType?: 'compound' | 'isolation' | 'bodyweight' | 'cardio' | 'mobility';
  isStrictBodyweight?: boolean; // True ONLY for exercises requiring zero external apparatus/equipment
  suitableGoals?: string[];
  /** Where the move can be used. Missing means main work only. */
  roles?: ExerciseRole[];
  /** Styles this move suits as main work. Missing means it is worked out from the move. */
  styles?: WorkoutStyle[];
  /** Jumping, bounding or sprinting. Left out of low-impact sessions. */
  highImpact?: boolean;
  /** Done on each side (lunges, single-leg work, most stretches) */
  perSide?: boolean;
  /**
   * Kit the move needs, when the equipment type alone does not say it. Every group must be met by
   * one of its items, e.g. [['dumbbells', 'kettlebells'], ['plyo_box']].
   */
  needs?: string[][];
  /** One short coaching cue, shown in warm-ups, cool-downs and the player */
  cue?: string;
}

export interface WorkoutExerciseItem {
  exercise: Exercise;
  sets: number;
  reps: string;
  restSeconds: number;
  intensityNote?: string;
  isSubstituted?: boolean;
  substitutionReason?: string;
  /** Which block of the day this item belongs to (see WorkoutDay.blocks). Missing means straight sets. */
  block?: string;
  /** Timed work: seconds of work per set, counted down by the player */
  workSeconds?: number;
}

/**
 * How a block of the main workout runs.
 * - straight: all sets of one exercise, then the next
 * - superset: two exercises back to back, rest after the pair
 * - circuit: every exercise once in order, rest, repeat for the rounds
 * - intervals: one effort repeated: work, easy recovery, work...
 * - steady: one continuous effort
 */
export type BlockFormat = 'straight' | 'superset' | 'circuit' | 'intervals' | 'steady';

export interface WorkoutBlock {
  id: string;
  label: string;
  format: BlockFormat;
  /** Circuits and supersets: times through the block. Each item's `sets` matches it. */
  rounds?: number;
  /** Rest after each full round, in seconds */
  restBetweenRounds?: number;
  /** One line on how to run it, e.g. "40s on, 20s off. Rest 60s after each round." */
  note?: string;
}

/** One warm-up or cool-down move with how long or how many */
export interface RoutineItem {
  exercise: Exercise;
  /** What to do, e.g. "45 sec", "10 each side", "Hold 30 sec each side" */
  dose: string;
  /** Time the move takes, for the guided timer and the session estimate */
  seconds: number;
}

export interface WorkoutDay {
  dayNumber: number;
  title: string;
  focusMuscles: MuscleGroup[];
  estimatedDuration: number; // in minutes, warm-up and cool-down included
  exercises: WorkoutExerciseItem[];
  /** The kind of session this is */
  style?: WorkoutStyle;
  /** What the session is for, one sentence */
  purpose?: string;
  difficulty?: DifficultyLevel;
  /** Kit the session uses, as readable names */
  equipmentNeeded?: string[];
  /** Groups of the main exercises and how each runs */
  blocks?: WorkoutBlock[];
  warmup?: RoutineItem[];
  cooldown?: RoutineItem[];
  warmupMinutes?: number;
  cooldownMinutes?: number;
  /** Minutes this day is built for: the chosen length, or less when that is too long for the level */
  targetMinutes?: number;
  /** Why the day is shorter than the chosen length */
  timeNote?: string;
}

/** How the program moves on from week to week */
export interface ProgressionPlan {
  /** One line per week of the cycle, e.g. "Week 2: add one round to each circuit" */
  weeks: string[];
  /** How to make a move harder once it feels easy */
  rule: string;
}

export interface WorkoutProgram {
  id: string;
  name: string;
  description: string;
  userProfile: import('./questionnaire').UserProfile;
  days: WorkoutDay[];
  createdAt: string;
  /** Styles the week was built from */
  styles?: WorkoutStyle[];
  /** What the program is for, one sentence */
  goalSummary?: string;
  progression?: ProgressionPlan;
  /** 2 for programs with warm-ups, cool-downs and styles. Missing on older saved programs. */
  version?: number;
}
