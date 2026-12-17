/**
 * The coach: short lines for moments in a workout, in five personalities.
 * Works offline and costs nothing (lines are written here, the phone's own
 * text-to-speech reads them). A chatting AI coach with the same personalities
 * can be added later as a Pro feature.
 *
 * "Savage" swears. It is off unless the player says they are 18+.
 */
import type { CoachStyle } from './types';

export type CoachEvent = 'welcome' | 'comeback' | 'start' | 'set' | 'target' | 'last' | 'rest' | 'record' | 'finish';

export const COACH_STYLES: { value: CoachStyle; label: string; detail: string; adult?: boolean }[] = [
  { value: 'calm', label: 'Calm', detail: 'Quiet, steady, no pressure' },
  { value: 'friend', label: 'Friend', detail: 'Casual and supportive, like a gym buddy' },
  { value: 'hype', label: 'Hype', detail: 'Loud, happy, full of energy' },
  { value: 'sergeant', label: 'Drill sergeant', detail: 'Shouts orders. No excuses.' },
  { value: 'savage', label: 'Savage (18+)', detail: 'Angry motivation with swearing', adult: true },
];

/** How the phone voice reads each style. */
export const COACH_VOICE: Record<CoachStyle, { rate: number; pitch: number }> = {
  calm: { rate: 0.9, pitch: 1.0 },
  friend: { rate: 1.0, pitch: 1.05 },
  hype: { rate: 1.1, pitch: 1.2 },
  sergeant: { rate: 1.05, pitch: 0.8 },
  savage: { rate: 1.08, pitch: 0.9 },
};

type Lines = Record<CoachEvent, string[]>;

