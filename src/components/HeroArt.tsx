/**
 * The hero, drawn in code in the v3 graphic-novel style: a lit figure on a
 * dark `NightPanel`, one red headband.
 *
 * Hair has a thin light rim so it reads on the dark panel even when it is
 * black (before, black hair on a black panel was invisible). Ten styles, six
 * colours, five skin tones. Gear changes colours (headband, tank top, hand
 * wraps). The rank stage (0–5) widens the shoulders a little.
 */
import { View } from 'react-native';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

import { hairColorHex, skinHex } from '@/game/heroStyle';
import type { HairStyle } from '@/game/types';

import { colors } from './theme';

export interface HeroLook {
  head: string;
  body: string;
  /** null = bare fists */
  hands: string | null;
  feet: string;
  hair: HairStyle;
  /** hex colour of the hair */
  hairColor: string;
  /** hex colour of the skin */
  skin: string;
  /** 0 Rookie … 5 Legend */
  stage: number;
}

export const DEFAULT_LOOK: HeroLook = {
  head: colors.red,
  body: colors.shadow,
  hands: null,
  feet: colors.red,
  hair: 'spiky',
  hairColor: hairColorHex('black'),
  skin: skinHex('warm'),
  stage: 0,
};

const INK = colors.shadow;
const LIGHT = colors.onNight;
const STEEL = colors.steel;

/** Width / height of the drawing. */
export const HERO_RATIO = 230 / 270;

/** Hair parts that sit behind the head (long hair, ponytail, braids). */
function HairBack({ style, color }: { style: HairStyle; color: string }) {
  const rim = { stroke: LIGHT, strokeWidth: 1.5, strokeOpacity: 0.85, strokeLinejoin: 'round' as const };
  switch (style) {
    case 'ponytail':
      return <Path d="M132 22 Q172 24 174 78 Q164 58 138 44 Z" fill={color} {...rim} />;
    case 'long':
      return (
        <>
          <Path d="M96 26 Q80 62 84 104 L102 100 Q95 70 100 40 Z" fill={color} {...rim} />
          <Path d="M138 26 Q154 62 150 104 L132 100 Q139 70 134 40 Z" fill={color} {...rim} />
        </>
      );
    case 'braids':
      return (
        <>
          {[0, 1, 2, 3, 4].map((i) => (
            <Ellipse key={`l${i}`} cx={91 - i * 0.6} cy={50 + i * 11} rx={6} ry={6.6} fill={color} {...rim} />
          ))}
          {[0, 1, 2, 3, 4].map((i) => (
            <Ellipse key={`r${i}`} cx={143 + i * 0.6} cy={50 + i * 11} rx={6} ry={6.6} fill={color} {...rim} />
          ))}
        </>
      );
    case 'curly':
      return <Path d="M88 46 Q78 20 100 8 Q117 -2 136 8 Q156 20 146 48 Z" fill={color} {...rim} />;
    default:
      return null;
  }
}

