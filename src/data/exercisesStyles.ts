import type { Exercise } from '@/types/workout';
import { E } from './exerciseFactory';

/**
 * Moves for the non-weights styles and for kit the core library did not cover well:
 * HIIT and cardio, Pilates and low-impact work, functional moves, resistance bands and
 * dumbbell-only training. All are main work. Warm-up and cool-down drills are in routineMoves.ts.
 */
export const styleExercises: Exercise[] = [
  // ═════════════════════════════════════════════════════════════════════
  // HIIT & BODYWEIGHT CONDITIONING
  // ═════════════════════════════════════════════════════════════════════
  E('squat-thrust', 'Squat Thrust (No-Jump Burpee)', 'bodyweight', ['quads', 'abs'], ['chest', 'front_delts', 'glutes'], ['wrist', 'lower_back'], 3, '30s', 30,
    ['Stand tall, squat down and place your hands on the floor in front of your feet', 'Step or hop your feet back to a straight-arm plank, body in one line', 'Step or hop your feet back to your hands and stand up tall'],
    'A burpee without the jump or push-up: full-body work that keeps the heart rate up.',
    ['burpee', 'mountain-climber'],
    { tier: 3, movementPattern: 'conditioning', category: 'cardio', difficulty: 'beginner', exerciseType: 'cardio', isStrictBodyweight: true, styles: ['hiit', 'full_body', 'functional'],
      cue: 'Keep your hips level in the plank. Step instead of hopping to make it gentler.' }
  ),
  E('plank-jack', 'Plank Jacks', 'bodyweight', ['abs'], ['front_delts', 'glutes', 'calves'], ['wrist', 'shoulder', 'ankle'], 3, '30s', 30,
    ['Start in a straight-arm plank, hands under shoulders, feet together', 'Jump your feet wide, then back together, like a jumping jack lying down', 'Keep your hips level and your back flat the whole time'],
    'Core and cardio together: the plank holds you steady while the legs drive the pace.',
    ['mountain-climber', 'plank-shoulder-tap'],
    { tier: 3, movementPattern: 'conditioning', category: 'cardio', difficulty: 'intermediate', exerciseType: 'cardio', isStrictBodyweight: true, styles: ['hiit'], highImpact: true,
      cue: 'Squeeze your glutes so your hips do not bounce.' }
  ),
  E('tuck-jump', 'Tuck Jumps', 'bodyweight', ['quads', 'glutes'], ['calves', 'abs', 'hamstrings'], ['knee', 'ankle', 'lower_back'], 3, '20s', 40,
    ['Stand with feet hip-width apart, arms by your sides', 'Dip and jump straight up, pulling both knees towards your chest', 'Land softly on the balls of your feet with bent knees and go straight into the next jump'],
    'An explosive jump that builds leg power and drives the heart rate up fast.',
    ['jump-squat', 'high-knees'],
    { tier: 3, movementPattern: 'conditioning', category: 'cardio', difficulty: 'advanced', exerciseType: 'cardio', isStrictBodyweight: true, styles: ['hiit'], highImpact: true,
      cue: 'Land quietly. If the landings get loud, rest.' }
  ),
  E('jump-lunge', 'Alternating Jump Lunges', 'bodyweight', ['quads', 'glutes'], ['hamstrings', 'calves', 'abs'], ['knee', 'ankle', 'hip'], 3, '20s', 40,
    ['Start in a lunge with both knees bent to about 90 degrees', 'Jump up and switch legs in the air', 'Land softly in a lunge on the other side and repeat'],
    'Single-leg power and balance with a big cardio cost.',
    ['bodyweight-reverse-lunge', 'jump-squat'],
    { tier: 3, movementPattern: 'conditioning', category: 'cardio', difficulty: 'advanced', exerciseType: 'cardio', isStrictBodyweight: true, styles: ['hiit'], highImpact: true,
      cue: 'Keep your front knee over your foot as you land.' }
  ),
  E('lateral-shuffle', 'Lateral Shuffle', 'bodyweight', ['quads', 'glutes'], ['calves', 'hamstrings'], ['ankle'], 3, '30s', 30,
    ['Sink into a quarter squat with your chest up and weight on the balls of your feet', 'Shuffle quickly three or four steps to one side without crossing your feet', 'Touch the floor or stop, then shuffle back the other way'],
    'Quick side-to-side footwork that trains agility and the outer hips.',
    ['skater-hops', 'high-knees'],
    { tier: 3, movementPattern: 'conditioning', category: 'cardio', difficulty: 'beginner', exerciseType: 'cardio', isStrictBodyweight: true, styles: ['hiit', 'cardio'],
      cue: 'Stay low and keep your feet apart.' }
  ),
  E('shadow-boxing', 'Shadow Boxing', 'bodyweight', ['front_delts', 'obliques'], ['abs', 'triceps', 'calves'], [], 3, '45s', 15,
    ['Stand side-on in a fighting stance, hands up by your cheeks', 'Throw fast straight punches, hooks and uppercuts, turning your hips with each one', 'Stay light on your feet and bring each hand straight back to guard'],
    'Upper-body cardio with no impact on the joints. Easy to scale by punching faster.',
    ['high-knees', 'standing-cross-crawl'],
    { tier: 3, movementPattern: 'conditioning', category: 'cardio', difficulty: 'beginner', exerciseType: 'cardio', isStrictBodyweight: true, styles: ['hiit', 'cardio'],
      cue: 'Breathe out with every punch.' }
  ),
  E('bear-crawl', 'Bear Crawl', 'bodyweight', ['abs', 'quads'], ['front_delts', 'triceps', 'glutes'], ['wrist', 'shoulder'], 3, '30s', 30,
    ['Start on hands and knees, then lift your knees an inch off the floor', 'Crawl forward by moving the opposite hand and foot together', 'Keep your back flat and your knees low, then crawl backwards'],
    'Whole-body coordination with the core braced the entire time.',
    ['mountain-climber', 'plank'],
    { tier: 3, movementPattern: 'conditioning', category: 'cardio', difficulty: 'intermediate', exerciseType: 'bodyweight', isStrictBodyweight: true, styles: ['hiit', 'functional', 'full_body'],
      cue: 'Small steps. Your back should stay flat enough to balance a cup on it.' }
  ),
  E('plank-shoulder-tap', 'Plank Shoulder Taps', 'bodyweight', ['abs', 'obliques'], ['front_delts', 'triceps'], ['wrist', 'shoulder'], 3, '30s', 30,
    ['Start in a straight-arm plank with feet a little wider than hips', 'Lift one hand and tap the opposite shoulder', 'Place it back down and switch, keeping your hips still'],
    'Teaches the trunk to resist twisting, the core skill behind every lift.',
    ['plank', 'bird-dog'],
    { tier: 3, movementPattern: 'core', category: 'core', difficulty: 'beginner', exerciseType: 'bodyweight', isStrictBodyweight: true, styles: ['hiit', 'strength', 'full_body', 'low_impact'],
      cue: 'Go slow. Your hips should not rock side to side.' }
  ),
  E('standing-cross-crawl', 'Standing Cross-Body Knee Drive', 'bodyweight', ['abs', 'obliques'], ['quads', 'front_delts'], [], 3, '40s', 20,
    ['Stand tall with hands behind your head or arms raised', 'Lift one knee across your body and bring the opposite elbow down to meet it', 'Return to standing and repeat on the other side at a steady rhythm'],
    'Low-impact cardio that works the core with no jumping.',
    ['high-knees', 'march-in-place'],
    { tier: 3, movementPattern: 'conditioning', category: 'cardio', difficulty: 'beginner', exerciseType: 'cardio', isStrictBodyweight: true, styles: ['hiit', 'cardio', 'low_impact'],
      cue: 'Turn from your ribs, not just your arms.' }
  ),

  // ═════════════════════════════════════════════════════════════════════
  // FUNCTIONAL & LOADED CONDITIONING
  // ═════════════════════════════════════════════════════════════════════
  E('box-jump', 'Box Jump', 'bodyweight', ['quads', 'glutes'], ['calves', 'hamstrings'], ['knee', 'ankle'], 3, '6-8', 60,
    ['Stand about a foot from a sturdy box, feet hip-width apart', 'Swing your arms back, dip and jump onto the box, landing softly with bent knees', 'Stand up tall on the box, then step down one foot at a time'],
    'Trains explosive leg power with a soft landing every rep.',
    ['jump-squat', 'step-up'],
    { tier: 3, movementPattern: 'conditioning', category: 'cardio', difficulty: 'intermediate', exerciseType: 'bodyweight', isStrictBodyweight: false, styles: ['hiit', 'functional'], highImpact: true,
      needs: [['plyo_box']], cue: 'Step down, never jump down.' }
  ),
  E('medicine-ball-slam', 'Medicine Ball Slam', 'bodyweight', ['lats', 'abs'], ['front_delts', 'triceps', 'glutes'], ['lower_back', 'shoulder'], 3, '10-12', 45,
    ['Stand with feet shoulder-width apart, holding a medicine ball at your chest', 'Reach the ball overhead, rising onto your toes', 'Slam it into the floor in front of you as hard as you can, then squat to pick it up'],
    'Full-body power with a big release. Great for HIIT and functional circuits.',
    ['burpee', 'kettlebell-swing'],
    { tier: 3, movementPattern: 'conditioning', category: 'cardio', difficulty: 'beginner', exerciseType: 'compound', isStrictBodyweight: false, styles: ['functional', 'hiit'],
      needs: [['medicine_ball']], cue: 'Use a ball that does not bounce back at your face.' }
  ),
  E('kettlebell-deadlift', 'Kettlebell Deadlift', 'kettlebell', ['glutes', 'hamstrings'], ['lower_back', 'forearms', 'quads'], ['lower_back'], 3, '10-12', 75,
    ['Stand with the kettlebell between your feet, feet hip-width apart', 'Push your hips back, keep a flat back and grip the handle with both hands', 'Drive through your feet and stand up tall, squeezing your glutes, then lower it the same way'],
    'The safest way to learn the hip hinge, the base of every lift from the floor.',
    ['dumbbell-romanian-deadlift', 'glute-bridge'],
    { tier: 2, movementPattern: 'hip_hinge', category: 'legs', difficulty: 'beginner', exerciseType: 'compound', isStrictBodyweight: false, styles: ['functional', 'strength', 'full_body'],
      cue: 'Hips back first, as if closing a car door with your bum.' }
  ),
  E('renegade-row', 'Renegade Row', 'dumbbell', ['lats', 'upper_back', 'abs'], ['obliques', 'biceps', 'rear_delts'], ['wrist', 'shoulder', 'lower_back'], 3, '6-10', 75,
    ['Start in a straight-arm plank holding two dumbbells, feet wide for balance', 'Row one dumbbell to your ribs without letting your hips twist', 'Lower it under control and row with the other arm'],
    'A row and a plank in one: back strength plus anti-rotation core work.',
    ['dumbbell-row', 'plank-shoulder-tap'],
    { tier: 2, movementPattern: 'horizontal_pull', category: 'back', difficulty: 'advanced', exerciseType: 'compound', isStrictBodyweight: false, styles: ['functional', 'full_body', 'strength'],
      perSide: true, cue: 'Widen your feet if your hips rock.' }
  ),
  E('turkish-get-up', 'Kettlebell Turkish Get-Up', 'kettlebell', ['abs', 'front_delts', 'glutes'], ['obliques', 'triceps', 'quads'], ['shoulder', 'wrist'], 3, '2-3', 90,
    ['Lie on your back, holding a light kettlebell straight up over one shoulder, same-side knee bent', 'Roll to your elbow, then your hand, lift your hips and sweep the straight leg back to a kneel', 'Stand up with the bell locked overhead, then reverse every step back to the floor'],
    'Moves through every position from lying to standing with a load overhead. Builds shoulder stability and control.',
    ['side-plank', 'farmers-carry'],
    { tier: 3, movementPattern: 'core', category: 'core', difficulty: 'advanced', exerciseType: 'compound', isStrictBodyweight: false, styles: ['functional'],
      perSide: true, cue: 'Eyes on the bell, arm locked, every step slow.' }
  ),
  E('suitcase-carry', 'Suitcase Carry', 'dumbbell', ['obliques', 'forearms'], ['abs', 'traps', 'glutes'], ['lower_back'], 3, '30-40m', 60,
    ['Pick up one heavy dumbbell or kettlebell at your side like a suitcase', 'Walk tall with short steps, shoulders level, not leaning towards the weight', 'Switch hands and walk back'],
    'A loaded walk that trains the side of the trunk to keep you upright.',
    ['farmers-carry', 'side-plank'],
    { tier: 3, movementPattern: 'carry', category: 'core', difficulty: 'beginner', exerciseType: 'compound', isStrictBodyweight: false, styles: ['functional', 'strength'],
      perSide: true, cue: 'Stand as tall as you can. Do not lean.' }
  ),
  E('dumbbell-bent-over-row', 'Dumbbell Bent-Over Row (Two Arms)', 'dumbbell', ['lats', 'upper_back'], ['biceps', 'rear_delts', 'lower_back'], ['lower_back'], 3, '8-12', 75,
    ['Hold two dumbbells, soften your knees and hinge forward until your torso is about 45 degrees', 'Pull both dumbbells to your lower ribs, squeezing your shoulder blades together', 'Lower slowly until your arms are straight, keeping your back flat'],
    'A back builder that needs only dumbbells, no bench.',
    ['dumbbell-row', 'band-row'],
    { tier: 2, movementPattern: 'horizontal_pull', category: 'back', difficulty: 'beginner', exerciseType: 'compound', isStrictBodyweight: false, styles: ['strength', 'full_body', 'functional'],
      cue: 'Lead with your elbows, not your hands.' }
  ),
  E('dumbbell-glute-bridge', 'Dumbbell Glute Bridge', 'dumbbell', ['glutes'], ['hamstrings'], [], 3, '10-15', 60,
    ['Lie on your back, knees bent, feet flat, with a dumbbell resting across your hips', 'Hold the dumbbell in place and drive through your heels to lift your hips', 'Squeeze your glutes at the top for a second, then lower slowly'],
    'Loads the glutes directly with no bench or barbell needed.',
    ['glute-bridge', 'hip-thrust'],
    { tier: 2, movementPattern: 'hip_hinge', category: 'glutes', difficulty: 'beginner', exerciseType: 'compound', isStrictBodyweight: false, styles: ['strength', 'full_body'],
      cue: 'Ribs down at the top. Do not arch your lower back.' }
  ),
  E('knee-push-up', 'Knee Push-Up', 'bodyweight', ['chest', 'triceps'], ['front_delts', 'abs'], ['wrist'], 3, '8-15', 60,
    ['Kneel and place your hands slightly wider than your shoulders, body straight from knees to head', 'Lower your chest towards the floor with elbows at about 45 degrees', 'Push the floor away until your arms are straight'],
    'The first step to full push-ups: same movement, less of your weight.',
    ['incline-push-up', 'push-up'],
    { tier: 2, movementPattern: 'horizontal_push', category: 'chest', difficulty: 'beginner', exerciseType: 'bodyweight', isStrictBodyweight: true, styles: ['strength', 'full_body', 'low_impact'],
      cue: 'Keep your hips in line. Do not bend at the waist.' }
  ),
  E('chair-squat', 'Chair Squat (Sit to Stand)', 'bodyweight', ['quads', 'glutes'], ['hamstrings', 'abs'], [], 3, '10-15', 60,
    ['Stand in front of a sturdy chair, feet shoulder-width apart', 'Sit back and down until you lightly touch the seat, arms forward for balance', 'Stand up by driving through your whole foot, without rocking'],
    'Teaches a safe squat to a set depth. Ideal when starting out or when knees need care.',
    ['bodyweight-squat', 'goblet-squat'],
    { tier: 2, movementPattern: 'quad_dominant', category: 'legs', difficulty: 'beginner', exerciseType: 'bodyweight', isStrictBodyweight: true, styles: ['strength', 'full_body', 'low_impact'],
      cue: 'Touch the chair, do not flop onto it.' }
  ),

  // ═════════════════════════════════════════════════════════════════════
  // RESISTANCE BANDS (ids start with "band-": needs resistance bands)
  // ═════════════════════════════════════════════════════════════════════
  E('band-row', 'Seated Resistance Band Row', 'bodyweight', ['upper_back', 'lats'], ['biceps', 'rear_delts'], [], 3, '12-15', 60,
    ['Sit with legs straight and loop the band around your feet, holding one end in each hand', 'Sit tall and pull the handles to your lower ribs, squeezing your shoulder blades together', 'Return slowly until your arms are straight'],
    'A back exercise you can do anywhere the band can go.',
    ['dumbbell-bent-over-row', 'prone-cobra'],
    { tier: 2, movementPattern: 'horizontal_pull', category: 'back', difficulty: 'beginner', exerciseType: 'compound', isStrictBodyweight: false, styles: ['strength', 'full_body'],
      cue: 'Chest up. Do not lean back to finish the rep.' }
  ),
  E('band-lat-pulldown', 'Resistance Band Lat Pulldown', 'bodyweight', ['lats'], ['biceps', 'upper_back'], ['shoulder'], 3, '12-15', 60,
    ['Anchor the band high (top of a door or a bar) and kneel facing it, arms reaching up', 'Pull your elbows down to your sides, bringing your hands to shoulder height', 'Let your arms rise slowly back up to a full stretch'],
    'Trains the lats like a pulldown machine, at home.',
    ['floor-lat-pull', 'band-row'],
    { tier: 2, movementPattern: 'vertical_pull', category: 'back', difficulty: 'beginner', exerciseType: 'compound', isStrictBodyweight: false, styles: ['strength', 'full_body'],
      cue: 'Pull your elbows into your back pockets.' }
  ),
  E('band-squat', 'Resistance Band Squat', 'bodyweight', ['quads', 'glutes'], ['hamstrings', 'abs'], ['knee'], 3, '12-15', 60,
    ['Stand on the band with feet shoulder-width apart and hold the ends at your shoulders', 'Sit down into a squat, knees in line with your toes, chest up', 'Drive back up to standing against the band'],
    'Adds resistance at the top of the squat, where bodyweight squats get easy.',
    ['bodyweight-squat', 'goblet-squat'],
    { tier: 2, movementPattern: 'quad_dominant', category: 'legs', difficulty: 'beginner', exerciseType: 'compound', isStrictBodyweight: false, styles: ['strength', 'full_body'],
      cue: 'Push your knees out over your little toes.' }
  ),
  E('band-romanian-deadlift', 'Resistance Band Romanian Deadlift', 'bodyweight', ['hamstrings', 'glutes'], ['lower_back'], ['lower_back'], 3, '12-15', 60,
    ['Stand on the band with feet hip-width apart, holding an end in each hand', 'Push your hips back with soft knees and a flat back, sliding your hands down your legs', 'Squeeze your glutes to stand up tall against the band'],
    'Trains the hip hinge and the back of the legs without weights.',
    ['bodyweight-single-leg-rdl', 'glute-bridge'],
    { tier: 2, movementPattern: 'hip_hinge', category: 'legs', difficulty: 'beginner', exerciseType: 'compound', isStrictBodyweight: false, styles: ['strength', 'full_body'],
      cue: 'Feel the stretch in your hamstrings, not your lower back.' }
  ),
  E('band-overhead-press', 'Resistance Band Overhead Press', 'bodyweight', ['front_delts', 'triceps'], ['side_delts', 'abs'], ['shoulder'], 3, '10-15', 60,
    ['Stand on the band and hold the ends at shoulder height, palms forward', 'Press your hands straight overhead until your arms are straight', 'Lower slowly back to your shoulders'],
    'Shoulder pressing at home, with tension that builds as you press.',
    ['pike-push-up', 'band-lateral-raise'],
    { tier: 2, movementPattern: 'vertical_push', category: 'shoulders', difficulty: 'beginner', exerciseType: 'compound', isStrictBodyweight: false, styles: ['strength', 'full_body'],
      cue: 'Squeeze your glutes so your lower back does not arch.' }
  ),
  E('band-triceps-extension', 'Resistance Band Overhead Triceps Extension', 'bodyweight', ['triceps'], [], ['elbow', 'shoulder'], 3, '12-15', 45,
    ['Stand on one end of the band and hold the other end behind your head with both hands', 'Keep your elbows pointing up and straighten your arms overhead', 'Bend your elbows slowly to lower your hands back behind your head'],
    'Targets the long head of the triceps with a band.',
    ['diamond-push-up', 'bench-dip'],
    { tier: 3, movementPattern: 'isolation_triceps', category: 'triceps', difficulty: 'beginner', exerciseType: 'isolation', isStrictBodyweight: false, styles: ['strength'],
      cue: 'Only your forearms move.' }
  ),
  E('band-lateral-walk', 'Banded Lateral Walk', 'bodyweight', ['glutes'], ['quads'], [], 3, '10-15', 45,
    ['Place a mini band just above your knees or around your ankles', 'Sink into a quarter squat and step sideways, keeping tension on the band', 'Take all your steps one way, then come back the other way'],
    'Wakes up the side glutes that keep your knees and hips stable.',
    ['fire-hydrant', 'clamshell'],
    { tier: 3, movementPattern: 'isolation_legs', category: 'glutes', difficulty: 'beginner', exerciseType: 'isolation', isStrictBodyweight: false, styles: ['strength', 'low_impact'],
      perSide: true, cue: 'Toes forward. Do not let your feet come together.' }
  ),
  E('band-face-pull', 'Resistance Band Face Pull', 'bodyweight', ['rear_delts', 'upper_back'], ['traps'], [], 3, '15-20', 45,
    ['Anchor the band at face height and hold it with both hands, palms down', 'Pull towards your forehead, flaring your elbows high and wide', 'Squeeze your shoulder blades, then return slowly'],
    'Balances out pressing work and keeps the shoulders healthy.',
    ['band-pull-apart', 'prone-ytw-raise'],
    { tier: 3, movementPattern: 'horizontal_pull', category: 'shoulders', difficulty: 'beginner', exerciseType: 'isolation', isStrictBodyweight: false, styles: ['strength'],
      cue: 'Finish with your hands beside your ears.' }
  ),
  E('band-pallof-press', 'Resistance Band Pallof Press', 'bodyweight', ['obliques', 'abs'], [], [], 3, '10-12', 45,
    ['Anchor the band at chest height and stand side-on to it, holding the band at your chest', 'Brace and press your hands straight out in front, not letting the band pull you round', 'Hold for two seconds and bring your hands back to your chest'],
    'Core training that teaches you to resist twisting.',
    ['pallof-press', 'side-plank'],
    { tier: 3, movementPattern: 'core', category: 'core', difficulty: 'beginner', exerciseType: 'isolation', isStrictBodyweight: false, styles: ['strength', 'low_impact', 'functional'],
      perSide: true, cue: 'Stand far enough away that the band is tight when your arms are straight.' }
  ),

  // ═════════════════════════════════════════════════════════════════════
  // CARDIO (steady efforts and intervals)
  // ═════════════════════════════════════════════════════════════════════
  E('brisk-walk', 'Brisk Walk', 'bodyweight', ['quads', 'calves'], ['glutes', 'hamstrings'], [], 1, '20 min', 0,
    ['Walk at a pace where you can talk but not sing', 'Swing your arms and take quick, comfortable steps', 'Choose a route with a hill or two to raise the effort'],
    'The easiest cardio to keep up. Builds your base with no impact.',
    ['outdoor-run', 'march-in-place'],
    { tier: 3, movementPattern: 'conditioning', category: 'cardio', difficulty: 'beginner', exerciseType: 'cardio', isStrictBodyweight: true, styles: ['cardio', 'low_impact'],
      cue: 'Brisk means a little out of breath, still able to talk.' }
  ),
  E('outdoor-run', 'Outdoor Run or Jog', 'bodyweight', ['quads', 'calves'], ['glutes', 'hamstrings', 'abs'], ['knee', 'ankle'], 1, '20 min', 0,
    ['Start with two minutes of easy walking, then ease into a jog', 'Run tall with short, quick steps, landing under your hips', 'Keep the pace conversational unless the plan says faster'],
    'Running builds heart and lung fitness with nothing but shoes.',
    ['brisk-walk', 'jog-in-place'],
    { tier: 3, movementPattern: 'conditioning', category: 'cardio', difficulty: 'intermediate', exerciseType: 'cardio', isStrictBodyweight: true, styles: ['cardio'], highImpact: true,
      cue: 'If you cannot talk in short sentences, slow down.' }
  ),
  E('treadmill-run', 'Treadmill Run', 'machine', ['quads', 'calves'], ['glutes', 'hamstrings'], ['knee', 'ankle'], 1, '20 min', 0,
    ['Start the belt at a walking speed and step on, holding the rails', 'Increase the speed to a comfortable jog, then let go and run tall', 'Use the speed buttons for intervals; slow to a walk before stepping off'],
    'Controlled running with exact speeds, ideal for intervals.',
    ['treadmill-incline-walk', 'outdoor-run'],
    { tier: 3, movementPattern: 'conditioning', category: 'cardio', difficulty: 'intermediate', exerciseType: 'cardio', isStrictBodyweight: false, styles: ['cardio'], highImpact: true,
      needs: [['treadmill']], cue: 'Set a 1% incline to match running outdoors.' }
  ),
  E('treadmill-incline-walk', 'Treadmill Incline Walk', 'machine', ['glutes', 'calves'], ['quads', 'hamstrings'], [], 1, '20 min', 0,
    ['Set a walking speed you can hold, then raise the incline to 6 to 12%', 'Walk tall without holding the rails', 'Lower the incline for the last few minutes'],
    'Hard on the heart and lungs, easy on the joints.',
    ['brisk-walk', 'stair-climber'],
    { tier: 3, movementPattern: 'conditioning', category: 'cardio', difficulty: 'beginner', exerciseType: 'cardio', isStrictBodyweight: false, styles: ['cardio', 'low_impact'],
      needs: [['treadmill']], cue: 'Let go of the rails. Holding on takes away most of the work.' }
  ),
  E('stationary-bike', 'Stationary Bike', 'machine', ['quads', 'glutes'], ['hamstrings', 'calves'], [], 1, '20 min', 0,
    ['Set the seat so your knee is slightly bent at the bottom of the pedal stroke', 'Pedal at a steady cadence of 80 to 95 rpm', 'Add resistance rather than spinning faster when the plan says harder'],
    'Low-impact cardio that is easy to pace precisely.',
    ['elliptical', 'rowing-machine'],
    { tier: 3, movementPattern: 'conditioning', category: 'cardio', difficulty: 'beginner', exerciseType: 'cardio', isStrictBodyweight: false, styles: ['cardio', 'hiit', 'low_impact'],
      needs: [['stationary_bike']], cue: 'Push and pull through the whole circle.' }
  ),
  E('rowing-machine', 'Rowing Machine', 'machine', ['upper_back', 'quads'], ['lats', 'hamstrings', 'glutes', 'biceps'], ['lower_back'], 1, '15 min', 0,
    ['Strap in, grip the handle and sit tall with knees bent and arms straight', 'Drive with your legs first, then lean back slightly and pull the handle to your lower ribs', 'Return in reverse: arms out, lean forward, then bend your knees'],
    'Works legs, back and arms together with no impact.',
    ['stationary-bike', 'elliptical'],
    { tier: 3, movementPattern: 'conditioning', category: 'cardio', difficulty: 'intermediate', exerciseType: 'cardio', isStrictBodyweight: false, styles: ['cardio', 'hiit', 'functional'],
      needs: [['rowing_machine']], cue: 'Legs, body, arms. Then arms, body, legs.' }
  ),
  E('elliptical', 'Elliptical Trainer', 'machine', ['quads', 'glutes'], ['hamstrings', 'calves', 'front_delts'], [], 1, '20 min', 0,
    ['Step on and hold the moving handles', 'Stride smoothly, pushing and pulling the handles as you go', 'Raise the resistance or incline when the plan says harder'],
    'Running-like cardio with no impact on the knees.',
    ['stationary-bike', 'treadmill-incline-walk'],
    { tier: 3, movementPattern: 'conditioning', category: 'cardio', difficulty: 'beginner', exerciseType: 'cardio', isStrictBodyweight: false, styles: ['cardio', 'low_impact'],
      needs: [['elliptical']], cue: 'Keep your heels down and stand tall.' }
  ),
  E('stair-climber', 'Stair Climber', 'machine', ['glutes', 'quads'], ['calves', 'hamstrings'], ['knee'], 1, '15 min', 0,
    ['Step on and set a steady speed', 'Climb with your whole foot on each step, standing tall', 'Hold the rails only lightly for balance'],
    'Builds leg strength and stamina at the same time.',
    ['treadmill-incline-walk', 'step-up'],
    { tier: 3, movementPattern: 'conditioning', category: 'cardio', difficulty: 'intermediate', exerciseType: 'cardio', isStrictBodyweight: false, styles: ['cardio', 'low_impact'],
      needs: [['stair_climber']], cue: 'Do not lean on the rails.' }
  ),
  E('cardio-dance', 'Cardio Dance (Step Touch and Grapevine)', 'bodyweight', ['quads', 'calves'], ['glutes', 'abs', 'front_delts'], [], 1, '15 min', 0,
    ['Step touch: step to the side, bring the other foot in, and repeat side to side with your arms moving', 'Grapevine: step to the side, cross the back foot behind, step out again, then tap and reverse', 'Put on music and keep moving between the two steps, adding arm swings and knee lifts'],
    'Fun, low-impact cardio to music. Anyone can follow it.',
    ['march-in-place', 'brisk-walk'],
    { tier: 3, movementPattern: 'conditioning', category: 'cardio', difficulty: 'beginner', exerciseType: 'cardio', isStrictBodyweight: true, styles: ['cardio', 'low_impact'],
      cue: 'Bigger arm movements raise the effort without any jumping.' }
  ),

  // ═════════════════════════════════════════════════════════════════════
  // PILATES & LOW-IMPACT CONTROL
  // ═════════════════════════════════════════════════════════════════════
  E('pilates-hundred', 'Pilates Hundred', 'bodyweight', ['abs'], ['obliques', 'front_delts'], ['neck', 'lower_back'], 2, '100 pumps', 30,
    ['Lie on your back with legs in tabletop (knees over hips) and arms by your sides', 'Curl your head and shoulders up and pump your arms up and down in small, quick beats', 'Breathe in for five pumps and out for five, ten times through'],
    'The classic Pilates warm-up for the deep core and breathing.',
    ['dead-bug', 'hollow-body-hold'],
    { tier: 3, movementPattern: 'core', category: 'core', difficulty: 'beginner', exerciseType: 'bodyweight', isStrictBodyweight: true, styles: ['low_impact'],
      cue: 'Keep your lower back pressed down. Rest your head if your neck strains.' }
  ),
  E('pilates-roll-up', 'Pilates Roll-Up', 'bodyweight', ['abs'], ['hamstrings'], ['lower_back', 'neck'], 2, '6-8', 30,
    ['Lie flat with legs straight and arms reaching overhead', 'Breathe in to lift your arms, then breathe out and roll up one vertebra at a time, reaching for your toes', 'Roll back down slowly the same way'],
    'Strengthens the abs through the full curl of the spine.',
    ['crunch', 'reverse-crunch'],
    { tier: 3, movementPattern: 'core', category: 'core', difficulty: 'intermediate', exerciseType: 'bodyweight', isStrictBodyweight: true, styles: ['low_impact'],
      cue: 'Bend your knees to make it easier.' }
  ),
  E('pilates-single-leg-stretch', 'Pilates Single-Leg Stretch', 'bodyweight', ['abs'], ['obliques'], ['neck', 'lower_back'], 2, '8-10', 30,
    ['Lie on your back, curl your head and shoulders up and hug one knee to your chest', 'Stretch the other leg out long at a 45-degree angle', 'Switch legs with control, moving your hands to the bent knee each time'],
    'Coordination and core control while the legs move.',
    ['dead-bug', 'bicycle-crunch'],
    { tier: 3, movementPattern: 'core', category: 'core', difficulty: 'beginner', exerciseType: 'bodyweight', isStrictBodyweight: true, styles: ['low_impact'],
      perSide: true, cue: 'Your trunk stays still while your legs switch.' }
  ),
  E('pilates-leg-circles', 'Pilates Single-Leg Circles', 'bodyweight', ['abs', 'quads'], ['glutes'], ['hip'], 2, '5-8', 30,
    ['Lie on your back with one leg on the floor and the other raised towards the ceiling', 'Draw small circles with the raised leg, keeping your hips completely still', 'Do your circles one way, reverse, then switch legs'],
    'Hip mobility with a steady pelvis, a key Pilates skill.',
    ['dead-bug', 'side-lying-leg-lift'],
    { tier: 3, movementPattern: 'core', category: 'core', difficulty: 'beginner', exerciseType: 'bodyweight', isStrictBodyweight: true, styles: ['low_impact'],
      perSide: true, cue: 'Circles only as big as you can make them with still hips.' }
  ),
  E('pilates-swimming', 'Pilates Swimming', 'bodyweight', ['lower_back', 'glutes'], ['upper_back', 'rear_delts', 'hamstrings'], ['lower_back'], 2, '30s', 30,
    ['Lie face down with arms reaching forward and legs long', 'Lift your arms, chest and legs slightly off the floor', 'Flutter opposite arm and leg in small quick beats, breathing steadily'],
    'Strengthens the back of the body to balance all the forward-curling work.',
    ['superman', 'bird-dog'],
    { tier: 3, movementPattern: 'core', category: 'back', difficulty: 'beginner', exerciseType: 'bodyweight', isStrictBodyweight: true, styles: ['low_impact'],
      cue: 'Lengthen out, do not crank up. Keep your neck long.' }
  ),
  E('pilates-toe-taps', 'Pilates Toe Taps', 'bodyweight', ['abs'], [], [], 2, '8-10', 30,
    ['Lie on your back with legs in tabletop, knees over hips and shins level', 'Keeping your lower back still, slowly lower one foot to tap the floor', 'Bring it back to tabletop and switch legs'],
    'A gentle, safe way to train the deep lower abs.',
    ['dead-bug', 'reverse-crunch'],
    { tier: 3, movementPattern: 'core', category: 'core', difficulty: 'beginner', exerciseType: 'bodyweight', isStrictBodyweight: true, styles: ['low_impact'],
      perSide: true, cue: 'Breathe out as the foot lowers.' }
  ),
  E('pilates-teaser', 'Pilates Teaser', 'bodyweight', ['abs'], ['obliques', 'quads'], ['lower_back', 'neck'], 2, '4-6', 45,
    ['Lie on your back with legs raised to 45 degrees and arms overhead', 'Roll up into a V-sit, reaching your arms towards your toes', 'Hold for a breath, then roll back down slowly with control'],
    'An advanced test of core strength and balance.',
    ['pilates-roll-up', 'hollow-body-hold'],
    { tier: 3, movementPattern: 'core', category: 'core', difficulty: 'advanced', exerciseType: 'bodyweight', isStrictBodyweight: true, styles: ['low_impact'],
      cue: 'Keep your knees bent until the full version feels steady.' }
  ),
  E('clamshell', 'Side-Lying Clamshell', 'bodyweight', ['glutes'], [], [], 2, '12-15', 30,
    ['Lie on your side with knees bent, hips stacked and feet together', 'Keeping your feet touching, lift your top knee as high as you can without rolling back', 'Lower slowly. Add a mini band above the knees to make it harder'],
    'Strengthens the side glutes that steady your hips and knees.',
    ['fire-hydrant', 'side-lying-leg-lift'],
    { tier: 3, movementPattern: 'isolation_legs', category: 'glutes', difficulty: 'beginner', exerciseType: 'isolation', isStrictBodyweight: true, styles: ['strength', 'low_impact'],
      perSide: true, cue: 'Keep your top hip stacked over the bottom one.' }
  ),
  E('side-lying-leg-lift', 'Side-Lying Leg Lift', 'bodyweight', ['glutes'], ['obliques'], [], 2, '12-15', 30,
    ['Lie on your side with your bottom knee bent and top leg straight', 'Lift the top leg up to about hip height, toes pointing forward', 'Lower it slowly without letting it touch down'],
    'Targets the outer hip with no load on the spine.',
    ['clamshell', 'fire-hydrant'],
    { tier: 3, movementPattern: 'isolation_legs', category: 'glutes', difficulty: 'beginner', exerciseType: 'isolation', isStrictBodyweight: true, styles: ['strength', 'low_impact'],
      perSide: true, cue: 'Lead with your heel, not your toes.' }
  ),
];