const LINES: Record<CoachStyle, Lines> = {
  calm: {
    welcome: ['Good to see you, {name}. One workout at a time.', 'Steady wins, {name}. Today is just one more step.', 'Breathe. Show up. That is the whole plan.'],
    comeback: ['Welcome back, {name}. No guilt. We start again today.', 'A break is not a failure. Let us pick it up gently.'],
    start: ['Let us begin. Warm up first, then find your rhythm.', 'Start easy. The first set is a warm handshake.', 'Settle in. Good form before heavy weight.'],
    set: ['Nice set. Breathe and recover.', 'Good. Shake it out and rest.', 'That is one more done. Calm breath in, slow breath out.', 'Smooth work.'],
    target: ['Right on target. Well done.', 'Exactly what we planned. Good.', 'Target reached. That is progress.'],
    last: ['Last set. Make it a clean one.', 'Final set. Quality over everything.'],
    rest: ['Rest is over. When you are ready, next set.', 'Time. Take your position calmly.', 'Back to it, nice and steady.'],
    record: ['A new record. Take a moment to notice that.', 'You have never lifted that before. Well earned.'],
    finish: ['Workout done. Eat, sleep, recover.', 'That is the work for today. Be proud of it.', 'Finished. Rest well, {name}.'],
  },
  friend: {
    welcome: ['Hey {name}! Ready to get after it?', 'Yo {name}, gym time? Let us go.', 'Look who is here. Let us have a good one.'],
    comeback: ['Hey, you are back! Missed you. Easy start today.', 'Life happens. Glad you are here, {name}.'],
    start: ['Alright, let us do this together.', 'Warm up, get loose, then we get to work.', 'Okay buddy, first exercise. You got this.'],
    set: ['Nice one!', 'Solid set, man.', 'Looking strong today.', 'That was clean. Grab some water.'],
    target: ['Boom, hit the target!', 'Right where we wanted. Nice.', 'Target smashed. Look at you.'],
    last: ['Last set, give it everything!', 'Final one. Finish strong, buddy.'],
    rest: ['Break is over, back at it!', 'Okay, next set. You ready?', 'Let us go, round two.'],
    record: ['NEW RECORD! Dude!', 'That is a personal best. Proud of you!'],
    finish: ['Done! Great session, {name}.', 'Workout complete. High five!', 'That is a wrap. Go eat something good.'],
  },
  hype: {
    welcome: ['{name}! Let us GO! Today is a great day to get stronger!', 'The legend has arrived! Time to train!', 'Energy up, {name}! It is go time!'],
    comeback: ['THE RETURN! {name} is back in the building!', 'Comeback season starts NOW!'],
    start: ['Here we go! Let us make some noise!', 'Workout ON! Let us get it!', 'Lights on, music up, let us lift!'],
    set: ['YES! What a set!', 'Unstoppable!', 'Look at that power!', 'You are on fire!'],
    target: ['TARGET HIT! Amazing!', 'Bullseye! Exactly right!', 'Crushed it! That is the plan working!'],
    last: ['LAST SET! Empty the tank!', 'One more! Make it the best one yet!'],
    rest: ['Rest is done! Back to greatness!', 'Up, up, up! Next set!', 'Recharge complete! GO!'],
    record: ['NEW RECORD! HISTORY MADE!', 'PERSONAL BEST! The crowd goes wild!'],
    finish: ['WORKOUT COMPLETE! You are a machine!', 'Done and dusted! Incredible work, {name}!', 'Victory! See you next time, champion!'],
  },
  sergeant: {
    welcome: ['Attention, {name}! Training starts when I say it starts. I say NOW.', 'Fall in, recruit! Your mission is waiting!', 'On your feet, {name}! Discipline beats motivation!'],
    comeback: ['Recruit {name}, you went missing! Back in formation, double time!', 'Absent without leave! Report to the bar immediately!'],
    start: ['Move it, move it! First exercise!', 'Warm up, recruit! Then we work!', 'No talking. Lifting. GO!'],
    set: ['Acceptable! Next one better!', 'Set complete! Do not get comfortable!', 'Good. Now hydrate, that is an order!', 'Not bad, recruit!'],
    target: ['Target met! As expected!', 'Mission parameter achieved! Carry on!', 'On target! That is how it is done!'],
    last: ['Final set, recruit! Leave nothing behind!', 'Last one! Make your sergeant proud!'],
    rest: ['Break is OVER! Back on the bar!', 'Rest time ended! Move, move, move!', 'Up! Did I say you could sit?'],
    record: ['New record! I will allow one smile. ONE.', 'Personal record, recruit! Outstanding!'],
    finish: ['Mission complete! Dismissed!', 'Workout done! Eat, sleep, report back!', 'Good work, {name}. Do not let it go to your head.'],
  },
  savage: {
    welcome: ['Get your ass off the couch, {name}. The weights will not lift themselves.', 'No bullshit today, {name}. Just work.', 'Damn right you are training today.'],
    comeback: ['Where the hell have you been, {name}? Doesn’t matter. Lift.', 'Week off? Cute. Now get back under the damn bar.'],
    start: ['Shut up and lift.', 'Excuses are bullshit. Start the set.', 'Let us go, no crying, no whining, just reps.'],
    set: ['Hell yes. Again.', 'That was badass. Do not stop now.', 'Damn, that moved. Next.', 'Good shit. Breathe and go again.'],
    target: ['Target hit. Hell yeah.', 'Right on the damn number.', 'That is how a beast does it.'],
    last: ['Last set. Give it every damn thing you have.', 'Final set. Make it hurt so good.'],
    rest: ['Rest is over, get your ass back up.', 'Break time is done. Move.', 'Quit scrolling. Next set.'],
    record: ['NEW RECORD! Holy shit!', 'You just lifted more than ever. Absolute savage.'],
    finish: ['Done. You earned that damn meal.', 'Workout over. Hell of a job, {name}.', 'That is how you train. Now go recover like a pro.'],
  },
};

export function coachLine(style: CoachStyle, event: CoachEvent, name: string, pick = Math.random()): string {
  const options = LINES[style][event];
  const line = options[Math.min(options.length - 1, Math.floor(pick * options.length))];
  const text = line.replace(/\{name\}/g, name);
  return style === 'sergeant' ? text.toUpperCase() : text;
}

/** Savage needs a yes to "I am 18 or older"; otherwise the coach falls back to Hype. */
export function effectiveStyle(style: CoachStyle | undefined, adult: boolean | undefined): CoachStyle {
  if (!style) return 'friend';
  if (style === 'savage' && !adult) return 'hype';
  return style;
}
