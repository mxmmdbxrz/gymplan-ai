/** Hair style, hair colour and skin tone choices, used in onboarding and settings. */
import { View } from 'react-native';

import { HAIR_COLORS, HAIR_STYLES, SKIN_TONES } from '@/game/heroStyle';
import type { HairColor, HairStyle, SkinTone } from '@/game/types';

import { ChipChoice, Question, Swatches } from './forms';

export interface LookChoice {
  hair: HairStyle;
  hairColor: HairColor;
  skin: SkinTone;
}

export function HeroLookPicker({ value, onChange }: { value: LookChoice; onChange: (next: LookChoice) => void }) {
  return (
    <View style={{ gap: 16 }}>
      <Question title="Hair">
        <ChipChoice options={HAIR_STYLES} value={value.hair} onChange={(hair) => onChange({ ...value, hair })} />
      </Question>
      <Question title="Hair colour">
        <Swatches options={HAIR_COLORS} value={value.hairColor} onChange={(hairColor) => onChange({ ...value, hairColor })} />
      </Question>
      <Question title="Skin">
        <Swatches options={SKIN_TONES} value={value.skin} onChange={(skin) => onChange({ ...value, skin })} />
      </Question>
    </View>
  );
}
