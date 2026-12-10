import type { Exercise } from '@/types/workout';
import { exerciseVideos, type ExerciseVideo } from '@/data/exerciseVideos';
import { exerciseQuickVideos, exerciseShorts } from '@/data/exerciseVideoChoices';

/** Which of an exercise's demos this is: a YouTube Short, a short how-to, or the full video */
export type DemoKind = 'short' | 'quick' | 'full';
export interface DemoChoice extends ExerciseVideo {
  kind: DemoKind;
}

export const DEMO_LABELS: Record<DemoKind, string> = { short: 'Short', quick: 'Quick guide', full: 'Full video' };

/**
 * An exercise's checked demos, best first: a YouTube Short, then a short how-to video, then the
 * full video (starting where the exercise is shown). Looked up by exercise id first, so programs
 * saved before the videos were added still get them.
 */
export function demoVideos(exercise: Pick<Exercise, 'id' | 'youtubeId'>): DemoChoice[] {
  const out: DemoChoice[] = [];
  const short = exerciseShorts[exercise.id];
  if (short) out.push({ ...short, short: true, kind: 'short' });
  const quick = exerciseQuickVideos[exercise.id];
  if (quick) out.push({ ...quick, kind: 'quick' });
  const full = exerciseVideos[exercise.id];
  if (full) out.push({ ...full, kind: 'full' });
  else if (out.length === 0 && exercise.youtubeId?.trim()) out.push({ id: exercise.youtubeId.trim(), title: '', channel: '', kind: 'full' });
  return out.filter((v, i) => out.findIndex((o) => o.id === v.id) === i);
}

/** The first demo for an exercise, or null when there isn't one */
export function demoVideo(exercise: Pick<Exercise, 'id' | 'youtubeId'>): DemoChoice | null {
  return demoVideos(exercise)[0] ?? null;
}

/** On YouTube: a Short opens in the Shorts player; a full video opens at its start */
export const youtubeWatchUrl = (videoId: string, options: { short?: boolean; start?: number } = {}) =>
  options.short
    ? `https://www.youtube.com/shorts/${videoId}`
    : `https://www.youtube.com/watch?v=${videoId}${options.start ? `&t=${options.start}s` : ''}`;

export const youtubeSearchUrl = (exerciseName: string) =>
  `https://www.youtube.com/results?search_query=${encodeURIComponent(exerciseName + ' proper form')}`;

/** The privacy-enhanced embed. Plays straight away and inline on phones, from `start` seconds if given. */
export const youtubeEmbedUrl = (videoId: string, start?: number) =>
  `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&playsinline=1&rel=0&modestbranding=1${start ? `&start=${start}` : ''}`;

export const youtubeThumbnailUrl = (videoId: string) => `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;

/** Where an "open on YouTube" link should go: the video itself, or a search when there is none. */
export function demoLink(exercise: Pick<Exercise, 'id' | 'youtubeId' | 'youtubeUrl' | 'name'>): string {
  const video = demoVideo(exercise);
  if (video) return youtubeWatchUrl(video.id, video);
  return exercise.youtubeUrl || youtubeSearchUrl(exercise.name);
}
