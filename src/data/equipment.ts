import { EquipmentItem, SyndiqEquipmentId, EquipmentCategory } from '@/types/equipment';

export const EQUIPMENT_CATEGORIES: Array<{
  id: EquipmentCategory;
  label: string;
  description: string;
  iconName: string;
}> = [
  {
    id: 'free_weights',
    label: 'Free Weights',
    description: 'Barbells, dumbbells, plates, and kettlebells for free-motion strength training.',
    iconName: 'Dumbbell',
  },
  {
    id: 'benches_racks',
    label: 'Benches & Racks',
    description: 'Benches and rack stations that support heavy pressing and squatting.',
    iconName: 'Layers',
  },
  {
    id: 'machines',
    label: 'Resistance Machines',
    description: 'Guided selectorized pin and plate-loaded machines with fixed movement paths.',
    iconName: 'Cpu',
  },
  {
    id: 'cables',
    label: 'Cable Equipment',
    description: 'Adjustable pulleys providing smooth, continuous resistance across all angles.',
    iconName: 'Activity',
  },
  {
    id: 'bodyweight_functional',
    label: 'Bodyweight & Functional',
    description: 'Bars, mats, bands, and bodyweight stations for calisthenics and core stability.',
    iconName: 'Shield',
  },
  {
    id: 'cardio',
    label: 'Cardio Equipment',
    description: 'Treadmills, bikes, rowers, and ropes for aerobic stamina and conditioning.',
    iconName: 'Flame',
  },
];

