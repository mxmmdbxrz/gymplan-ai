/**
 * Key poses for the animated demo figure, one set per movement pattern.
 * A pose is a few joint points in a 120 × 112 box (y down, floor at y = 94,
 * figure faces right). The figure moves smoothly from pose to pose.
 *
 * Side view: one arm and one leg are given; the far limbs copy them unless a
 * pose gives `*2` points (lunges, running). Front view gives both sides.
 */
import type { Movement } from './movements';

export type Pt = [number, number];

export interface Pose {
  head: Pt;
  sh: Pt;
  hip: Pt;
  elb: Pt;
  wri: Pt;
  knee: Pt;
  ank: Pt;
  sh2?: Pt;
  hip2?: Pt;
  elb2?: Pt;
  wri2?: Pt;
  knee2?: Pt;
  ank2?: Pt;
}

export type Prop = 'bench' | 'lowbench' | 'seat' | 'bar' | 'dipbars' | 'bike' | 'rail';

export interface MovementAnimation {
  view: 'side' | 'front';
  frames: Pose[];
  /** 'pingpong' goes A→B→A with short holds; 'loop' cycles through all frames */
  mode: 'pingpong' | 'loop';
  /** ms for one full cycle */
  duration: number;
  props?: Prop[];
  /** where a cable or machine handle is pulled from */
  anchor?: Pt;
}

const STAND: Pose = {
  head: [60, 12],
  sh: [60, 24],
  hip: [60, 50],
  elb: [60, 38],
  wri: [61, 51],
  knee: [60, 70],
  ank: [60, 90],
};

const pose = (over: Partial<Pose>, base: Pose = STAND): Pose => ({ ...base, ...over });
const shift = (p: Pose, dx: number, dy: number): Pose => {
  const out = {} as Pose;
  for (const [k, v] of Object.entries(p) as [keyof Pose, Pt][]) out[k] = [v[0] + dx, v[1] + dy];
  return out;
};

// Front view: both sides given.
const FRONT: Pose = {
  head: [60, 12],
  sh: [52, 24],
  sh2: [68, 24],
  hip: [55, 50],
  hip2: [65, 50],
  elb: [50, 38],
  elb2: [70, 38],
  wri: [49, 51],
  wri2: [71, 51],
  knee: [55, 70],
  knee2: [65, 70],
  ank: [55, 90],
  ank2: [65, 90],
};

const DEADLIFT_BOTTOM = pose({ head: [78, 46], sh: [71, 51], hip: [49, 64], knee: [67, 72], elb: [70, 66], wri: [67, 81] });
const HINGE_BOTTOM = pose({ head: [82, 42], sh: [75, 46], hip: [50, 54], knee: [63, 71], elb: [75, 60], wri: [74, 73] });
const PUSHUP_UP: Pose = { head: [80, 62], sh: [72, 67], hip: [47, 78], knee: [28, 85], ank: [10, 92], elb: [72, 80], wri: [72, 92] };
const SQUAT_HANDS_DOWN = pose({ head: [76, 52], sh: [70, 58], hip: [54, 74], knee: [70, 72], elb: [72, 72], wri: [73, 88] });
const JUMP_UP = pose({ head: [60, 4], sh: [60, 16], hip: [60, 42], knee: [60, 62], ank: [60, 82], elb: [58, 4], wri: [57, -8] });
const LYING = { head: [22, 64] as Pt, sh: [30, 66] as Pt, hip: [56, 66] as Pt, knee: [70, 70] as Pt, ank: [72, 90] as Pt };
const ROW_BODY = { head: [81, 40] as Pt, sh: [74, 44] as Pt, hip: [51, 54] as Pt, knee: [64, 71] as Pt, ank: [60, 90] as Pt };
const HANG: Pose = { head: [61, 12], sh: [60, 22], hip: [60, 48], knee: [62, 68], ank: [58, 86], elb: [60, 9], wri: [60, -4] };

