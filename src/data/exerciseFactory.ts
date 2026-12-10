import type {
  DifficultyLevel,
  EquipmentType,
  Exercise,
  ExerciseRole,
  InjuryArea,
  MovementPattern,
  MuscleGroup,
  WorkoutStyle,
} from '@/types/workout';
import { exerciseVideos } from './exerciseVideos';

const youtubeSearch = (name: string) =>
  `https://www.youtube.com/results?search_query=${encodeURIComponent(name + ' proper form')}`;

export interface ExerciseOptions {
  intensityNote?: string;
  movementPattern?: MovementPattern;
  tier?: 1 | 2 | 3;
  category?: string;
  difficulty?: DifficultyLevel;
  exerciseType?: 'compound' | 'isolation' | 'bodyweight' | 'cardio' | 'mobility';
  isStrictBodyweight?: boolean;
  suitableGoals?: string[];
  roles?: ExerciseRole[];
  styles?: WorkoutStyle[];
  highImpact?: boolean;
  perSide?: boolean;
  needs?: string[][];
  cue?: string;
}

/** Builds one library entry. Demo videos are looked up by id from exerciseVideos. */
export const E = (
  id: string,
  name: string,
  equipment: EquipmentType,
  primaryMuscles: MuscleGroup[],
  secondaryMuscles: MuscleGroup[],
  contraindications: InjuryArea[],
  defaultSets: number,
  defaultReps: string,
  defaultRestSeconds: number,
  instructions: string[],
  whyIncluded: string,
  alternatives: string[],
  options?: ExerciseOptions
): Exercise => ({
  id,
  name,
  primaryMuscles,
  secondaryMuscles,
  equipment,
  contraindications,
  instructions,
  whyIncluded,
  youtubeId: exerciseVideos[id]?.id ?? '',
  youtubeUrl: exerciseVideos[id] ? `https://www.youtube.com/watch?v=${exerciseVideos[id].id}` : youtubeSearch(name),
  alternatives,
  defaultSets,
  defaultReps,
  defaultRestSeconds,
  intensityNote: options?.intensityNote,
  movementPattern: options?.movementPattern,
  tier: options?.tier,
  category: options?.category,
  difficulty: options?.difficulty || 'intermediate',
  exerciseType: options?.exerciseType || (equipment === 'bodyweight' ? 'bodyweight' : 'compound'),
  isStrictBodyweight: Boolean(options?.isStrictBodyweight),
  suitableGoals: options?.suitableGoals || ['muscle_building', 'build_strength', 'general_fitness'],
  ...(options?.roles && { roles: options.roles }),
  ...(options?.styles && { styles: options.styles }),
  ...(options?.highImpact && { highImpact: true }),
  ...(options?.perSide && { perSide: true }),
  ...(options?.needs && { needs: options.needs }),
  ...(options?.cue && { cue: options.cue }),
});