export const EQUIPMENT_LIBRARY: EquipmentItem[] = [
  // ───────── FREE WEIGHTS ─────────
  {
    id: 'barbell',
    name: 'Olympic Barbell & Plates',
    category: 'free_weights',
    description: 'A standard 20kg (45lb) steel bar with rotating sleeves for loaded compound lifts.',
    aliases: ['olympic bar', 'barbell', 'weight bar', 'straight bar', 'plates'],
    iconType: 'barbell',
    isStandardGym: true,
  },
  {
    id: 'dumbbells',
    name: 'Dumbbells (Pairs / Rack)',
    category: 'free_weights',
    description: 'Pairs of hand-held weights ranging from light to heavy for unilateral and free-motion exercises.',
    aliases: ['dumbbell rack', 'free weights', 'hand weights', 'hex dumbbells'],
    iconType: 'dumbbell',
    isStandardGym: true,
  },
  {
    id: 'kettlebells',
    name: 'Kettlebells',
    category: 'free_weights',
    description: 'Cast-iron weighted balls with handles on top, ideal for swings, cleans, and dynamic core work.',
    aliases: ['kettlebell', 'kb', 'kbs', 'iron bell'],
    iconType: 'kettlebell',
    isStandardGym: true,
  },
  {
    id: 'weight_plates',
    name: 'Weight Plates / Bumper Plates',
    category: 'free_weights',
    description: 'Circular cast-iron or rubber-coated plates loaded onto barbells and plate-loaded equipment.',
    aliases: ['plates', 'bumpers', 'iron plates', '45s', 'discs'],
    iconType: 'disc',
    isStandardGym: true,
  },
  {
    id: 'ez_bar',
    name: 'EZ Curl Bar',
    category: 'free_weights',
    description: 'A zig-zag shaped barbell designed to relieve wrist strain during curls and skull crushers.',
    aliases: ['curl bar', 'cambered bar', 'ez bar'],
    iconType: 'barbell',
    isStandardGym: true,
  },
  {
    id: 'medicine_ball',
    name: 'Medicine Ball / Slam Ball',
    category: 'free_weights',
    description: 'Weighted balls used for rotational throws, core slams, and explosive athletic conditioning.',
    aliases: ['med ball', 'slam ball', 'weighted ball'],
    iconType: 'circle',
    isStandardGym: false,
  },

  // ───────── BENCHES & RACKS ─────────
  {
    id: 'flat_bench',
    name: 'Flat Utility Bench',
    category: 'benches_racks',
    description: 'A horizontal padded bench providing stable torso support for flat pressing, rows, and step-ups.',
    aliases: ['flat bench', 'weight bench', 'horizontal bench', 'flat olympic bench press station'],
    iconType: 'bench',
    isStandardGym: true,
  },
  {
    id: 'adjustable_bench',
    name: 'Adjustable Incline/Flat Bench',
    category: 'benches_racks',
    description: 'A versatile utility bench whose backrest adjusts from flat to 30°, 45°, and upright positions.',
    aliases: ['incline bench', 'adjustable utility bench', 'multi-angle bench', 'utility bench'],
    iconType: 'bench',
    isStandardGym: true,
  },
  {
    id: 'decline_bench',
    name: 'Decline / Abdominal Bench',
    category: 'benches_racks',
    description: 'A bench angled downward with leg rollers to secure your feet for decline sit-ups and decline presses.',
    aliases: ['abdominal bench', 'ab bench', 'decline bench', 'sit up bench'],
    iconType: 'bench',
    isStandardGym: true,
  },
  {
    id: 'squat_rack',
    name: 'Squat Rack / Half Rack',
    category: 'benches_racks',
    description: 'A sturdy vertical frame with adjustable J-hooks and safety bars that allow safe squatting and pressing.',
    aliases: ['squat rack', 'half rack', 'squat stand', 'power rack'],
    iconType: 'rack',
    isStandardGym: true,
  },
  {
    id: 'power_rack',
    name: 'Power Cage / Full Rack',
    category: 'benches_racks',
    description: 'An enclosed 4-post steel cage with full-length safety pins for heavy solo lifting without a spotter.',
    aliases: ['power rack', 'power cage', 'full rack'],
    iconType: 'rack',
    isStandardGym: true,
  },
  {
    id: 'smith_machine',
    name: 'Smith Machine',
    category: 'benches_racks',
    description: 'A barbell fixed within vertical steel guide rails with safety lockouts built into the frame.',
    aliases: ['smith machine', 'guided bar', 'guided barbell machine'],
    iconType: 'rack',
    isStandardGym: true,
  },

  // ───────── RESISTANCE MACHINES ─────────
  {
    id: 'chest_press_machine',
    name: 'Chest Press Machine',
    category: 'machines',
    description: 'A seated machine where you push handles straight out in front of you against guided resistance.',
    aliases: ['machine chest press', 'seated chest press', 'chest machine'],
    iconType: 'machine',
    isStandardGym: true,
  },
  {
    id: 'incline_chest_press_machine',
    name: 'Incline Chest Press Machine',
    category: 'machines',
    description: 'A seated machine where you press handles upward at an angle to focus on upper pectoral fibers.',
    aliases: ['incline chest machine', 'incline press machine', 'upper chest machine'],
    iconType: 'machine',
    isStandardGym: true,
  },
  {
    id: 'shoulder_press_machine',
    name: 'Shoulder Press Machine',
    category: 'machines',
    description: 'A seated machine where you push handles vertically overhead with stable back support.',
    aliases: ['overhead press machine', 'shoulder machine', 'machine shoulder press'],
    iconType: 'machine',
    isStandardGym: true,
  },
  {
    id: 'lat_pulldown_machine',
    name: 'Lat Pulldown Machine',
    category: 'machines',
    description: 'A seated station with knee pads and a high overhead bar that you pull down towards your upper chest.',
    aliases: ['lat pulldown', 'pulldown machine', 'lat machine', 'back pulldown'],
    iconType: 'machine',
    isStandardGym: true,
  },
  {
    id: 'seated_row_machine',
    name: 'Seated Cable Row / Machine Row',
    category: 'machines',
    description: 'A horizontal pulling machine with a chest pad or foot plates where you pull handles back into your stomach.',
    aliases: ['seated row', 'cable row', 'low row machine', 'machine row', 'chest-supported row'],
    iconType: 'machine',
    isStandardGym: true,
  },
  {
    id: 'pec_deck_machine',
    name: 'Pec Deck & Rear Delt Machine',
    category: 'machines',
    description: 'A dual-function machine with revolving arms for chest flyes facing forward and rear delt flyes facing inward.',
    aliases: ['pec deck', 'pec fly', 'butterfly machine', 'rear delt machine', 'reverse pec deck'],
    iconType: 'machine',
    isStandardGym: true,
  },
  {
    id: 'leg_press_machine',
    name: 'Leg Press Machine',
    category: 'machines',
    description: 'A 45-degree seated machine where you place your feet on a heavy platform and push with your legs.',
    aliases: ['leg press', '45 leg press', 'incline leg press', 'combo leg press & hack squat machine'],
    iconType: 'machine',
    isStandardGym: true,
  },
  {
    id: 'hack_squat_machine',
    name: 'Hack Squat Machine',
    category: 'machines',
    description: 'An angled sled with shoulder pads that guides your torso while squatting down on an inclined track.',
    aliases: ['hack squat', 'hack machine', 'sled squat'],
    iconType: 'machine',
    isStandardGym: true,
  },
  {
    id: 'leg_extension_machine',
    name: 'Leg Extension Machine',
    category: 'machines',
    description: 'A seated machine where your shins rest behind a padded roller and you straighten your knees to isolate the quads.',
    aliases: ['leg extension', 'quad extension', 'quad machine'],
    iconType: 'machine',
    isStandardGym: true,
  },
  {
    id: 'leg_curl_machine',
    name: 'Leg Curl Machine (Lying / Seated)',
    category: 'machines',
    description: 'A machine where you curl your heels toward your glutes against a padded lever to directly isolate the hamstrings.',
    aliases: ['leg curl', 'lying leg curl', 'seated leg curl', 'hamstring curl machine'],
    iconType: 'machine',
    isStandardGym: true,
  },
  {
    id: 'calf_raise_machine',
    name: 'Calf Raise Machine (Standing / Seated)',
    category: 'machines',
    description: 'A machine with shoulder or thigh pads that places resistance directly over your calves as you rise onto your toes.',
    aliases: ['calf raise', 'seated calf raise', 'standing calf machine', 'calf machine'],
    iconType: 'machine',
    isStandardGym: true,
  },
  {
    id: 'assisted_pullup_dip_machine',
    name: 'Assisted Pull-Up & Dip Machine',
    category: 'machines',
    description: 'A counterbalance machine with a kneeling platform that offsets body weight to help you perform pull-ups and dips.',
    aliases: ['gravitron', 'assisted pullup', 'assisted dip', 'weight-assisted chin up'],
    iconType: 'machine',
    isStandardGym: true,
  },
  {
    id: 'hip_abduction_machine',
    name: 'Hip Abduction / Adduction Machine',
    category: 'machines',
    description: 'A seated machine where you push your thighs apart or together against padded levers to target glutes or inner thighs.',
    aliases: ['hip abduction', 'hip adduction', 'inner outer thigh machine', 'abductor machine'],
    iconType: 'machine',
    isStandardGym: false,
  },

  // ───────── CABLE EQUIPMENT ─────────
  {
    id: 'cable_crossover_machine',
    name: 'Dual Cable Crossover Station',
    category: 'cables',
    description: 'Two tall opposing weight stacks with adjustable height pulleys and diverse grip attachments.',
    aliases: ['cable crossover', 'dual cable', 'cable machine', 'cable station', 'dual pulley'],
    iconType: 'cables',
    isStandardGym: true,
  },
  {
    id: 'adjustable_cable_column',
    name: 'Single Adjustable Cable Pulley Column',
    category: 'cables',
    description: 'A single vertical cable tower with a slider pulley from ankle to overhead height for versatile isolation work.',
    aliases: ['single cable', 'single cable crossover column', 'cable tower', 'functional trainer column'],
    iconType: 'cables',
    isStandardGym: true,
  },

  // ───────── BODYWEIGHT & FUNCTIONAL ─────────
  {
    id: 'pull_up_bar',
    name: 'Pull-Up Bar',
    category: 'bodyweight_functional',
    description: 'An elevated horizontal steel bar mounted to a wall, rack, or ceiling for upper body hanging and pulling.',
    aliases: ['pullup bar', 'chin up bar', 'hanging bar', 'pull-up bar station'],
    iconType: 'bar',
    isStandardGym: true,
  },
  {
    id: 'dip_station',
    name: 'Dip Station / Parallel Bars',
    category: 'bodyweight_functional',
    description: 'Waist-height parallel bars allowing you to lower and press your bodyweight to target chest and triceps.',
    aliases: ['dip bars', 'parallel bars', 'dip station', 'dipping station'],
    iconType: 'bar',
    isStandardGym: true,
  },
  {
    id: 'resistance_bands',
    name: 'Resistance Bands (Loop & Handles)',
    category: 'bodyweight_functional',
    description: 'Elastic rubber bands offering variable accommodating resistance for mobility, warm-ups, and home workouts.',
    aliases: ['bands', 'exercise bands', 'loop bands', 'therapy bands'],
    iconType: 'band',
    isStandardGym: true,
  },
  {
    id: 'suspension_trainer',
    name: 'Suspension Trainer (TRX)',
    category: 'bodyweight_functional',
    description: 'Adjustable webbing straps with handles suspended from an anchor point for bodyweight leverage exercises.',
    aliases: ['trx', 'suspension straps', 'bodyweight straps'],
    iconType: 'band',
    isStandardGym: false,
  },
  {
    id: 'yoga_mat',
    name: 'Exercise / Yoga Mat',
    category: 'bodyweight_functional',
    description: 'A cushioned non-slip floor mat for planks, abdominal crunches, push-ups, and floor stretches.',
    aliases: ['yoga mat', 'exercise mat', 'floor mat', 'gym mat', 'stretching mat'],
    iconType: 'mat',
    isStandardGym: true,
  },
  {
    id: 'plyo_box',
    name: 'Plyometric Jump Box',
    category: 'bodyweight_functional',
    description: 'A dense foam or wooden platform for box jumps, step-ups, and elevated foot Bulgarian split squats.',
    aliases: ['plyo box', 'jump box', 'step box', 'wooden box'],
    iconType: 'box',
    isStandardGym: false,
  },
  {
    id: 'ab_wheel',
    name: 'Ab Roller Wheel',
    category: 'bodyweight_functional',
    description: 'A small wheel with handles on either side for kneeling rollouts that challenge deep core anti-extension strength.',
    aliases: ['ab wheel', 'ab roller', 'core wheel'],
    iconType: 'wheel',
    isStandardGym: false,
  },

  // ───────── CARDIO EQUIPMENT ─────────
  {
    id: 'treadmill',
    name: 'Commercial Treadmill',
    category: 'cardio',
    description: 'A motorized walking and running belt with adjustable incline and speed for aerobic conditioning.',
    aliases: ['treadmill', 'running machine', 'jogging machine'],
    iconType: 'cardio',
    isStandardGym: true,
  },
  {
    id: 'stationary_bike',
    name: 'Stationary Exercise Bike',
    category: 'cardio',
    description: 'An upright or spin bicycle with adjustable magnetic resistance for low-impact cardiovascular training.',
    aliases: ['exercise bike', 'spin bike', 'upright bike', 'stationary upright bike', 'stationary bike'],
    iconType: 'cardio',
    isStandardGym: true,
  },
  {
    id: 'rowing_machine',
    name: 'Rowing Machine (Ergometer)',
    category: 'cardio',
    description: 'A sliding-seat indoor rower that targets both upper and lower body stamina against air or water resistance.',
    aliases: ['rower', 'concept 2', 'erg', 'rowing erg'],
    iconType: 'cardio',
    isStandardGym: true,
  },
  {
    id: 'elliptical',
    name: 'Elliptical Cross Trainer',
    category: 'cardio',
    description: 'A low-impact cross trainer that simulates stair climbing and walking without jarring foot strikes.',
    aliases: ['elliptical', 'cross trainer', 'elliptical machine'],
    iconType: 'cardio',
    isStandardGym: false,
  },
  {
    id: 'jump_rope',
    name: 'Speed Jump Rope',
    category: 'cardio',
    description: 'A lightweight cable or nylon skipping rope for footwork coordination and conditioning warm-ups.',
    aliases: ['jump rope', 'skipping rope', 'speed rope', 'skip rope'],
    iconType: 'cardio',
    isStandardGym: true,
  },
  {
    id: 'stair_climber',
    name: 'Stair Climber / StairMaster',
    category: 'cardio',
    description: 'A revolving flight of mini stairs for cardiovascular conditioning that heavily targets the glutes and calves.',
    aliases: ['stairmaster', 'stair climber', 'stepmill'],
    iconType: 'cardio',
    isStandardGym: false,
  },
];