/** Bike pedalling: ankle goes round the crank, knee found with two-bone IK. */
function bikeFrames(): Pose[] {
  const hip: Pt = [50, 52];
  const crank: Pt = [64, 80];
  const frames: Pose[] = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const ank: Pt = [crank[0] + 9 * Math.cos(a), crank[1] + 9 * Math.sin(a)];
    const ank2: Pt = [crank[0] - 9 * Math.cos(a), crank[1] - 9 * Math.sin(a)];
    frames.push({
      head: [72, 22],
      sh: [66, 32],
      hip,
      elb: [73, 42],
      wri: [81, 46],
      knee: kneeFor(hip, ank),
      ank,
      knee2: kneeFor(hip, ank2),
      ank2,
    });
  }
  return frames;
}

/** Knee position for a hip and ankle (thigh 20, shin 20), bending forward. */
export function kneeFor(hip: Pt, ank: Pt, thigh = 20, shin = 20): Pt {
  const dx = ank[0] - hip[0];
  const dy = ank[1] - hip[1];
  const d = Math.min(thigh + shin - 0.01, Math.hypot(dx, dy));
  const a = (thigh * thigh - shin * shin + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, thigh * thigh - a * a));
  const ux = dx / d;
  const uy = dy / d;
  const mx = hip[0] + a * ux;
  const my = hip[1] + a * uy;
  return forwardKnee(mx, my, ux, uy, h);
}

function forwardKnee(mx: number, my: number, ux: number, uy: number, h: number): Pt {
  // Two candidates on either side of the line; pick the one further right (knee in front).
  const k1: Pt = [mx - uy * h, my + ux * h];
  const k2: Pt = [mx + uy * h, my - ux * h];
  return k1[0] >= k2[0] ? k1 : k2;
}

const RUN_A: Pose = {
  head: [63, 10],
  sh: [61, 22],
  hip: [60, 48],
  knee: [72, 58],
  ank: [70, 76],
  knee2: [54, 66],
  ank2: [44, 78],
  elb: [53, 34],
  wri: [57, 45],
  elb2: [68, 33],
  wri2: [74, 26],
};
const RUN_MID: Pose = {
  head: [63, 12],
  sh: [61, 24],
  hip: [60, 50],
  knee: [62, 70],
  ank: [60, 90],
  knee2: [60, 68],
  ank2: [54, 84],
  elb: [59, 37],
  wri: [64, 46],
  elb2: [61, 37],
  wri2: [66, 46],
};
const swapSides = (p: Pose): Pose => ({
  ...p,
  knee: p.knee2 ?? p.knee,
  ank: p.ank2 ?? p.ank,
  knee2: p.knee,
  ank2: p.ank,
  elb: p.elb2 ?? p.elb,
  wri: p.wri2 ?? p.wri,
  elb2: p.elb,
  wri2: p.wri,
});

