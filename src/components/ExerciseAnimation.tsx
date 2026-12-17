/**
 * A moving demo figure for any exercise, drawn in code (no internet needed).
 * The exercise is sorted into a movement pattern (squat, row, press…), and the
 * figure moves between that pattern's key poses, holding the right equipment.
 */
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';

import { ANIMATIONS, type Pose, type Pt } from '@/game/movementPoses';
import { movementOf } from '@/game/movements';
import type { ExerciseInfo } from '@/game/types';

import { colors, LINE } from './theme';
import { Label } from './ui';

type Gear = 'barbell' | 'ezbar' | 'dumbbell' | 'kettlebell' | 'cable' | 'machine' | 'band' | 'ball' | 'none';

function gearOf(equipment: string | null): Gear {
  switch (equipment) {
    case 'barbell':
      return 'barbell';
    case 'e-z curl bar':
      return 'ezbar';
    case 'dumbbell':
      return 'dumbbell';
    case 'kettlebells':
      return 'kettlebell';
    case 'cable':
      return 'cable';
    case 'machine':
      return 'machine';
    case 'bands':
      return 'band';
    case 'medicine ball':
      return 'ball';
    default:
      return 'none';
  }
}

const KEYS: (keyof Pose)[] = ['head', 'sh', 'hip', 'elb', 'wri', 'knee', 'ank', 'sh2', 'hip2', 'elb2', 'wri2', 'knee2', 'ank2'];
const FAR_OFFSET: Pt = [3, -1.5];

/** Fills in the far-side limbs so every frame has the same points. */
function normalize(p: Pose): Required<Pose> {
  const off = (q: Pt): Pt => [q[0] + FAR_OFFSET[0], q[1] + FAR_OFFSET[1]];
  return {
    ...p,
    sh2: p.sh2 ?? off(p.sh),
    hip2: p.hip2 ?? off(p.hip),
    elb2: p.elb2 ?? off(p.elb),
    wri2: p.wri2 ?? off(p.wri),
    knee2: p.knee2 ?? off(p.knee),
    ank2: p.ank2 ?? off(p.ank),
  };
}

const ease = (x: number) => 0.5 - Math.cos(Math.PI * x) / 2;

function mix(a: Required<Pose>, b: Required<Pose>, t: number): Required<Pose> {
  const out = {} as Required<Pose>;
  for (const k of KEYS) out[k] = [a[k][0] + (b[k][0] - a[k][0]) * t, a[k][1] + (b[k][1] - a[k][1]) * t];
  return out;
}

/** The pose at a point in the cycle (0–1). */
function poseAt(frames: Required<Pose>[], mode: 'pingpong' | 'loop', phase: number): Required<Pose> {
  if (frames.length === 1) return frames[0];
  if (mode === 'pingpong') {
    const [a, b] = frames;
    if (phase < 0.12) return a;
    if (phase < 0.5) return mix(a, b, ease((phase - 0.12) / 0.38));
    if (phase < 0.62) return b;
    return mix(b, a, ease((phase - 0.62) / 0.38));
  }
  const n = frames.length;
  const pos = phase * n;
  const i = Math.floor(pos) % n;
  const local = pos - Math.floor(pos);
  const t = local < 0.15 ? 0 : ease((local - 0.15) / 0.85);
  return mix(frames[i], frames[(i + 1) % n], t);
}

const seg = (a: Pt, b: Pt) => `M${a[0].toFixed(1)} ${a[1].toFixed(1)} L${b[0].toFixed(1)} ${b[1].toFixed(1)}`;
const limb = (a: Pt, b: Pt, c: Pt) => `${seg(a, b)} L${c[0].toFixed(1)} ${c[1].toFixed(1)}`;

