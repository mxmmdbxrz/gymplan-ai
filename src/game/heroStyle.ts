/**
 * How the hero can look: hair styles, hair colours and skin tones.
 * The drawing lives in `components/HeroArt.tsx`; this file is only the choices.
 */

export type HairStyle =
  | 'spiky'
  | 'buzz'
  | 'sidepart'
  | 'mohawk'
  | 'curly'
  | 'long'
  | 'ponytail'
  | 'bun'
  | 'braids'
  | 'bald';

export type HairColor = 'black' | 'brown' | 'blonde' | 'ginger' | 'silver' | 'red';

export type SkinTone = 'light' | 'warm' | 'tan' | 'brown' | 'deep';

export const HAIR_STYLES: { value: HairStyle; label: string }[] = [
  { value: 'spiky', label: 'Spiky' },
  { value: 'buzz', label: 'Buzz cut' },
  { value: 'sidepart', label: 'Side part' },
  { value: 'mohawk', label: 'Mohawk' },
  { value: 'curly', label: 'Curly' },
  { value: 'long', label: 'Long' },
  { value: 'ponytail', label: 'Ponytail' },
  { value: 'bun', label: 'Top bun' },
  { value: 'braids', label: 'Braids' },
  { value: 'bald', label: 'Bald' },
];

export const HAIR_COLORS: { value: HairColor; label: string; color: string }[] = [
  { value: 'black', label: 'Black', color: '#2B2622' },
  { value: 'brown', label: 'Brown', color: '#6B4428' },
  { value: 'blonde', label: 'Blonde', color: '#D2AE5E' },
  { value: 'ginger', label: 'Ginger', color: '#B0552B' },
  { value: 'silver', label: 'Silver', color: '#BDB8AE' },
  { value: 'red', label: 'Dyed red', color: '#C8102E' },
];

export const SKIN_TONES: { value: SkinTone; label: string; color: string }[] = [
  { value: 'light', label: 'Light', color: '#F1E1CC' },
  { value: 'warm', label: 'Warm', color: '#E8D2B4' },
  { value: 'tan', label: 'Tan', color: '#CFA57C' },
  { value: 'brown', label: 'Brown', color: '#A06F4A' },
  { value: 'deep', label: 'Deep', color: '#6E4A32' },
];

const HAIR_STYLE_SET = new Set(HAIR_STYLES.map((h) => h.value));

/** Old saves may hold a style that no longer exists; fall back to spiky. */
export function safeHairStyle(value: unknown): HairStyle {
  return typeof value === 'string' && HAIR_STYLE_SET.has(value as HairStyle) ? (value as HairStyle) : 'spiky';
}

export function hairColorHex(value: HairColor | undefined): string {
  return (HAIR_COLORS.find((h) => h.value === value) ?? HAIR_COLORS[0]).color;
}

export function skinHex(value: SkinTone | undefined): string {
  return (SKIN_TONES.find((s) => s.value === value) ?? SKIN_TONES[1]).color;
}
