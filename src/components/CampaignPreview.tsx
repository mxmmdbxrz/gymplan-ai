/** Shows a built campaign: one panel per mission with its exercises. */
import { View } from 'react-native';

import type { PlannedDay } from '@/game/campaign';
import type { LibraryExercise } from '@/library/exercises';

import { colors } from './theme';
import { Card, Label, Title, Txt } from './ui';

export function CampaignPreview({
  days,
  exerciseById,
}: {
  days: PlannedDay[];
  exerciseById: (id: string) => LibraryExercise | undefined;
}) {
  return (
    <View style={{ gap: 12 }}>
      {days.map((day, index) => (
        <Card key={day.name} padding={12} gap={2}>
          <Label>{`Mission ${index + 1}`}</Label>
          <Title size={22}>{day.name}</Title>
          <View style={{ gap: 2, marginTop: 4 }}>
            {day.exercises.map((e) => (
              <View key={e.exerciseId} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                <Txt size={13} style={{ flex: 1 }} numberOfLines={1}>
                  {exerciseById(e.exerciseId)?.name ?? e.exerciseId}
                </Txt>
                <Txt size={13} color={colors.muted}>
                  {e.sets} × {e.repMin === e.repMax ? e.repMin : `${e.repMin}–${e.repMax}`}
                </Txt>
              </View>
            ))}
          </View>
        </Card>
      ))}
    </View>
  );
}
