/** The training questionnaire, shared by onboarding and "rebuild my campaign". */
import { View } from 'react-native';

import type { CampaignInput } from '@/game/campaign';
import type { EquipmentProfile, Experience, Goal } from '@/game/types';

import { ChipChoice, OptionList, Question } from './forms';

export const GOAL_OPTIONS: { value: Goal; label: string; detail: string }[] = [
  { value: 'muscle', label: 'Build muscle', detail: 'Bigger and stronger, 6–15 reps' },
  { value: 'strength', label: 'Get stronger', detail: 'Heavy lifts, 4–6 reps on the big ones' },
  { value: 'fitness', label: 'Get fit', detail: 'Feel better, move better' },
  { value: 'fatloss', label: 'Lose fat', detail: 'More reps, shorter rest' },
];

export const EXPERIENCE_OPTIONS: { value: Experience; label: string; detail: string }[] = [
  { value: 'beginner', label: 'New to lifting', detail: 'Less than 6 months' },
  { value: 'intermediate', label: 'Some experience', detail: '6 months to 2 years' },
  { value: 'advanced', label: 'Experienced', detail: 'More than 2 years' },
];

export const EQUIPMENT_OPTIONS: { value: EquipmentProfile; label: string; detail: string }[] = [
  { value: 'gym', label: 'Full gym', detail: 'Barbells, dumbbells, cables, machines' },
  { value: 'home', label: 'Home gym', detail: 'Barbell, dumbbells, pull-up bar' },
  { value: 'dumbbells', label: 'Dumbbells only', detail: 'A pair of dumbbells and a bench' },
  { value: 'bodyweight', label: 'No equipment', detail: 'Bodyweight, plus a pull-up bar if you have one' },
];

const DAYS = [2, 3, 4, 5, 6].map((d) => ({ value: d, label: `${d} days` }));
const MINUTES = [30, 45, 60, 75].map((m) => ({ value: m, label: `${m} min` }));

export function TrainingQuestions({
  value,
  onChange,
}: {
  value: CampaignInput;
  onChange: (next: CampaignInput) => void;
}) {
  const set = <K extends keyof CampaignInput>(key: K, v: CampaignInput[K]) => onChange({ ...value, [key]: v });
  return (
    <View style={{ gap: 20 }}>
      <Question title="Your goal">
        <OptionList options={GOAL_OPTIONS} value={value.goal} onChange={(v) => set('goal', v)} />
      </Question>
      <Question title="Experience">
        <OptionList options={EXPERIENCE_OPTIONS} value={value.experience} onChange={(v) => set('experience', v)} />
      </Question>
      <Question title="Days per week">
        <ChipChoice options={DAYS} value={value.daysPerWeek} onChange={(v) => set('daysPerWeek', v)} />
      </Question>
      <Question title="Time per workout">
        <ChipChoice options={MINUTES} value={value.sessionMinutes} onChange={(v) => set('sessionMinutes', v)} />
      </Question>
      <Question title="Equipment">
        <OptionList options={EQUIPMENT_OPTIONS} value={value.equipment} onChange={(v) => set('equipment', v)} />
      </Question>
    </View>
  );
}
