/**
 * Sorts every exercise into a movement pattern (squat, hinge, press, row…).
 * Used for the animated demo figure and for the first-time weight guess.
 * Rules go from most specific to least; the name decides most cases.
 */
import type { ExerciseInfo } from './types';

export type Movement =
  | 'squat'
  | 'lunge'
  | 'deadlift'
  | 'hinge'
  | 'bridge'
  | 'legcurl'
  | 'legext'
  | 'calf'
  | 'bench'
  | 'fly'
  | 'pushup'
  | 'dip'
  | 'ohp'
  | 'lateral'
  | 'row'
  | 'pullup'
  | 'pulldown'
  | 'curl'
  | 'triceps'
  | 'shrug'
  | 'crunch'
  | 'legraise'
  | 'plank'
  | 'burpee'
  | 'jack'
  | 'run'
  | 'bike'
  | 'rower'
  | 'swing'
  | 'jump'
  | 'stretch';

const RULES: [RegExp, Movement][] = [
  [/burpee/, 'burpee'],
  [/jumping jack|star jump/, 'jack'],
  [/swing/, 'swing'],
  [/rowing, stationary|\brower/, 'rower'],
  [/bicycl|\bbike|elliptical|stair|step mill|recumbent/, 'bike'],
  [/\brun|\bjog|sprint|\bwalk(?!ing lunge)|treadmill|skating|high knee|skipping|butt kick/, 'run'],
  [/leg curl|glute ham|hamstring curl/, 'legcurl'],
  [/leg extension/, 'legext'],
  [/calf|calves|heel raise/, 'calf'],
  [/plank|hollow|side bridge|isometric/, 'plank'],
  [/hip thrust|glute bridge|butt lift|\bbridge|hip lift|hip raise|hip extension|pelvic|glute kickback/, 'bridge'],
  [/romanian|stiff|good morning|single.leg deadlift|one-legged deadlift|hyperextension|back extension|superman/, 'hinge'],
  [/deadlift|rack pull|\bclean|snatch/, 'deadlift'],
  [/lunge|split squat|step.?up|split jump/, 'lunge'],
  [/leg raise|knee raise|leg lift|flutter|scissor|leg pull|knee tuck|tuck crunch/, 'legraise'],
  [/crunch|sit.?up|v.?up|jackknife|twist|heel touch|dead bug|ab roll|rollout|toes to bar/, 'crunch'],
  [/\bjump|\bbound|\bhop\b|box jump/, 'jump'],
  [/squat|leg press|hack|wall sit|thruster/, 'squat'],
  [/push.?up|pushup/, 'pushup'],
  [/\bdips?\b|dip machine/, 'dip'],
  [/\bfly|flye|crossover|cross over|butterfly|pec deck|pullover/, 'fly'],
  [/bench press|chest press|floor press|incline press|decline press|smith machine bench|dumbbell press(?! .*shoulder)/, 'bench'],
  [/shrug/, 'shrug'],
  [/military|shoulder press|overhead press|push press|arnold|jerk|see-saw|seesaw|bent press|seated press|pike/, 'ohp'],
  [/lateral raise|deltoid raise|front raise|side lateral|scaption|upright row|rear delt|reverse fly|\braise/, 'lateral'],
  [/pull.?up|chin.?up|muscle.up/, 'pullup'],
  [/pulldown|pull-down|pull down/, 'pulldown'],
  [/\brows?\b|face pull|pull apart/, 'row'],
  [/tricep|triceps|skull|kickback|pushdown|push-down|extension/, 'triceps'],
  [/curl/, 'curl'],
];

export function movementOf(exercise: Pick<ExerciseInfo, 'name' | 'category' | 'primary'> & { force?: string | null }): Movement {
  const name = exercise.name.toLowerCase();
  if (exercise.category === 'stretching') return 'stretch';
  for (const [re, movement] of RULES) if (re.test(name)) return movement;
  if (exercise.category === 'cardio') return 'run';
  // Fall back on the main muscle.
  const main = exercise.primary[0];
  switch (main) {
    case 'quads':
      return 'squat';
    case 'glutes':
      return 'bridge';
    case 'hamstrings':
      return 'hinge';
    case 'calves':
      return 'calf';
    case 'chest':
      return 'bench';
    case 'shoulders':
      return exercise.force === 'pull' ? 'lateral' : 'ohp';
    case 'back':
      return exercise.force === 'push' ? 'hinge' : 'row';
    case 'biceps':
      return 'curl';
    case 'triceps':
      return 'triceps';
    case 'forearms':
      return 'curl';
    case 'core':
      return 'crunch';
    default:
      return 'stretch';
  }
}
