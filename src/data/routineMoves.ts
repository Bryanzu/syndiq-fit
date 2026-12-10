import type { Exercise } from '@/types/workout';
import { E } from './exerciseFactory';

/**
 * Warm-up and cool-down moves. These never appear as main work.
 *
 * defaultReps is the dose used when a routine is built:
 *  - "30s" is a timed move (or a timed hold for stretches)
 *  - "10" is a rep count
 * perSide doubles the time: the dose is done on each side.
 */
const warm = {
  tier: 3 as const,
  movementPattern: 'mobility' as const,
  exerciseType: 'mobility' as const,
  isStrictBodyweight: true,
  difficulty: 'beginner' as const,
  roles: ['warmup' as const],
};
const cool = { ...warm, roles: ['cooldown' as const] };

export const routineMoves: Exercise[] = [
  // ═════════════════════════════════════════════════════════════════════
  // WARM-UP: raise the heart rate, loosen joints, prime the patterns
  // ═════════════════════════════════════════════════════════════════════
  E('march-in-place', 'March in Place', 'bodyweight', ['quads', 'calves'], ['abs'], [], 1, '45s', 0,
    ['Stand tall and march on the spot, lifting your knees to hip height', 'Swing your arms in time with your legs', 'Start easy and get a little quicker as you go'],
    'A gentle way to raise your heart rate and warm the legs.',
    ['jog-in-place', 'step-jacks'],
    { ...warm, category: 'cardio', movementPattern: 'conditioning', cue: 'Tall posture, easy breathing.' }
  ),
  E('jog-in-place', 'Jog in Place', 'bodyweight', ['quads', 'calves'], ['hamstrings', 'glutes'], ['ankle'], 1, '45s', 0,
    ['Jog lightly on the spot, landing on the balls of your feet', 'Keep your arms relaxed and moving', 'Build from easy to a comfortable, steady pace'],
    'Lifts your heart rate and body temperature before training.',
    ['march-in-place', 'high-knees'],
    { ...warm, category: 'cardio', movementPattern: 'conditioning', highImpact: true, cue: 'Light, quiet feet.' }
  ),
  E('step-jacks', 'Step Jacks (No-Jump Jacks)', 'bodyweight', ['side_delts', 'glutes'], ['calves', 'quads'], [], 1, '40s', 0,
    ['Stand with feet together and arms by your sides', 'Step one foot out to the side as you raise both arms overhead', 'Step back in as your arms come down, then step out with the other foot'],
    'All the warm-up of jumping jacks with no jumping.',
    ['jumping-jacks', 'march-in-place'],
    { ...warm, category: 'cardio', movementPattern: 'conditioning', cue: 'Reach your arms all the way up.' }
  ),
  E('butt-kicks', 'Butt Kicks', 'bodyweight', ['hamstrings', 'quads'], ['calves'], ['knee', 'ankle'], 1, '30s', 0,
    ['Jog on the spot, bringing each heel up towards your glutes', 'Keep your knees pointing down and your chest tall', 'Stay quick and light on your feet'],
    'Warms the hamstrings and loosens the front of the thighs.',
    ['jog-in-place', 'march-in-place'],
    { ...warm, category: 'cardio', movementPattern: 'conditioning', highImpact: true, cue: 'Quick heels, relaxed shoulders.' }
  ),
  E('arm-circles', 'Arm Circles', 'bodyweight', ['front_delts', 'side_delts'], ['rear_delts', 'traps'], [], 1, '30s', 0,
    ['Stand tall with your arms out to the sides at shoulder height', 'Draw small circles forward, gradually making them bigger', 'Halfway through, reverse the direction'],
    'Warms the shoulder joint through its full range.',
    ['shoulder-rolls', 'band-pull-apart'],
    { ...warm, category: 'shoulders', cue: 'Start small, finish big.' }
  ),
  E('shoulder-rolls', 'Shoulder Rolls', 'bodyweight', ['traps'], ['upper_back'], [], 1, '30s', 0,
    ['Stand or sit tall with arms relaxed', 'Lift your shoulders up to your ears, roll them back and down', 'After 10 rolls back, do 10 rolls forward'],
    'Loosens the neck and upper back, especially after sitting.',
    ['arm-circles'],
    { ...warm, category: 'shoulders', cue: 'Slow and big circles.' }
  ),
  E('scapular-push-up', 'Scapular Push-Up', 'bodyweight', ['upper_back'], ['chest', 'front_delts'], ['wrist'], 1, '10', 0,
    ['Start in a high plank (or on your knees) with straight arms', 'Without bending your elbows, let your chest sink so your shoulder blades come together', 'Push the floor away so your upper back rounds slightly and your shoulder blades spread'],
    'Switches on the muscles that steady your shoulder blades before pushing.',
    ['arm-circles', 'band-pull-apart'],
    { ...warm, category: 'chest', cue: 'Arms stay straight. Only your shoulder blades move.' }
  ),
  E('leg-swings', 'Front-to-Back Leg Swings', 'bodyweight', ['hamstrings', 'quads'], ['glutes'], [], 1, '10', 0,
    ['Hold a wall or chair for balance and stand on one leg', 'Swing the other leg forward and back in a relaxed arc', 'Let the swing get gradually bigger, then switch legs'],
    'Opens up the hips and hamstrings before squats, lunges and running.',
    ['lateral-leg-swings', 'walking-knee-hug'],
    { ...warm, category: 'legs', perSide: true, cue: 'Keep your standing leg soft and your trunk tall.' }
  ),
  E('lateral-leg-swings', 'Side-to-Side Leg Swings', 'bodyweight', ['glutes'], ['quads'], [], 1, '10', 0,
    ['Face a wall or chair and hold it for balance', 'Swing one leg across your body and then out to the side', 'Build the range gradually, then switch legs'],
    'Loosens the inner and outer hips.',
    ['leg-swings', 'hip-circles'],
    { ...warm, category: 'legs', perSide: true, cue: 'Hips face forward the whole time.' }
  ),
  E('walking-knee-hug', 'Knee Hugs', 'bodyweight', ['glutes', 'hamstrings'], ['quads'], [], 1, '8', 0,
    ['Stand tall and lift one knee towards your chest', 'Hug it in with both hands and rise onto the toes of your standing foot', 'Lower and switch legs, walking forward if you have space'],
    'Stretches the glutes and works balance at the same time.',
    ['leg-swings', 'march-in-place'],
    { ...warm, category: 'legs', perSide: true, cue: 'Stand tall. Do not round to meet your knee.' }
  ),
  E('hip-circles', 'Hip Circles', 'bodyweight', ['glutes'], ['obliques', 'lower_back'], [], 1, '30s', 0,
    ['Stand with feet hip-width apart and hands on your hips', 'Draw big, slow circles with your hips', 'Halfway through, change direction'],
    'Mobilises the hips and lower back.',
    ['torso-twists', 'lateral-leg-swings'],
    { ...warm, category: 'legs', cue: 'Make the circle as big as feels comfortable.' }
  ),
  E('torso-twists', 'Standing Torso Twists', 'bodyweight', ['obliques'], ['lower_back', 'abs'], [], 1, '30s', 0,
    ['Stand with feet shoulder-width apart, arms bent in front of your chest', 'Turn your upper body side to side in a smooth rhythm', 'Let your back heel pivot as you turn'],
    'Loosens the spine and warms the core for twisting and bracing.',
    ['hip-circles', 'worlds-greatest-stretch'],
    { ...warm, category: 'core', cue: 'Turn from your ribs, keep your hips steady.' }
  ),
  E('inchworm', 'Inchworm', 'bodyweight', ['hamstrings', 'abs'], ['front_delts', 'chest'], ['wrist', 'lower_back'], 1, '5', 0,
    ['Stand tall, hinge forward and place your hands on the floor (bend your knees as needed)', 'Walk your hands out to a high plank', 'Walk your feet up towards your hands and stand up'],
    'Stretches the hamstrings and warms the shoulders and core in one move.',
    ['worlds-greatest-stretch', 'scapular-push-up'],
    { ...warm, category: 'core', cue: 'Small steps with your hands and feet.' }
  ),
  E('bodyweight-good-morning', 'Bodyweight Good Morning', 'bodyweight', ['hamstrings', 'glutes'], ['lower_back'], [], 1, '10', 0,
    ['Stand with feet hip-width apart and hands crossed on your chest', 'Soften your knees and push your hips back, lowering your chest with a flat back', 'Stand up by driving your hips forward'],
    'Grooves the hip hinge before deadlifts, swings and bridges.',
    ['inchworm', 'leg-swings'],
    { ...warm, category: 'legs', movementPattern: 'hip_hinge', cue: 'Hips back, not chest down.' }
  ),

  // ═════════════════════════════════════════════════════════════════════
  // COOL-DOWN: static stretches and breathing
  // ═════════════════════════════════════════════════════════════════════
  E('standing-hamstring-stretch', 'Standing Forward Fold', 'bodyweight', ['hamstrings'], ['lower_back', 'calves'], [], 1, '30s', 0,
    ['Stand with feet hip-width apart and knees soft', 'Fold forward from your hips and let your arms and head hang', 'Breathe slowly and let your body relax a little lower each breath out'],
    'Releases the hamstrings and lower back.',
    ['figure-four-stretch', 'childs-pose'],
    { ...cool, category: 'legs', cue: 'Bend your knees as much as you need.' }
  ),
  E('standing-quad-stretch', 'Standing Quad Stretch', 'bodyweight', ['quads'], ['abs'], ['knee'], 1, '30s', 0,
    ['Stand tall, holding a wall for balance', 'Bend one knee and hold the foot behind you', 'Keep knees together and gently push your hips forward until you feel the front of the thigh'],
    'Stretches the front of the thigh after squats, lunges and running.',
    ['kneeling-hip-flexor-stretch'],
    { ...cool, category: 'legs', perSide: true, cue: 'Tuck your tail under to feel it more.' }
  ),
  E('kneeling-hip-flexor-stretch', 'Kneeling Hip Flexor Stretch', 'bodyweight', ['quads'], ['abs', 'glutes'], ['knee'], 1, '30s', 0,
    ['Kneel on one knee with the other foot flat in front, both knees at 90 degrees', 'Squeeze the glute of the back leg and shift your hips forward slightly', 'Reach the arm on the kneeling side overhead to deepen the stretch'],
    'Opens the front of the hip, tight from sitting and from hard leg work.',
    ['standing-quad-stretch', 'cobra-stretch'],
    { ...cool, category: 'legs', perSide: true, cue: 'Small shift forward, big squeeze of the back glute.' }
  ),
  E('figure-four-stretch', 'Lying Figure-Four Glute Stretch', 'bodyweight', ['glutes'], ['hamstrings', 'lower_back'], [], 1, '30s', 0,
    ['Lie on your back with knees bent and feet on the floor', 'Cross one ankle over the opposite knee', 'Lift the bottom foot and pull that thigh towards you until you feel the outer hip stretch'],
    'Releases the glutes and outer hips.',
    ['supine-spinal-twist', 'childs-pose'],
    { ...cool, category: 'glutes', perSide: true, cue: 'Head and shoulders stay relaxed on the floor.' }
  ),
  E('calf-stretch', 'Wall Calf Stretch', 'bodyweight', ['calves'], [], [], 1, '30s', 0,
    ['Stand facing a wall with your hands on it', 'Step one foot back, keeping the heel down and the leg straight', 'Lean towards the wall until you feel the stretch in the back calf'],
    'Loosens calves after running, jumping and walking.',
    ['standing-hamstring-stretch'],
    { ...cool, category: 'legs', perSide: true, cue: 'Back heel stays on the floor, toes point forward.' }
  ),
  E('butterfly-stretch', 'Seated Butterfly Stretch', 'bodyweight', ['glutes'], ['quads'], ['hip'], 1, '45s', 0,
    ['Sit tall with the soles of your feet together and knees falling out', 'Hold your ankles and let your knees relax towards the floor', 'Lean forward slightly from your hips for more stretch'],
    'Opens the inner thighs and hips.',
    ['figure-four-stretch', 'childs-pose'],
    { ...cool, category: 'legs', cue: 'Sit tall rather than rounding over.' }
  ),
  E('childs-pose', "Child's Pose", 'bodyweight', ['lats', 'lower_back'], ['glutes', 'front_delts'], ['knee'], 1, '45s', 0,
    ['Kneel with big toes touching and knees apart', 'Sit back towards your heels and walk your hands forward', 'Rest your forehead on the floor and breathe slowly into your back'],
    'A calming stretch for the back, lats and hips.',
    ['cobra-stretch', 'supine-spinal-twist'],
    { ...cool, category: 'back', cue: 'Let each breath out sink you lower.' }
  ),
  E('cobra-stretch', 'Cobra Stretch', 'bodyweight', ['abs'], ['lower_back', 'chest'], ['lower_back', 'wrist'], 1, '30s', 0,
    ['Lie face down with your hands under your shoulders', 'Gently press up, lifting your chest while your hips stay on the floor', 'Keep your shoulders away from your ears and only go as high as is comfortable'],
    'Stretches the abs and front of the body after core work.',
    ['childs-pose', 'standing-side-stretch'],
    { ...cool, category: 'core', cue: 'Elbows can stay bent. No pinching in the lower back.' }
  ),
  E('supine-spinal-twist', 'Lying Spinal Twist', 'bodyweight', ['lower_back', 'obliques'], ['glutes', 'chest'], [], 1, '30s', 0,
    ['Lie on your back with arms out in a T', 'Bring both knees up and let them fall to one side', 'Turn your head the other way and breathe, then switch sides'],
    'Releases the lower back and sides of the trunk.',
    ['figure-four-stretch', 'childs-pose'],
    { ...cool, category: 'back', perSide: true, cue: 'Keep both shoulders on the floor.' }
  ),
  E('cross-body-shoulder-stretch', 'Cross-Body Shoulder Stretch', 'bodyweight', ['rear_delts'], ['upper_back', 'side_delts'], [], 1, '30s', 0,
    ['Bring one arm straight across your chest', 'Use the other hand to hug it in just above the elbow', 'Keep your shoulder down, away from your ear'],
    'Releases the back of the shoulder after pulling and pressing.',
    ['overhead-triceps-stretch', 'chest-stretch'],
    { ...cool, category: 'shoulders', perSide: true, cue: 'Shoulder down, gentle pull.' }
  ),
  E('chest-stretch', 'Standing Chest Opener', 'bodyweight', ['chest'], ['front_delts', 'biceps'], ['shoulder'], 1, '30s', 0,
    ['Stand tall and place your hands on your lower back, or clasp them behind you', 'Gently draw your elbows and shoulder blades back and together', 'Lift your chest and breathe deeply into it'],
    'Opens the chest and front shoulders after pushing work.',
    ['cross-body-shoulder-stretch', 'cobra-stretch'],
    { ...cool, category: 'chest', cue: 'Lift your chest, do not arch your lower back.' }
  ),
  E('overhead-triceps-stretch', 'Overhead Triceps Stretch', 'bodyweight', ['triceps'], ['lats'], ['shoulder'], 1, '30s', 0,
    ['Raise one arm and bend the elbow so your hand drops behind your head', 'Use the other hand to gently push the elbow back and down', 'Keep your head up and ribs down'],
    'Stretches the triceps and the side of the back.',
    ['cross-body-shoulder-stretch', 'standing-side-stretch'],
    { ...cool, category: 'triceps', perSide: true, cue: 'Gentle pressure only.' }
  ),
  E('standing-side-stretch', 'Standing Side Stretch', 'bodyweight', ['obliques', 'lats'], [], [], 1, '30s', 0,
    ['Stand tall and reach one arm overhead', 'Lean gently to the opposite side, reaching up and over', 'Breathe into the stretched side, then switch'],
    'Lengthens the sides of the trunk and the lats.',
    ['childs-pose', 'overhead-triceps-stretch'],
    { ...cool, category: 'core', perSide: true, cue: 'Reach up first, then over.' }
  ),
  E('box-breathing', 'Box Breathing', 'bodyweight', ['abs'], [], [], 1, '60s', 0,
    ['Sit or lie down comfortably and close your eyes if you like', 'Breathe in for 4, hold for 4, breathe out for 4, hold for 4', 'Repeat, letting your shoulders and jaw relax'],
    'Brings your heart rate and breathing back down so you recover faster.',
    ['childs-pose'],
    { ...cool, category: 'core', cue: 'Slow breaths in through the nose.' }
  ),
];
