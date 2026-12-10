/**
 * Exercise photos from Free Exercise DB (github.com/yuhonas/free-exercise-db), released into the
 * public domain under the Unlicense. Each entry has two photos: the start and end position.
 *
 * Only moves whose photo shows the same exercise, body position and equipment are listed. For
 * the rest, the app shows a frame of the exercise's own demo video instead.
 *
 * Photos load from the jsDelivr CDN, pinned to one commit so they never change under us.
 */
export const PHOTO_LIBRARY_COMMIT = '1932bd844ae839ec2d9bcdc95be43f49636ee0d4';
export const PHOTO_LIBRARY_BASE = `https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@${PHOTO_LIBRARY_COMMIT}/exercises`;
export const PHOTO_CREDIT = 'Photos: Free Exercise DB (public domain)';

/** Exercise id → Free Exercise DB folder */
export const exercisePhotoIds: Record<string, string> = {
  // Chest
  'push-up': 'Pushups',
  'incline-push-up': 'Incline_Push-Up',
  'decline-push-up': 'Decline_Push-Up',
  'diamond-push-up': 'Push-Ups_-_Close_Triceps_Position',
  'wide-push-up': 'Push-Up_Wide',
  'barbell-bench-press': 'Barbell_Bench_Press_-_Medium_Grip',
  'incline-barbell-press': 'Barbell_Incline_Bench_Press_-_Medium_Grip',
  'dumbbell-bench-press': 'Dumbbell_Bench_Press',
  'incline-dumbbell-press': 'Incline_Dumbbell_Press',
  'dumbbell-floor-press': 'Dumbbell_Floor_Press',
  'dumbbell-fly': 'Dumbbell_Flyes',
  'machine-chest-press': 'Machine_Bench_Press',
  'pec-deck-fly': 'Butterfly',
  'cable-crossover': 'Cable_Crossover',
  'low-to-high-cable-fly': 'Low_Cable_Crossover',
  'chest-dip': 'Dips_-_Chest_Version',

  // Back
  superman: 'Superman',
  'pull-up': 'Pullups',
  'chin-up': 'Chin-Up',
  'inverted-row': 'Inverted_Row',
  'lat-pulldown': 'Wide-Grip_Lat_Pulldown',
  'close-grip-pulldown': 'V-Bar_Pulldown',
  'straight-arm-pulldown': 'Straight-Arm_Pulldown',
  'barbell-row': 'Bent_Over_Barbell_Row',
  'dumbbell-row': 'One-Arm_Dumbbell_Row',
  'dumbbell-bent-over-row': 'Bent_Over_Two-Dumbbell_Row',
  'seated-cable-row': 'Seated_Cable_Rows',
  'chest-supported-row': 'Dumbbell_Incline_Row',
  't-bar-row': 'T-Bar_Row_with_Handle',
  'machine-row': 'Leverage_Iso_Row',
  'conventional-deadlift': 'Barbell_Deadlift',
  'trap-bar-deadlift': 'Trap_Bar_Deadlift',
  'face-pull': 'Face_Pull',
  'band-pull-apart': 'Band_Pull_Apart',

  // Shoulders
  'barbell-overhead-press': 'Standing_Military_Press',
  'dumbbell-shoulder-press': 'Dumbbell_Shoulder_Press',
  'machine-shoulder-press': 'Machine_Shoulder_Military_Press',
  'arnold-press': 'Arnold_Dumbbell_Press',
  'dumbbell-lateral-raise': 'Side_Lateral_Raise',
  'cable-lateral-raise': 'Standing_Low-Pulley_Deltoid_Raise',
  'reverse-pec-deck': 'Reverse_Machine_Flyes',
  'barbell-shrug': 'Barbell_Shrug',
  'dumbbell-shrug': 'Dumbbell_Shrug',
  'band-lateral-raise': 'Lateral_Raise_-_With_Bands',
  'band-overhead-press': 'Shoulder_Press_-_With_Bands',

  // Arms
  'barbell-curl': 'Barbell_Curl',
  'dumbbell-curl': 'Dumbbell_Alternate_Bicep_Curl',
  'hammer-curl': 'Hammer_Curls',
  'incline-dumbbell-curl': 'Incline_Dumbbell_Curl',
  'cable-curl': 'Standing_Biceps_Cable_Curl',
  'preacher-curl': 'Preacher_Curl',
  'close-grip-bench-press': 'Close-Grip_Barbell_Bench_Press',
  'triceps-pushdown': 'Triceps_Pushdown',
  'rope-pushdown': 'Triceps_Pushdown_-_Rope_Attachment',
  'overhead-dumbbell-extension': 'Seated_Triceps_Press',
  'skull-crusher': 'EZ-Bar_Skullcrusher',
  'bench-dip': 'Bench_Dips',
  'band-triceps-extension': 'Speed_Band_Overhead_Triceps',

  // Legs
  'bodyweight-squat': 'Bodyweight_Squat',
  'bodyweight-walking-lunge': 'Bodyweight_Walking_Lunge',
  'jump-squat': 'Freehand_Jump_Squat',
  'bodyweight-step-up': 'Step-up_with_Knee_Raise',
  'barbell-back-squat': 'Barbell_Squat',
  'front-squat': 'Front_Barbell_Squat',
  'goblet-squat': 'Goblet_Squat',
  'leg-press': 'Leg_Press',
  'hack-squat': 'Hack_Squat',
  'leg-extension': 'Leg_Extensions',
  'walking-lunge': 'Dumbbell_Lunges',
  'reverse-lunge': 'Dumbbell_Rear_Lunge',
  'bulgarian-split-squat': 'Split_Squat_with_Dumbbells',
  'step-up': 'Dumbbell_Step_Ups',
  'smith-machine-squat': 'Smith_Machine_Squat',
  'band-squat': 'Squats_-_With_Bands',

  // Glutes and hamstrings
  'glute-bridge': 'Butt_Lift_Bridge',
  'single-leg-glute-bridge': 'Single_Leg_Glute_Bridge',
  'donkey-kick': 'Glute_Kickback',
  'romanian-deadlift': 'Romanian_Deadlift',
  'dumbbell-romanian-deadlift': 'Stiff-Legged_Dumbbell_Deadlift',
  'hip-thrust': 'Barbell_Hip_Thrust',
  'lying-leg-curl': 'Lying_Leg_Curls',
  'seated-leg-curl': 'Seated_Leg_Curl',
  'good-morning': 'Good_Morning',
  'hip-abduction-machine': 'Thigh_Abductor',
  'cable-kickback': 'One-Legged_Cable_Kickback',
  'cable-pull-through': 'Pull_Through',
  'band-lateral-walk': 'Monster_Walk',

  // Calves
  'standing-calf-raise': 'Standing_Calf_Raises',
  'seated-calf-raise': 'Seated_Calf_Raise',
  'leg-press-calf-raise': 'Calf_Press_On_The_Leg_Press_Machine',

  // Core
  plank: 'Plank',
  'side-plank': 'Side_Bridge',
  'dead-bug': 'Dead_Bug',
  'bicycle-crunch': 'Air_Bike',
  crunch: 'Crunches',
  'reverse-crunch': 'Reverse_Crunch',
  'mountain-climber': 'Mountain_Climbers',
  'russian-twist': 'Russian_Twist',
  'flutter-kicks': 'Flutter_Kicks',
  'hanging-leg-raise': 'Hanging_Leg_Raise',
  'cable-crunch': 'Cable_Crunch',
  'pallof-press': 'Pallof_Press',

  // Conditioning and functional
  'skater-hops': 'Lateral_Bound',
  'jump-rope': 'Rope_Jumping',
  'tuck-jump': 'Knee_Tuck_Jump',
  'jump-lunge': 'Split_Jump',
  'box-jump': 'Front_Box_Jump',
  'medicine-ball-slam': 'Overhead_Slam',
  'turkish-get-up': 'Kettlebell_Turkish_Get-Up_Lunge_style',
  'farmers-carry': 'Farmers_Walk',

  // Cardio
  'outdoor-run': 'Trail_Running_Walking',
  'treadmill-run': 'Running_Treadmill',
  'treadmill-incline-walk': 'Walking_Treadmill',
  'stationary-bike': 'Bicycling_Stationary',
  'rowing-machine': 'Rowing_Stationary',
  elliptical: 'Elliptical_Trainer',
  'stair-climber': 'Stairmaster',

  // Mobility, warm-up and cool-down
  'cat-cow-stretch': 'Cat_Stretch',
  'worlds-greatest-stretch': 'Worlds_Greatest_Stretch',
  'arm-circles': 'Arm_Circles',
  'shoulder-rolls': 'Shoulder_Circles',
  inchworm: 'Inchworm',
  'torso-twists': 'Middle_Back_Stretch',
  'standing-hamstring-stretch': 'Standing_Toe_Touches',
  'kneeling-hip-flexor-stretch': 'Kneeling_Hip_Flexor',
  'figure-four-stretch': 'Ankle_On_The_Knee',
  'calf-stretch': 'Calf_Stretch_Hands_Against_Wall',
  'childs-pose': 'Childs_Pose',
  'supine-spinal-twist': 'Knee_Across_The_Body',
  'cross-body-shoulder-stretch': 'Shoulder_Stretch',
  'chest-stretch': 'Elbows_Back',
  'overhead-triceps-stretch': 'Triceps_Stretch',
  'standing-side-stretch': 'Standing_Lateral_Stretch',
};


/** Start and end photos for an exercise, or null when the library has no exact match */
export function exercisePhotoPair(exerciseId: string): { start: string; end: string | null } | null {
  const folder = exercisePhotoIds[exerciseId];
  if (!folder) return null;
  return {
    start: `${PHOTO_LIBRARY_BASE}/${folder}/0.jpg`,
    end: `${PHOTO_LIBRARY_BASE}/${folder}/1.jpg`,
  };
}