/** Hair on top of the head, drawn over the face shading and under the headband. */
function HairFront({ style, color }: { style: HairStyle; color: string }) {
  const rim = { stroke: LIGHT, strokeWidth: 1.5, strokeOpacity: 0.9, strokeLinejoin: 'round' as const };
  const shine = { fill: 'none', stroke: LIGHT, strokeWidth: 1.3, strokeOpacity: 0.45, strokeLinecap: 'round' as const };
  const cap = 'M93 42 Q90 16 117 11 Q144 16 142 42 Q136 28 120 25 Q117 30 114 25 Q99 28 93 42 Z';
  switch (style) {
    case 'spiky':
      return (
        <>
          <Path
            d="M93 41 Q88 26 96 18 L89 7 L104 12 L108 -1 L118 9 L129 -2 L132 10 L148 4 L141 18 Q148 26 142 38 L140 41 Q132 27 116 25 Q102 26 93 41 Z"
            fill={color}
            {...rim}
          />
          <Path d="M104 16 Q116 10 130 13" {...shine} />
        </>
      );
    case 'buzz':
      return (
        <>
          <Path d="M94 39 Q93 14 117 11 Q141 13 142 39 Q131 27 117 25 Q103 27 94 39 Z" fill={color} {...rim} />
          {[
            [104, 18],
            [112, 15],
            [121, 15],
            [129, 18],
            [108, 22],
            [125, 21],
          ].map(([x, y]) => (
            <Circle key={`${x}-${y}`} cx={x} cy={y} r={0.9} fill={LIGHT} opacity={0.35} />
          ))}
        </>
      );
    case 'sidepart':
      return (
        <>
          <Path d="M93 42 Q89 17 112 11 Q136 7 143 24 Q146 33 141 41 Q135 27 121 24 Q108 23 101 30 Q96 35 93 42 Z" fill={color} {...rim} />
          <Path d="M112 12 Q107 18 104 26" {...shine} strokeOpacity={0.7} />
          <Path d="M118 14 Q130 13 137 21" {...shine} />
        </>
      );
    case 'mohawk':
      return (
        <>
          <Path d="M94 39 Q93 14 117 11 Q141 13 142 39 Q131 27 117 25 Q103 27 94 39 Z" fill={color} opacity={0.4} />
          <Path d="M109 27 L104 9 L112 13 L112 -3 L119 10 L125 -3 L127 13 L135 8 L128 27 Q118 24 109 27 Z" fill={color} {...rim} />
        </>
      );
    case 'curly':
      return (
        <>
          {[
            [96, 32, 8],
            [101, 20, 9],
            [112, 12, 10],
            [125, 12, 10],
            [136, 20, 9],
            [141, 32, 8],
            [118, 24, 7],
            [106, 27, 6],
            [131, 27, 6],
          ].map(([x, y, r]) => (
            <Circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill={color} {...rim} strokeOpacity={0.6} />
          ))}
        </>
      );
    case 'bun':
      return (
        <>
          <Circle cx={117} cy={5} r={9} fill={color} {...rim} />
          <Path d={cap} fill={color} {...rim} />
          <Path d="M104 16 Q116 11 130 14" {...shine} />
        </>
      );
    case 'long':
    case 'ponytail':
    case 'braids':
      return (
        <>
          <Path d={cap} fill={color} {...rim} />
          <Path d="M104 16 Q116 11 130 14" {...shine} />
        </>
      );
    case 'bald':
      return <Path d="M103 19 Q111 13 121 14" fill="none" stroke={LIGHT} strokeWidth={2} strokeOpacity={0.55} strokeLinecap="round" />;
  }
}

