/** One program: what it is, every day and exercise, and a button to start it. */
import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';

import { confirm } from '@/components/dialogs';
import { colors } from '@/components/theme';
import { BackBar, Button, Card, Header, Label, Loading, Note, Screen, Tag, Txt } from '@/components/ui';
import { replaceCampaign, saveProfile } from '@/db/repo';
import { countSwaps, PROGRAM_CATEGORIES, programById, programToDays } from '@/game/programs';
import { builtInExercise, metricFor } from '@/library/exercises';
import { prefetchGifs } from '@/library/gifs';
import { useGameData, bumpData } from '@/state/gameData';

const UNIT = { reps: 'reps', min: 'min', sec: 'sec' } as const;

export default function ProgramScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, error } = useGameData();
  const program = programById(id);
  if (!data) return <Loading error={error} />;
  if (!program) return <Loading error="Program not found" />;
  const limits = data.profile?.limits ?? [];
  const swaps = countSwaps(program, limits);
  const days = programToDays(program, builtInExercise, limits);
  const current = data.profile?.programId === program.id;
  const category = PROGRAM_CATEGORIES.find((c) => c.value === program.category);

  const start = () =>
    confirm({
      title: `Start ${program.name}?`,
      message: 'Your weekly missions are replaced by this program. Your history and records stay.',
      confirmText: 'Start program',
      onConfirm: async () => {
        await replaceCampaign(days);
        void prefetchGifs(days.flatMap((d) => d.exercises.map((e) => e.exerciseId)));
        if (data.profile) {
          await saveProfile({ ...data.profile, programId: program.id, daysPerWeek: program.daysPerWeek, sessionMinutes: program.minutes });
        }
        bumpData();
        router.replace('/train');
      },
    });

  return (
    <Screen footer={<Button label={current ? 'Restart this program' : 'Start this program'} size="lg" icon="play" onPress={start} />}>
      <BackBar onBack={() => router.back()} />
      <Header eyebrow={category?.label} title={program.name} subtitle={program.summary} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        <Tag label={`${program.daysPerWeek} days / week`} tone="outline" />
        <Tag label={`${program.minutes} min`} tone="outline" />
        <Tag label={`${program.weeks} weeks`} tone="outline" />
        <Tag label={program.level} tone="outline" />
        {current ? <Tag label="Current" tone="ink" /> : null}
      </View>
      <Txt size={14}>
        <Txt size={14} weight="bold">
          {'You need: '}
        </Txt>
        {program.needs}
      </Txt>
      {swaps > 0 ? (
        <Note title={`${swaps} ${swaps === 1 ? 'exercise' : 'exercises'} swapped for your joints`}>
          Because you told us about sore joints, some moves are replaced with gentler ones. Change this in Settings → Body.
        </Note>
      ) : null}

      {days.map((day, i) => (
        <Card key={`${day.name}-${i}`} gap={4}>
          <Label>{`Day ${i + 1} · ${day.name}`}</Label>
          {day.exercises.map((e) => {
            const info = builtInExercise(e.exerciseId);
            const unit = UNIT[metricFor(info)];
            const range = e.repMin === e.repMax ? `${e.repMin}` : `${e.repMin}–${e.repMax}`;
            return (
              <View key={e.exerciseId} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8, minHeight: 26, alignItems: 'center' }}>
                <Txt size={14} style={{ flex: 1 }} numberOfLines={1}>
                  {info?.name ?? e.exerciseId}
                </Txt>
                <Txt size={13} color={colors.muted}>{`${e.sets} × ${range} ${unit}`}</Txt>
              </View>
            );
          })}
        </Card>
      ))}
      <Txt size={13} color={colors.muted}>
        The app suggests your weights after the first workout and raises them as you get stronger.
      </Txt>
    </Screen>
  );
}
