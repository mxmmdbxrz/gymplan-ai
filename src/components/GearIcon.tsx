/** Small drawings for gear slots, tinted with the item's color. */
import { View } from 'react-native';
import Svg, { Ellipse, Path, Rect } from 'react-native-svg';

import type { GearSlot } from '@/game/gear';

import { colors } from './theme';

export function GearIcon({ slot, color, size = 38 }: { slot: GearSlot; color: string; size?: number }) {
  const ink = colors.ink;
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
    <Svg width={size} height={size} viewBox="0 0 40 40">
      {slot === 'head' ? (
        <>
          <Path d="M4 16 Q20 8 36 16 L36 24 Q20 16 4 24 Z" fill={color} stroke={ink} strokeWidth={1.8} strokeLinejoin="round" />
          <Path d="M34 18 L39 30 L30 24 Z" fill={color} stroke={ink} strokeWidth={1.6} strokeLinejoin="round" />
        </>
      ) : null}
      {slot === 'body' ? (
        <>
          <Path d="M13 5 L20 9 L27 5 L37 12 L32 19 L29 17 V35 H11 V17 L8 19 L3 12 Z" fill={color} stroke={ink} strokeWidth={1.8} strokeLinejoin="round" />
          <Path d="M11 22 H29" stroke={color === colors.red ? ink : colors.red} strokeWidth={4} />
        </>
      ) : null}
      {slot === 'hands' ? (
        <>
          <Rect x={9} y={10} width={22} height={20} rx={6} fill={color} stroke={ink} strokeWidth={1.8} />
          <Path d="M15 10 V17 M21 10 V17" stroke={ink} strokeWidth={1.8} />
          <Rect x={9} y={30} width={22} height={6} fill={ink} />
        </>
      ) : null}
      {slot === 'feet' ? (
        <>
          <Path d="M6 26 L8 12 H20 L22 20 Q34 20 35 28 L35 31 H6 Z" fill={color} stroke={ink} strokeWidth={1.8} strokeLinejoin="round" />
          <Ellipse cx={20} cy={32} rx={15} ry={3} fill={ink} />
        </>
      ) : null}
    </Svg>
    </View>
  );
}