// Presets for quick beginner onboarding
export const STANDARD_COMMERCIAL_GYM_IDS: SyndiqEquipmentId[] = EQUIPMENT_LIBRARY.filter(
  (e) => e.isStandardGym
).map((e) => e.id);

export const HOME_GYM_DUMBBELLS_IDS: SyndiqEquipmentId[] = [
  'dumbbells',
  'adjustable_bench',
  'pull_up_bar',
  'resistance_bands',
  'yoga_mat',
  'jump_rope',
];

export const BODYWEIGHT_ONLY_IDS: SyndiqEquipmentId[] = ['bodyweight_only'];

/** Bodyweight training with the usual park or doorway kit: a bar to pull on, bars to dip on, a mat */
export const CALISTHENICS_IDS: SyndiqEquipmentId[] = ['pull_up_bar', 'dip_station', 'yoga_mat'];

export const DUMBBELL_ONLY_IDS: SyndiqEquipmentId[] = ['dumbbells'];

export const RESISTANCE_BANDS_ONLY_IDS: SyndiqEquipmentId[] = ['resistance_bands'];

export const ALL_SYNDIQ_EQUIPMENT_IDS: SyndiqEquipmentId[] = EQUIPMENT_LIBRARY.map((e) => e.id);

// Default equipment exports
export const SYNDIQ_DEFAULT_EQUIPMENT = EQUIPMENT_LIBRARY;