export function HeroArt({
  look = DEFAULT_LOOK,
  width = 210,
  accessibilityLabel = 'Your hero holding a barbell on the shoulders',
}: {
  look?: HeroLook;
  width?: number;
  accessibilityLabel?: string;
}) {
  const stage = Math.max(0, Math.min(5, look.stage));
  const widen = 1 + stage * 0.035;
  const wraps = look.hands;
  const tank = look.body;
  const SKIN = look.skin ?? DEFAULT_LOOK.skin;
  const hairColor = look.hairColor ?? DEFAULT_LOOK.hairColor;
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={accessibilityLabel}>
      <Svg width={width} height={width / HERO_RATIO} viewBox="0 0 230 270">
        <G transform={`translate(116 0) scale(${widen} 1) translate(-116 0)`}>
          {/* torso, lit from the left */}
          <Path
            d="M52 118 Q62 94 102 90 L130 90 Q170 94 180 118 L172 176 Q160 232 146 270 L86 270 Q72 232 60 176 Z"
            fill={SKIN}
            stroke={INK}
            strokeWidth={2.5}
            strokeLinejoin="round"
          />
          {/* tank top */}
          <Path d="M78 120 Q116 150 154 120 L152 176 Q148 230 140 270 L92 270 Q84 230 80 176 Z" fill={tank} />
          <Path d="M82 121 L100 92 M150 121 L132 92" stroke={tank} strokeWidth={8} strokeLinecap="round" />
          <Path d="M80 196 L152 182 L151 192 L81 206 Z" fill={colors.red} />
          {/* shadow side */}
          <Path d="M180 118 Q186 102 166 96 Q150 94 146 112 Q162 112 180 118 Z" fill={INK} />
          <Path d="M150 118 L172 176 Q160 232 146 270 L140 270 Q148 230 152 176 Z" fill={INK} />
          <Path d="M62 136 l10 -6 M64 144 l10 -6 M66 152 l10 -6 M68 160 l9 -5" stroke={INK} strokeWidth={1.2} strokeLinecap="round" />
          {/* arms */}
          <Path d="M56 116 Q38 124 30 150 L44 158 Q52 138 68 132 Z" fill={SKIN} stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />
          <Path d="M30 150 Q26 124 30 98 L44 98 Q44 126 44 158 Z" fill={SKIN} stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />
          <Path d="M36 110 l6 -3 M36 118 l6 -3 M36 126 l6 -3 M37 134 l6 -3" stroke={INK} strokeWidth={1.1} strokeLinecap="round" />
          <Path d="M176 116 Q194 124 202 150 L188 158 Q180 138 164 132 Z" fill={INK} />
          <Path d="M202 150 Q206 124 202 98 L188 98 Q188 126 188 158 Z" fill={INK} />
          <Path d="M201 146 Q204 124 201 104 M178 118 Q192 124 199 144" fill="none" stroke={LIGHT} strokeWidth={1.3} opacity={0.85} />
          {/* barbell */}
          <Rect x={-20} y={86} width={270} height={7} fill={STEEL} stroke={INK} strokeWidth={1.5} />
          <Rect x={0} y={48} width={18} height={84} rx={2} fill={INK} />
          <Rect x={5} y={54} width={8} height={72} rx={2} fill="none" stroke={STEEL} strokeWidth={1.2} />
          <Rect x={212} y={48} width={18} height={84} rx={2} fill={INK} />
          <Rect x={217} y={54} width={8} height={72} rx={2} fill="none" stroke={STEEL} strokeWidth={1.2} />
          {/* fists, with wraps when equipped */}
          <Rect x={26} y={81} width={22} height={19} rx={5} fill={wraps ?? SKIN} stroke={INK} strokeWidth={2.2} />
          <Path d="M32 82 v17 M38 82 v17" stroke={INK} strokeWidth={1.1} />
          {wraps ? <Rect x={28} y={98} width={18} height={10} fill={wraps} stroke={INK} strokeWidth={1.6} /> : null}
          <Rect x={184} y={81} width={22} height={19} rx={5} fill={INK} />
          <Path d="M186 84 Q195 80 204 84" fill="none" stroke={LIGHT} strokeWidth={1.3} opacity={0.85} />
        </G>
        {/* neck */}
        <Path d="M105 72 L127 72 L133 92 L99 92 Z" fill={SKIN} stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />
        <Path d="M117 72 L127 72 L133 92 L120 92 Z" fill={INK} />
        {/* head */}
        <G transform="translate(117 48) scale(0.88) translate(-117 -48)">
          <HairBack style={look.hair} color={hairColor} />
          <Path d="M95 44 Q88 46 90 54 Q92 58 96 56" fill={SKIN} stroke={INK} strokeWidth={2.2} />
          <Path
            d="M95 40 Q95 15 117 13 Q139 15 140 40 L139 56 Q136 73 118 81 Q101 77 97 61 Z"
            fill={SKIN}
            stroke={INK}
            strokeWidth={2.5}
            strokeLinejoin="round"
          />
          <Path d="M122 22 Q140 21 140 40 L139 56 Q136 73 118 81 Q128 67 127 53 Q126 37 122 22 Z" fill={INK} />
          <HairFront style={look.hair} color={hairColor} />
          {/* headband */}
          <Path d="M94 35 Q117 28 141 35 L141 41 Q117 34 94 41 Z" fill={look.head} stroke={INK} strokeWidth={1.2} />
          <Path d="M141 35 L176 30 L166 40 L184 46 L141 41 Z" fill={look.head} stroke={INK} strokeWidth={1.2} strokeLinejoin="round" />
          {/* face */}
          <Path d="M99 45 L113 47" stroke={INK} strokeWidth={3.2} strokeLinecap="round" />
          <Path d="M102 51 L111 51.5" stroke={INK} strokeWidth={2.2} strokeLinecap="round" />
          <Path d="M124 51 L131 50" stroke={LIGHT} strokeWidth={2} strokeLinecap="round" />
          <Path d="M117 51 L114 61 L119 62" fill="none" stroke={INK} strokeWidth={1.8} strokeLinejoin="round" />
          <Path d="M109 69 L118 68" stroke={INK} strokeWidth={2.2} strokeLinecap="round" />
          <Path d="M100 58 l6 -3 M101 63 l6 -3 M103 68 l5 -3" stroke={INK} strokeWidth={1.1} strokeLinecap="round" />
        </G>
      </Svg>
    </View>
  );
}
