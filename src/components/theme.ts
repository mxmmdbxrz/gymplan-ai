/**
 * v3 "graphic novel" tokens (from the v3 style guide mockup).
 * Cream paper, ink lines, one red action per screen, gold only for rewards.
 */
export const colors = {
  paper: '#F4EFE6',
  card: '#FBF8F2',
  white: '#FFFFFF',
  ink: '#141414',
  /** dark panels: only the hero card, the boss and the rest timer */
  night: '#17171A',
  nightHatch: '#212125',
  nightLine: '#3A3A3E',
  onNight: '#F4EFE6',
  onNightMuted: '#B9B2A6',
  /** secondary text, passes 4.5:1 on paper */
  muted: '#5A5650',
  /** disabled / placeholder text (large text only) */
  faint: '#8C857A',
  hairline: '#D8D0C2',
  track: '#DDD4C4',
  pressed: '#EFE7D8',
  /** the one main action per screen */
  red: '#C8102E',
  /** rewards only: level, XP, records, badges */
  gold: '#D4A72C',
  goldText: '#8A6A12',
  skin: '#E8DCC8',
  shadow: '#0B0B0D',
  steel: '#6B6B70',
} as const;

/** Muscle level scale, light (LV 1) to dark (LV 9+). Neutral on purpose: gold is for rewards. */
export const muscleScale = ['#EFE7D8', '#CFC6B6', '#A39A8B', '#6B645A', '#2E2B27'] as const;

/** Font family names as loaded in the root layout. Never set fontWeight with these. */
export const fonts = {
  title: 'Oswald_700Bold',
  titleSemi: 'Oswald_600SemiBold',
  label: 'Oswald_500Medium',
  body: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
} as const;

/** Line width for borders: thin, no drop shadows. */
export const LINE = 1.5;

/** Height reserved at the bottom of tab screens for the tab bar. */
export const TAB_BAR_HEIGHT = 72;
