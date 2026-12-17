/** All finished workouts, newest first. */
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { BackBar, Header, Label, ListRow, Loading, Screen, Tag, Txt } from '@/components/ui';
import { colors } from '@/components/theme';
import { listWorkoutSummaries } from '@/db/repo';
import type { WorkoutSummary } from '@/db/types';
import { formatWeight } from '@/game/units';
import { duration, shortDate } from '@/state/derived';
import { useGameData } from '@/state/gameData';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export default function HistoryScreen() {
  const { data, error } = useGameData();
  const [workouts, setWorkouts] = useState<WorkoutSummary[] | null>(null);

  useEffect(() => {
    void listWorkoutSummaries(500).then(setWorkouts);
  }, [data]);

  if (!data || !workouts) return <Loading error={error} />;
  const units = data.profile?.units ?? 'kg';
  const monthOf = (time: number) => {
    const d = new Date(time);
    return `${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
  };
  const items = workouts.map((w, i) => ({
    w,
    month: monthOf(w.startedAt),
    showMonth: i === 0 || monthOf(workouts[i - 1].startedAt) !== monthOf(w.startedAt),
  }));

  return (
    <Screen>
      <BackBar onBack={() => router.back()} />
      <Header title="History" subtitle={`${workouts.length} workouts`} />
      {workouts.length === 0 ? (
        <Txt color={colors.muted}>
          No workouts yet. Your first workout shows up here.
        </Txt>
      ) : null}
      {items.map(({ w, month, showMonth }) => {
        return (
          <View key={w.id} style={{ gap: 8 }}>
            {showMonth ? <Label style={{ marginTop: 6 }}>{month}</Label> : null}
            <ListRow boxed onPress={() => router.push({ pathname: '/history/[id]', params: { id: w.id } })} accessibilityLabel={`${w.name}, ${shortDate(w.startedAt)}`}>
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Txt size={15} weight="bold" numberOfLines={1} style={{ flexShrink: 1 }}>
                    {w.name}
                  </Txt>
                  {w.kind === 'boss' ? <Tag label="Heavy single" tone="outline" /> : null}
                </View>
                <Txt size={12} color={colors.muted}>
                  {shortDate(w.startedAt)} · {duration(w.endedAt - w.startedAt)} · {w.setCount} sets · {formatWeight(w.volumeKg, units)}
                </Txt>
              </View>
            </ListRow>
          </View>
        );
      })}
    </Screen>
  );
}