function Weight({ gear, at, anchor, foot }: { gear: Gear; at: Pt; anchor: Pt; foot: Pt }) {
  const [x, y] = at;
  switch (gear) {
    case 'barbell':
    case 'ezbar': {
      const r = gear === 'barbell' ? 8.5 : 6;
      return (
        <>
          <Circle cx={x} cy={y} r={r} fill={colors.steel} stroke={colors.ink} strokeWidth={1.2} />
          <Circle cx={x} cy={y} r={2} fill={colors.ink} />
        </>
      );
    }
    case 'dumbbell':
      return <Circle cx={x} cy={y} r={4.5} fill={colors.steel} stroke={colors.ink} strokeWidth={1.2} />;
    case 'kettlebell':
      return (
        <>
          <Path d={`M${x - 3} ${y + 1} Q${x} ${y - 4} ${x + 3} ${y + 1}`} fill="none" stroke={colors.ink} strokeWidth={1.6} />
          <Circle cx={x} cy={y + 6} r={5} fill={colors.steel} stroke={colors.ink} strokeWidth={1.2} />
        </>
      );
    case 'ball':
      return <Circle cx={x} cy={y} r={6.5} fill={colors.steel} stroke={colors.ink} strokeWidth={1.2} />;
    case 'cable':
      return (
        <>
          <Line x1={x} y1={y} x2={anchor[0]} y2={anchor[1]} stroke={colors.faint} strokeWidth={1} />
          <Circle cx={anchor[0]} cy={anchor[1]} r={2.5} fill={colors.ink} />
          <Rect x={x - 3} y={y - 1.5} width={6} height={3} fill={colors.ink} />
        </>
      );
    case 'machine':
      return <Rect x={x - 3.5} y={y - 2} width={7} height={4} fill={colors.ink} />;
    case 'band':
      return <Line x1={x} y1={y} x2={foot[0]} y2={foot[1]} stroke={colors.red} strokeWidth={1.4} />;
    default:
      return null;
  }
}

function Props({ props, first }: { props: string[]; first: Required<Pose> }) {
  return (
    <>
      {props.includes('bench') ? (
        <>
          <Rect x={16} y={69} width={66} height={4} fill={colors.track} stroke={colors.ink} strokeWidth={1} />
          <Line x1={24} y1={73} x2={24} y2={94} stroke={colors.ink} strokeWidth={1.5} />
          <Line x1={74} y1={73} x2={74} y2={94} stroke={colors.ink} strokeWidth={1.5} />
        </>
      ) : null}
      {props.includes('seat') ? (
        <>
          <Rect x={first.hip[0] - 12} y={first.hip[1] + 3} width={26} height={4} fill={colors.track} stroke={colors.ink} strokeWidth={1} />
          <Line x1={first.hip[0]} y1={first.hip[1] + 7} x2={first.hip[0]} y2={94} stroke={colors.ink} strokeWidth={1.5} />
        </>
      ) : null}
      {props.includes('bar') ? <Line x1={34} y1={-6} x2={86} y2={-6} stroke={colors.ink} strokeWidth={2.5} strokeLinecap="round" /> : null}
      {props.includes('dipbars') ? (
        <>
          <Line x1={50} y1={59} x2={80} y2={59} stroke={colors.ink} strokeWidth={2.5} />
          <Line x1={78} y1={59} x2={78} y2={94} stroke={colors.ink} strokeWidth={1.5} />
        </>
      ) : null}
      {props.includes('bike') ? (
        <>
          <Line x1={44} y1={55} x2={56} y2={55} stroke={colors.ink} strokeWidth={3} strokeLinecap="round" />
          <Line x1={50} y1={55} x2={64} y2={80} stroke={colors.ink} strokeWidth={1.5} />
          <Line x1={82} y1={46} x2={74} y2={86} stroke={colors.ink} strokeWidth={1.5} />
          <Circle cx={64} cy={80} r={9} fill="none" stroke={colors.hairline} strokeWidth={1.2} />
          <Line x1={40} y1={92} x2={88} y2={92} stroke={colors.ink} strokeWidth={2} />
        </>
      ) : null}
      {props.includes('rail') ? (
        <>
          <Line x1={16} y1={89} x2={96} y2={89} stroke={colors.ink} strokeWidth={2} />
          <Rect x={70} y={80} width={4} height={9} fill={colors.ink} />
        </>
      ) : null}
    </>
  );
}

