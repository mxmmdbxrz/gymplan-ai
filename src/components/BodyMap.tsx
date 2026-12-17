/**
 * Front/back body map in the v3 style. Each muscle group is shaded by its
 * level on a neutral scale (light = LV 1, dark = LV 9+). Gold stays for
 * rewards, and nothing ever "fades": rest is never punished.
 * Tap a muscle to select it.
 */
import { Platform } from 'react-native';
import Svg, { Ellipse, G, Path } from 'react-native-svg';

import { muscleShade } from '@/game/muscleLevels';
import type { MuscleGroup } from '@/library/muscles';

import { colors, muscleScale } from './theme';

const BASE = colors.card;
const SKIN = muscleScale[0];

/** Outline pieces that are not muscles (head, neck, hands, knees, feet). */
const OUTLINE = (
  <>
    <Ellipse cx={75} cy={24} rx={13} ry={16} fill={BASE} />
    <Path d="M68 39 L82 39 L84 50 L66 50 Z" fill={BASE} />
    <Path d="M50 52 Q75 46 100 52 L104 70 Q102 100 96 126 L95 150 Q75 158 55 150 L54 126 Q48 100 46 70 Z" fill={SKIN} />
    <Ellipse cx={31} cy={166} rx={6} ry={9} fill={BASE} />
    <Ellipse cx={119} cy={166} rx={6} ry={9} fill={BASE} />
    <Ellipse cx={62} cy={238} rx={7} ry={6} fill={BASE} />
    <Ellipse cx={88} cy={238} rx={7} ry={6} fill={BASE} />
    <Ellipse cx={61} cy={292} rx={9} ry={5} fill={BASE} />
    <Ellipse cx={89} cy={292} rx={9} ry={5} fill={BASE} />
  </>
);

const SHOULDERS = ['M50 52 Q36 54 34 72 Q40 80 48 78 Q52 64 58 56 Z', 'M100 52 Q114 54 116 72 Q110 80 102 78 Q98 64 92 56 Z'];
const UPPER_ARMS = ['M36 78 Q30 96 34 112 Q42 114 46 108 Q48 92 46 80 Z', 'M114 78 Q120 96 116 112 Q108 114 104 108 Q102 92 104 80 Z'];
const FOREARMS = ['M33 114 Q26 134 28 156 Q34 160 38 156 Q44 136 45 112 Z', 'M117 114 Q124 134 122 156 Q116 160 112 156 Q106 136 105 112 Z'];

const FRONT: { group: MuscleGroup; paths: string[] }[] = [
  { group: 'shoulders', paths: SHOULDERS },
  { group: 'chest', paths: ['M58 56 Q74 54 74 58 L74 82 Q62 88 52 80 Q50 66 58 56 Z', 'M92 56 Q76 54 76 58 L76 82 Q88 88 98 80 Q100 66 92 56 Z'] },
  {
    group: 'core',
    paths: [
      'M62 88 Q75 84 88 88 L86 140 Q75 146 64 140 Z',
      'M52 86 Q60 90 62 92 L63 138 Q56 132 54 124 Z',
      'M98 86 Q90 90 88 92 L87 138 Q94 132 96 124 Z',
    ],
  },
  { group: 'biceps', paths: UPPER_ARMS },
  { group: 'forearms', paths: FOREARMS },
  { group: 'quads', paths: ['M54 162 Q66 168 74 166 L72 212 Q66 230 60 232 Q52 214 52 190 Z', 'M96 162 Q84 168 76 166 L78 212 Q84 230 90 232 Q98 214 98 190 Z'] },
  { group: 'calves', paths: ['M55 244 Q60 240 68 244 L66 284 Q60 288 56 284 Q52 262 55 244 Z', 'M95 244 Q90 240 82 244 L84 284 Q90 288 94 284 Q98 262 95 244 Z'] },
];

const BACK: { group: MuscleGroup; paths: string[] }[] = [
  {
    group: 'back',
    paths: [
      'M60 50 Q75 44 90 50 L84 68 Q75 74 66 68 Z',
      'M52 58 Q60 56 66 70 L74 76 L72 118 Q60 112 54 100 Q48 80 52 58 Z',
      'M98 58 Q90 56 84 70 L76 76 L78 118 Q90 112 96 100 Q102 80 98 58 Z',
      'M64 118 Q75 122 86 118 L88 146 Q75 152 62 146 Z',
    ],
  },
  { group: 'shoulders', paths: SHOULDERS },
  { group: 'triceps', paths: UPPER_ARMS },
  { group: 'forearms', paths: FOREARMS },
  { group: 'glutes', paths: ['M54 150 Q64 146 75 152 L74 176 Q62 182 54 172 Z', 'M96 150 Q86 146 75 152 L76 176 Q88 182 96 172 Z'] },
  { group: 'hamstrings', paths: ['M54 178 Q64 184 73 180 L71 222 Q65 232 60 232 Q52 212 54 178 Z', 'M96 178 Q86 184 77 180 L79 222 Q85 232 90 232 Q98 212 96 178 Z'] },
  {
    group: 'calves',
    paths: ['M54 244 Q62 236 70 244 Q70 266 64 282 Q58 284 56 280 Q50 260 54 244 Z', 'M96 244 Q88 236 80 244 Q80 266 86 282 Q92 284 94 280 Q100 260 96 244 Z'],
  },
];

export function BodyMap({
  side,
  levels,
  width = 134,
  selected,
  onSelect,
}: {
  side: 'front' | 'back';
  /** muscle level per group */
  levels: Record<MuscleGroup, number>;
  width?: number;
  selected?: MuscleGroup | null;
  onSelect?: (group: MuscleGroup) => void;
}) {
  const parts = side === 'front' ? FRONT : BACK;
  const height = (width * 300) / 150;
  return (
    <Svg width={width} height={height} viewBox="0 0 150 300">
      <G stroke={colors.ink} strokeWidth={1.5} strokeLinejoin="round">
        {OUTLINE}
        {side === 'front' ? <Path d="M55 150 Q75 158 95 150 L96 162 Q75 172 54 162 Z" fill={BASE} /> : null}
        {parts.map(({ group, paths }) =>
          paths.map((d, i) => (
            <Path
              key={`${group}${i}`}
              d={d}
              fill={muscleScale[muscleShade(levels[group])]}
              strokeWidth={selected === group ? 3 : 1.5}
              // react-native-svg's press handlers warn on web; there the muscle chips under the map select.
              onPress={onSelect && Platform.OS !== 'web' ? () => onSelect(group) : undefined}
            />
          )),
        )}
      </G>
      {side === 'front' ? (
        <>
          <Path d="M75 90 V140 M64 102 H86 M64 116 H86 M65 128 H85" stroke={colors.ink} strokeWidth={1.1} fill="none" />
          <Path d="M58 180 Q62 200 60 220 M92 180 Q88 200 90 220" stroke={colors.ink} strokeWidth={1} fill="none" />
        </>
      ) : (
        <>
          <Path d="M75 70 V146" stroke={colors.ink} strokeWidth={1.1} fill="none" />
          <Path d="M60 80 Q64 96 62 108 M90 80 Q86 96 88 108" stroke={colors.ink} strokeWidth={1} fill="none" />
        </>
      )}
    </Svg>
  );
}
