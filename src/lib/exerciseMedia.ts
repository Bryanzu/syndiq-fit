import type { Exercise } from '@/types/workout';
import { exercisePhotoPair, PHOTO_CREDIT } from '@/data/exerciseImages';
import { demoVideos } from './demoVideo';
import { exercisePhoto } from './photos';

/**
 * What to show as an exercise's picture, best first:
 *  1. photo: start and end photos of this exact exercise
 *  2. video: a frame from the exercise's own demo video
 *  3. stock: a general photo of the movement type (only if both of the above fail to load)
 */
export interface ExerciseVisual {
  kind: 'photo' | 'video' | 'stock';
  /** Images to try in order. The next is used when one fails to load. */
  sources: string[];
  /** End position photo, shown in turn with the first to show the movement */
  end?: string;
  /** The image is portrait (a frame from a Short) */
  portrait?: boolean;
  credit?: string;
}

type VisualFields = Pick<Exercise, 'id' | 'movementPattern' | 'equipment' | 'youtubeId'>;

export function exerciseVisual(exercise: VisualFields): ExerciseVisual {
  const stock = exercisePhoto(exercise);
  const pair = exercisePhotoPair(exercise.id);
  if (pair) {
    return { kind: 'photo', sources: [pair.start, stock], end: pair.end ?? undefined, credit: PHOTO_CREDIT };
  }
  // A landscape frame reads best as a picture; a Short's frame only when there is nothing else
  const videos = demoVideos(exercise);
  const video = videos.find((v) => !v.short) ?? videos[0];
  if (video) {
    const base = `https://i.ytimg.com/vi/${video.id}`;
    return video.short
      ? { kind: 'video', sources: [`${base}/oar2.jpg`, stock], portrait: true }
      : { kind: 'video', sources: [`${base}/hq720.jpg`, `${base}/mqdefault.jpg`, stock] };
  }
  return { kind: 'stock', sources: [stock] };
}

/**
 * YouTube answers a missing thumbnail with a small grey placeholder instead of an error.
 * Anything this narrow is treated as missing.
 */
export const isPlaceholderThumbnail = (img: HTMLImageElement) =>
  img.src.includes('i.ytimg.com') && img.naturalWidth > 0 && img.naturalWidth <= 120;