export function ExerciseAnimation({
  exercise,
  height = 220,
}: {
  exercise: Pick<ExerciseInfo, 'name' | 'category' | 'primary' | 'equipment'> & { force?: string | null };
  height?: number;
}) {
  const movement = movementOf(exercise);
  const anim = ANIMATIONS[movement];
  const frames = anim.frames.map(normalize);
  const [time, setTime] = useState(0);

  useEffect(() => {
    const start = Date.now();
    const timer = setInterval(() => setTime(Date.now() - start), 40);
    return () => clearInterval(timer);
  }, []);

  const p = poseAt(frames, anim.mode, (time % anim.duration) / anim.duration);
  const gear = gearOf(exercise.equipment);
  const front = anim.view === 'front';
  const far = front ? colors.ink : colors.faint;
  const anchor: Pt = anim.anchor ?? [p.wri[0], -12];
  const foot = (a: Pt): Pt => [a[0] + 6, Math.min(94, a[1] + 4)];
  const neckTop: Pt = [p.head[0], p.head[1] + 5];
  const midSh: Pt = front ? [(p.sh[0] + p.sh2[0]) / 2, (p.sh[1] + p.sh2[1]) / 2] : p.sh;
  const midHip: Pt = front ? [(p.hip[0] + p.hip2[0]) / 2, (p.hip[1] + p.hip2[1]) / 2] : p.hip;

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={`Moving figure showing how to do ${exercise.name}`}
      style={{ height, borderWidth: LINE, borderColor: colors.ink, backgroundColor: colors.white }}
    >
      <Svg width="100%" height="100%" viewBox="0 -14 120 112">
        <Line x1={0} y1={94} x2={120} y2={94} stroke={colors.hairline} strokeWidth={1} />
        <Props props={anim.props ?? []} first={frames[0]} />
        {/* far side (behind) */}
        <Path d={limb(p.hip2, p.knee2, p.ank2)} stroke={far} strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <Path d={seg(p.ank2, foot(p.ank2))} stroke={far} strokeWidth={3.5} strokeLinecap="round" />
        <Path d={limb(p.sh2, p.elb2, p.wri2)} stroke={far} strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        {front ? <Weight gear={gear} at={p.wri2} anchor={anchor} foot={p.ank2} /> : null}
        {/* body */}
        {front ? <Path d={seg(p.sh, p.sh2)} stroke={colors.ink} strokeWidth={5} strokeLinecap="round" /> : null}
        {front ? <Path d={seg(p.hip, p.hip2)} stroke={colors.ink} strokeWidth={5} strokeLinecap="round" /> : null}
        <Path d={seg(midSh, midHip)} stroke={colors.ink} strokeWidth={7.5} strokeLinecap="round" />
        <Path d={seg(neckTop, midSh)} stroke={colors.ink} strokeWidth={3.5} strokeLinecap="round" />
        <Circle cx={p.head[0]} cy={p.head[1]} r={5.5} fill={colors.ink} />
        {/* near side */}
        <Path d={limb(p.hip, p.knee, p.ank)} stroke={colors.ink} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <Path d={seg(p.ank, foot(p.ank))} stroke={colors.ink} strokeWidth={4} strokeLinecap="round" />
        <Path d={limb(p.sh, p.elb, p.wri)} stroke={colors.ink} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <Weight gear={gear} at={p.wri} anchor={anchor} foot={p.ank} />
        {gear === 'machine' && (movement === 'legcurl' || movement === 'legext') ? (
          <Circle cx={p.ank[0]} cy={p.ank[1]} r={3.5} fill={colors.red} />
        ) : null}
      </Svg>
      <View style={{ position: 'absolute', left: 8, top: 6 }}>
        <Label size={10} color={colors.muted}>
          How to move
        </Label>
      </View>
    </View>
  );
}
