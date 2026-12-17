/** Line icons on a 24×24 grid (v3: thin strokes). Decorative: screen readers skip them. */
import { View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { colors } from './theme';

export type IconName =
  | 'home'
  | 'train'
  | 'hero'
  | 'body'
  | 'league'
  | 'back'
  | 'chevron'
  | 'check'
  | 'plus'
  | 'close'
  | 'flame'
  | 'boss'
  | 'search'
  | 'settings'
  | 'trash'
  | 'clock'
  | 'star'
  | 'lock'
  | 'up'
  | 'down'
  | 'history'
  | 'trophy'
  | 'edit'
  | 'scale'
  | 'progress'
  | 'play'
  | 'minus';

const PATHS: Record<IconName, string> = {
  home: 'M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1z',
  train: 'M3 10v4M6 7v10M18 7v10M21 10v4M6 12h12',
  hero: 'M13 2L4 14h7l-1 8 9-12h-7z',
  body: 'M6 9h12M12 9v6M9 21l3-6 3 6',
  league: 'M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 21h8M10 17h4',
  back: 'M15 5l-7 7 7 7',
  chevron: 'M9 5l7 7-7 7',
  check: 'M5 12l5 5 9-10',
  plus: 'M12 5v14M5 12h14',
  close: 'M6 6l12 12M18 6L6 18',
  flame: 'M12 3c1 4 5 6 5 11a5 5 0 0 1-10 0c0-3 2-4 2-7 2 1 3 3 3 5',
  boss: 'M5 9l3-5 4 3 4-3 3 5v5a7 7 0 0 1-14 0zM9 13h.01M15 13h.01',
  search: 'M11 4a7 7 0 1 1 0 14 7 7 0 0 1 0-14zM16 16l5 5',
  settings: 'M12 9a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1',
  trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
  clock: 'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18zM12 7v5l3 2',
  star: 'M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17l-5.9 3.3 1.3-6.5-4.9-4.5 6.6-.8z',
  lock: 'M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4',
  up: 'M6 15l6-6 6 6',
  down: 'M6 9l6 6 6-6',
  history: 'M4 12a8 8 0 1 0 3-6.2M4 4v4h4M12 8v4l3 2',
  trophy: 'M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 21h8M10 17h4',
  edit: 'M4 20h4L19 9l-4-4L4 16zM13 7l4 4',
  scale: 'M5 4h14l1 16H4zM9 9a3 3 0 0 1 6 0M12 9l1.5-2',
  progress: 'M4 19V9M10 19V5M16 19v-8M22 19H2',
  play: 'M6 4 L20 12 L6 20 Z',
  minus: 'M5 12h14',
};

export function Icon({
  name,
  size = 24,
  color = colors.ink,
  fill = 'none',
  strokeWidth = 1.8,
}: {
  name: IconName;
  size?: number;
  color?: string;
  fill?: string;
  strokeWidth?: number;
}) {
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg width={size} height={size} viewBox="0 0 24 24">
        {name === 'body' ? <Circle cx={12} cy={5} r={2} fill={fill === 'none' ? 'none' : fill} stroke={color} strokeWidth={strokeWidth} /> : null}
        {name === 'lock' ? <Rect x={5} y={11} width={14} height={10} fill={fill} stroke={color} strokeWidth={strokeWidth} /> : null}
        <Path
          d={PATHS[name]}
          fill={name === 'lock' || name === 'body' ? 'none' : fill}
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    </View>
  );
}