export const ANIMATIONS: Record<Movement, MovementAnimation> = {
  squat: {
    view: 'side',
    mode: 'pingpong',
    duration: 3200,
    frames: [
      pose({ head: [61, 12], elb: [52, 32], wri: [57, 22] }),
      pose({ head: [67, 37], sh: [64, 48], hip: [53, 72], knee: [72, 74], elb: [56, 54], wri: [61, 46] }),
    ],
  },
  lunge: {
    view: 'side',
    mode: 'pingpong',
    duration: 3200,
    frames: [
      pose({ knee: [62, 70], ank: [64, 90], knee2: [57, 70], ank2: [54, 90] }),
      pose({ head: [58, 26], sh: [57, 38], hip: [56, 64], elb: [57, 52], wri: [58, 65], knee: [72, 70], ank: [72, 90], knee2: [48, 84], ank2: [33, 88] }),
    ],
  },
  deadlift: { view: 'side', mode: 'pingpong', duration: 3400, frames: [DEADLIFT_BOTTOM, pose({ elb: [61, 38], wri: [62, 51] })] },
  hinge: { view: 'side', mode: 'pingpong', duration: 3600, frames: [pose({ elb: [61, 38], wri: [62, 51] }), HINGE_BOTTOM] },
  bridge: {
    view: 'side',
    mode: 'pingpong',
    duration: 2800,
    frames: [
      { head: [20, 85], sh: [30, 86], hip: [52, 90], knee: [66, 76], ank: [72, 90], elb: [40, 90], wri: [50, 87] },
      { head: [20, 85], sh: [30, 86], hip: [50, 74], knee: [68, 72], ank: [72, 90], elb: [40, 80], wri: [50, 71] },
    ],
  },
  legcurl: {
    view: 'side',
    mode: 'pingpong',
    duration: 2600,
    props: ['bench'],
    frames: [
      { head: [24, 62], sh: [32, 64], hip: [58, 66], knee: [78, 66], ank: [98, 66], elb: [30, 72], wri: [26, 78] },
      { head: [24, 62], sh: [32, 64], hip: [58, 66], knee: [78, 66], ank: [84, 47], elb: [30, 72], wri: [26, 78] },
    ],
  },
  legext: {
    view: 'side',
    mode: 'pingpong',
    duration: 2600,
    props: ['seat'],
    frames: [
      { head: [50, 18], sh: [50, 30], hip: [52, 56], knee: [72, 58], ank: [74, 78], elb: [52, 44], wri: [60, 54] },
      { head: [50, 18], sh: [50, 30], hip: [52, 56], knee: [72, 58], ank: [91, 54], elb: [52, 44], wri: [60, 54] },
    ],
  },
  calf: { view: 'side', mode: 'pingpong', duration: 2000, frames: [STAND, shift(STAND, 0, -5)] },
  bench: {
    view: 'side',
    mode: 'pingpong',
    duration: 2800,
    props: ['bench'],
    frames: [
      { ...LYING, elb: [27, 75], wri: [32, 61] },
      { ...LYING, elb: [31, 53], wri: [32, 40] },
    ],
  },
  fly: {
    view: 'side',
    mode: 'pingpong',
    duration: 3000,
    props: ['bench'],
    frames: [
      { ...LYING, elb: [24, 74], wri: [14, 76] },
      { ...LYING, elb: [31, 53], wri: [32, 40] },
    ],
  },
  pushup: {
    view: 'side',
    mode: 'pingpong',
    duration: 2400,
    frames: [PUSHUP_UP, { head: [75, 79], sh: [67, 84], hip: [42, 88], knee: [26, 90], ank: [10, 92], elb: [58, 82], wri: [72, 92] }],
  },
  dip: {
    view: 'side',
    mode: 'pingpong',
    duration: 2600,
    props: ['dipbars'],
    frames: [
      { head: [61, 18], sh: [60, 30], hip: [58, 56], knee: [55, 74], ank: [45, 80], elb: [60, 44], wri: [60, 57] },
      { head: [61, 32], sh: [60, 44], hip: [58, 70], knee: [55, 86], ank: [45, 90], elb: [48, 52], wri: [60, 57] },
    ],
  },
  ohp: {
    view: 'side',
    mode: 'pingpong',
    duration: 2600,
    frames: [pose({ elb: [66, 32], wri: [64, 22] }), pose({ elb: [62, 11], wri: [61, -2] })],
  },
  lateral: {
    view: 'front',
    mode: 'pingpong',
    duration: 2600,
    frames: [FRONT, pose({ elb: [39, 25], wri: [27, 26], elb2: [81, 25], wri2: [93, 26] }, FRONT)],
  },
  row: {
    view: 'side',
    mode: 'pingpong',
    duration: 2400,
    anchor: [110, 60],
    frames: [
      { ...ROW_BODY, elb: [74, 57], wri: [74, 70] },
      { ...ROW_BODY, elb: [63, 47], wri: [69, 56] },
    ],
  },
  pullup: {
    view: 'side',
    mode: 'pingpong',
    duration: 3000,
    props: ['bar'],
    frames: [HANG, { head: [62, -7], sh: [60, 4], hip: [60, 30], knee: [62, 50], ank: [58, 68], elb: [50, 8], wri: [60, -4] }],
  },
  pulldown: {
    view: 'side',
    mode: 'pingpong',
    duration: 2800,
    props: ['seat'],
    anchor: [62, -12],
    frames: [
      { head: [61, 12], sh: [60, 22], hip: [60, 48], knee: [78, 50], ank: [78, 70], elb: [61, 10], wri: [62, -2] },
      { head: [61, 12], sh: [60, 22], hip: [60, 48], knee: [78, 50], ank: [78, 70], elb: [52, 32], wri: [63, 22] },
    ],
  },
  curl: { view: 'side', mode: 'pingpong', duration: 2400, frames: [pose({}), pose({ wri: [67, 28] })] },
  triceps: {
    view: 'side',
    mode: 'pingpong',
    duration: 2400,
    anchor: [70, -12],
    frames: [pose({ wri: [68, 29] }), pose({ wri: [62, 51] })],
  },
  shrug: { view: 'side', mode: 'pingpong', duration: 1800, frames: [pose({}), pose({ sh: [60, 20], elb: [60, 34], wri: [61, 47] })] },
  crunch: {
    view: 'side',
    mode: 'pingpong',
    duration: 2200,
    frames: [
      { head: [20, 84], sh: [30, 88], hip: [55, 90], knee: [66, 76], ank: [76, 90], elb: [28, 80], wri: [21, 81] },
      { head: [27, 70], sh: [33, 77], hip: [55, 90], knee: [66, 76], ank: [76, 90], elb: [36, 68], wri: [28, 70] },
    ],
  },
  legraise: {
    view: 'side',
    mode: 'pingpong',
    duration: 3000,
    props: ['bar'],
    frames: [HANG, { ...HANG, knee: [80, 48], ank: [100, 48] }],
  },
  plank: {
    view: 'side',
    mode: 'pingpong',
    duration: 3000,
    frames: [
      { head: [79, 76], sh: [72, 80], hip: [47, 84], knee: [28, 88], ank: [10, 92], elb: [72, 92], wri: [82, 92] },
      { head: [79, 75], sh: [72, 79], hip: [47, 82], knee: [28, 87], ank: [10, 92], elb: [72, 92], wri: [82, 92] },
    ],
  },
  burpee: { view: 'side', mode: 'loop', duration: 3600, frames: [STAND, SQUAT_HANDS_DOWN, PUSHUP_UP, SQUAT_HANDS_DOWN, JUMP_UP] },
  jack: {
    view: 'front',
    mode: 'pingpong',
    duration: 1000,
    frames: [
      pose({ knee: [57, 70], knee2: [63, 70], ank: [57, 90], ank2: [63, 90] }, FRONT),
      pose({ elb: [44, 12], wri: [42, 0], elb2: [76, 12], wri2: [78, 0], knee: [50, 70], ank: [43, 90], knee2: [70, 70], ank2: [77, 90] }, FRONT),
    ],
  },
  run: { view: 'side', mode: 'loop', duration: 900, frames: [RUN_A, RUN_MID, swapSides(RUN_A), swapSides(RUN_MID)] },
  bike: { view: 'side', mode: 'loop', duration: 1400, props: ['bike'], frames: bikeFrames() },
  rower: {
    view: 'side',
    mode: 'pingpong',
    duration: 2600,
    props: ['rail'],
    anchor: [96, 74],
    frames: [
      { head: [56, 52], sh: [52, 62], hip: [40, 84], knee: [58, 66], ank: [70, 86], elb: [62, 68], wri: [72, 70] },
      { head: [22, 48], sh: [24, 60], hip: [30, 84], knee: [50, 82], ank: [70, 86], elb: [24, 72], wri: [36, 68] },
    ],
  },
  swing: {
    view: 'side',
    mode: 'pingpong',
    duration: 1600,
    frames: [
      { head: [79, 40], sh: [72, 44], hip: [50, 56], knee: [63, 72], ank: [60, 90], elb: [66, 58], wri: [58, 68] },
      pose({ elb: [73, 26], wri: [86, 28] }),
    ],
  },
  jump: {
    view: 'side',
    mode: 'pingpong',
    duration: 1400,
    frames: [pose({ head: [67, 37], sh: [64, 48], hip: [53, 72], knee: [72, 74], elb: [58, 58], wri: [52, 66] }), JUMP_UP],
  },
  stretch: {
    view: 'side',
    mode: 'pingpong',
    duration: 6000,
    frames: [
      pose({ elb: [60, 10], wri: [60, -2] }),
      pose({ head: [78, 80], sh: [72, 72], hip: [56, 52], knee: [60, 71], elb: [74, 84], wri: [75, 92] }),
    ],
  },
};
