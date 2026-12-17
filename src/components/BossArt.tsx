/**
 * The boss golem facing a small hero, v3 graphic-novel style. Meant to sit on
 * a dark `NightPanel`. Each boss gets its own iron tint.
 */
import { View } from 'react-native';
import Svg, { Circle, G, Path, Rect, Text as SvgText } from 'react-native-svg';

import { colors, fonts } from './theme';

const PALETTES: Record<string, { body: string; dark: string; head: string }> = {
  'The Iron Warden': { body: '#3A3A3E', dark: '#26262A', head: '#4A4A50' },
  'The Grip Reaper': { body: '#3D3846', dark: '#2A2631', head: '#4D4757' },
  'Stone Colossus': { body: '#45403A', dark: '#2F2B27', head: '#565048' },
  'Sky Titan': { body: '#38404A', dark: '#252B33', head: '#47505B' },
  'The Rust Brawler': { body: '#4A3730', dark: '#33251F', head: '#5C463D' },
  'The Grave Lifter': { body: '#363D3D', dark: '#232929', head: '#454D4D' },
  'The Stone Coil': { body: '#3E4237', dark: '#2A2D25', head: '#4E5345' },
};

const INK = colors.shadow;
const SKIN = colors.skin;

export function BossArt({ name, width = 354, height = 200, defeated = false }: { name: string; width?: number; height?: number; defeated?: boolean }) {
  const p = PALETTES[name] ?? PALETTES['The Iron Warden'];
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={`${name}, a giant golem of riveted iron plates, facing your hero`}>
      <Svg width={width} height={height} viewBox="0 0 350 300">
        <G stroke={INK} strokeWidth={3} strokeLinejoin="round" opacity={defeated ? 0.45 : 1}>
          <Rect x={214} y={250} width={38} height={52} rx={4} fill={p.dark} />
          <Rect x={270} y={250} width={38} height={52} rx={4} fill={p.dark} />
          <Rect x={174} y={128} width={34} height={104} rx={12} fill={p.body} />
          <Rect x={314} y={128} width={34} height={104} rx={12} fill={p.body} />
          <Circle cx={191} cy={240} r={20} fill={p.dark} />
          <Circle cx={331} cy={240} r={20} fill={p.dark} />
          <Rect x={198} y={104} width={124} height={154} rx={12} fill={p.body} />
          <Path d="M206 154 H314 M206 204 H314" fill="none" stroke={p.dark} strokeWidth={2} />
          <Rect x={228} y={54} width={64} height={56} rx={8} fill={p.head} />
          <Rect x={238} y={76} width={16} height={8} fill={defeated ? colors.steel : colors.gold} stroke="none" />
          <Rect x={266} y={76} width={16} height={8} fill={defeated ? colors.steel : colors.gold} stroke="none" />
          <Path d="M246 98 H274" fill="none" strokeWidth={2} />
        </G>
        <G fill={INK} opacity={defeated ? 0.45 : 1}>
          <Circle cx={210} cy={118} r={3} />
          <Circle cx={310} cy={118} r={3} />
          <Circle cx={210} cy={246} r={3} />
          <Circle cx={310} cy={246} r={3} />
          <Circle cx={260} cy={178} r={4} />
        </G>
        {/* the hero, from behind-ish, fists up */}
        <G transform="translate(-10 132) scale(0.62)">
          <Path d="M120 202 Q175 182 230 202 L224 330 L126 330 Z" fill={INK} />
          <Path d="M120 202 Q150 192 175 192 L170 330 L126 330 Z" fill={SKIN} stroke={INK} strokeWidth={3} />
          <Path d="M124 206 L80 206 L80 150" fill="none" stroke={INK} strokeWidth={30} strokeLinecap="round" strokeLinejoin="round" />
          <Path d="M124 206 L80 206 L80 150" fill="none" stroke={SKIN} strokeWidth={20} strokeLinecap="round" strokeLinejoin="round" />
          <Path d="M226 206 L270 206 L270 150" fill="none" stroke={INK} strokeWidth={30} strokeLinecap="round" strokeLinejoin="round" />
          <Circle cx={80} cy={142} r={16} fill={SKIN} stroke={INK} strokeWidth={3} />
          <Circle cx={270} cy={142} r={16} fill={INK} />
          <Rect x={160} y={166} width={30} height={30} fill={SKIN} stroke={INK} strokeWidth={3} />
          <Path d="M144 132 Q144 102 175 100 Q206 102 206 132 L205 146 Q201 166 176 174 Q152 168 147 150 Z" fill={SKIN} stroke={INK} strokeWidth={3} />
          <Path d="M180 104 Q206 104 206 132 L205 146 Q201 166 176 174 Q190 158 188 142 Q187 120 180 104 Z" fill={INK} />
          <Path d="M141 132 Q137 108 156 98 Q176 88 196 96 L218 90 L204 106 Q210 116 205 128 L203 132 Q192 116 172 114 Q154 116 141 132 Z" fill={INK} />
          <Path d="M143 124 Q175 114 207 124 L207 132 Q175 122 143 132 Z" fill={colors.red} stroke={INK} strokeWidth={1.5} />
          <Path d="M150 138 L166 142" stroke={INK} strokeWidth={4} strokeLinecap="round" />
          <Path d="M188 142 L196 141" stroke={colors.onNight} strokeWidth={3} strokeLinecap="round" />
          <Path d="M162 160 H178" stroke={INK} strokeWidth={3} strokeLinecap="round" />
        </G>
        <SvgText x={150} y={124} textAnchor="middle" fontFamily={fonts.title} fontSize={26} fill={colors.onNight} letterSpacing={2}>
          VS
        </SvgText>
      </Svg>
    </View>
  );
}
