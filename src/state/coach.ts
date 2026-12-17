/**
 * The coach during a workout: holds the current line and, if the player
 * turned the voice on, reads it out with the phone's text-to-speech
 * (free, offline). Screens call `coachSay('set')` etc.
 */
import * as Speech from 'expo-speech';
import { create } from 'zustand';

import { COACH_VOICE, coachLine, effectiveStyle, type CoachEvent } from '@/game/coach';
import type { CoachStyle, Profile } from '@/game/types';

interface CoachState {
  line: string | null;
  style: CoachStyle;
  voice: boolean;
  name: string;
  /** when the line was said, to fade old lines */
  at: number;
  configure: (profile: Pick<Profile, 'coachStyle' | 'coachVoice' | 'adult' | 'heroName'> | null) => void;
  say: (event: CoachEvent) => void;
  clear: () => void;
}

export const useCoach = create<CoachState>((set, get) => ({
  line: null,
  style: 'friend',
  voice: false,
  name: 'Hero',
  at: 0,
  configure: (profile) =>
    set({
      style: effectiveStyle(profile?.coachStyle, profile?.adult),
      voice: profile?.coachVoice ?? false,
      name: profile?.heroName?.trim() || 'Hero',
    }),
  say: (event) => {
    const { style, voice, name } = get();
    const line = coachLine(style, event, name);
    set({ line, at: Date.now() });
    if (voice) speak(line, style);
  },
  clear: () => set({ line: null }),
}));

export function speak(text: string, style: CoachStyle): void {
  try {
    void Speech.stop();
    const { rate, pitch } = COACH_VOICE[style];
    Speech.speak(text, { rate, pitch, language: 'en-US' });
  } catch {
    // No speech engine (e.g. some browsers): the line still shows on screen.
  }
}

export const coachSay = (event: CoachEvent) => useCoach.getState().say(event);
