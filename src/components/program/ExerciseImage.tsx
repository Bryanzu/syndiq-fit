'use client';

import React, { useState } from 'react';
import type { Exercise } from '@/types/workout';
import { exerciseVisual, isPlaceholderThumbnail } from '@/lib/exerciseMedia';

type ImageExercise = Pick<Exercise, 'id' | 'name' | 'movementPattern' | 'equipment' | 'youtubeId'>;

interface ExerciseImageProps {
  exercise: ImageExercise;
  /**
   * cover: fill the box, cropping the edges (list thumbnails).
   * contain: show the whole picture, on white for photos or a blurred copy for video frames.
   */
  fit?: 'cover' | 'contain';
  /** Fade between the start and end photos to show the movement */
  animate?: boolean;
  /** Which photo to show when there are two. Ignored for video frames. */
  position?: 'start' | 'end';
  /** Read out to screen readers. Leave empty when the exercise name is right beside the image. */
  alt?: string;
  eager?: boolean;
  className?: string;
}

/**
 * The picture for an exercise: a photo of that exact exercise when there is one, otherwise a frame
 * from its demo video, and a general movement photo only if those fail to load.
 * Fills its nearest positioned parent.
 */
export function ExerciseImage(props: ExerciseImageProps) {
  // Keyed so the fallback state starts fresh when the exercise changes (after a swap, say)
  return <ExerciseImageInner key={`${props.exercise.id}:${props.position ?? 'start'}`} {...props} />;
}

function ExerciseImageInner({
  exercise,
  fit = 'cover',
  animate = false,
  position = 'start',
  alt = '',
  eager = false,
  className = '',
}: ExerciseImageProps) {
  const visual = exerciseVisual(exercise);
  const sources = position === 'end' && visual.end ? [visual.end, ...visual.sources] : visual.sources;
  const [attempt, setAttempt] = useState(0);
  const [endFailed, setEndFailed] = useState(false);

  const src = sources[Math.min(attempt, sources.length - 1)];
  const onFirst = attempt === 0;
  const isPhoto = visual.kind === 'photo' && onFirst;
  const isPortraitFrame = Boolean(visual.portrait) && onFirst;
  const contain = fit === 'contain' && (isPhoto || isPortraitFrame);
  const showEnd = animate && position === 'start' && Boolean(visual.end) && onFirst && !endFailed;
  const next = () => setAttempt((a) => (a < sources.length - 1 ? a + 1 : a));

  return (
    <span
      className={`absolute inset-0 block overflow-hidden ${isPhoto ? 'bg-white' : 'bg-gym-cardInner'} ${className}`}
      role={alt ? 'img' : undefined}
      aria-label={alt || undefined}
      aria-hidden={alt ? undefined : true}
      data-exercise-image={isPhoto ? 'photo' : visual.kind === 'video' && onFirst ? 'video' : 'stock'}
    >
      {contain && !isPhoto && (
        // eslint-disable-next-line @next/next/no-img-element -- a blurred copy behind a portrait video frame
        <img src={src} alt="" className="absolute inset-0 h-full w-full scale-125 object-cover opacity-50 blur-2xl" />
      )}
      {/* eslint-disable-next-line @next/next/no-img-element -- remote photos and YouTube frames, with a fallback chain */}
      <img
        src={src}
        alt=""
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        draggable={false}
        onError={next}
        onLoad={(e) => {
          if (isPlaceholderThumbnail(e.currentTarget)) next();
        }}
        className={`absolute inset-0 h-full w-full ${contain ? 'object-contain' : 'object-cover'}`}
      />
      {showEnd && (
        // eslint-disable-next-line @next/next/no-img-element -- the end position, faded in and out over the start
        <img
          src={visual.end}
          alt=""
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          draggable={false}
          onError={() => setEndFailed(true)}
          className={`exercise-photo-end absolute inset-0 h-full w-full ${contain ? 'object-contain' : 'object-cover'}`}
        />
      )}
    </span>
  );
}
