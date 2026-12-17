/** One finished workout: every set and the records; delete it or save it as a routine. */
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { BackBar, Button, Card, Header, Label, Loading, Screen, StatTile, Tag, Title, Txt } from '@/components/ui';
import { confirm, notify } from '@/components/dialogs';
import { colors } from '@/components/theme';
import { deleteWorkout, getWorkoutDetail, saveRoutine } from '@/db/repo';
import type { WorkoutDetail } from '@/db/types';
import { defaultProgression } from '@/game/campaign';
import { formatWeight } from '@/game/units';
import { duration, longDate } from '@/state/derived';
import { bumpData, useGameData } from '@/state/gameData';

export default function WorkoutDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data } = useGameData();
  const [workout, setWorkout] = useState<WorkoutDetail | null | undefined>(undefined);

  useEffect(() => {
    void getWorkoutDetail(id).then(setWorkout);
  }, [id]);

  if (workout === undefined || !data) return <Loading />;
  if (workout === null) return <Loading error="This workout was deleted." />;
  const units = data.profile?.units ?? 'kg';
  const xp = data.state.workoutXp.get(workout.id);

  const groups: { exerciseId: string; sets: WorkoutDetail['sets'] }[] = [];
  for (const s of workout.sets) {
    const last = groups[groups.length - 1];
    if (last && last.exerciseId === s.exerciseId) last.sets.push(s);
    else groups.push({ exerciseId: s.exerciseId, sets: [s] });
  }

  const remove = () =>
    confirm({
      title: 'Delete this workout?',
      message: 'Its sets and records are removed too. This can’t be undone.',
      confirmText: 'Delete',
      destructive: true,
      onConfirm: async () => {
        await deleteWorkout(workout.id);
        bumpData();
        router.back();
      },
    });

  const saveAsRoutine = async () => {
    await saveRoutine({
      name: workout.name === 'Free Training' ? `Routine ${new Date(workout.startedAt).toLocaleDateString()}` : `${workout.name} (copy)`,
      exercises: groups.map((g) => {
        const info = data.exerciseById.get(g.exerciseId);
        const defaults = info ? defaultProgression(info) : { repMin: 8, repMax: 12, weightStepKg: 2.5 };
        return {
          exerciseId: g.exerciseId,
          targetSets: Math.max(1, g.sets.filter((s) => s.type !== 'warmup').length),
          repMin: defaults.repMin,
          repMax: defaults.repMax,
          restSeconds: 90,
          weightStepKg: defaults.weightStepKg,
        };
      }),
    });
    bumpData();
    notify('Saved!', 'Find it under Train → My routines.');
  };

  return (
    <Screen>
      <BackBar onBack={() => router.back()} />
      <Header title={workout.name} subtitle={`${longDate(workout.startedAt)} · ${duration(workout.endedAt - workout.startedAt)}`} />
      <View style={styles.stats}>
        {(
          [
            ['Time', duration(workout.endedAt - workout.startedAt)],
            ['Sets', String(workout.setCount)],
            ['Lifted', formatWeight(workout.volumeKg, units)],
          ] as const
        ).map(([label, value]) => (
          <StatTile key={label} label={label} value={value} />
        ))}
      </View>

      {groups.map((g, i) => {
        const info = data.exerciseById.get(g.exerciseId);
        const isPr = xp?.prExerciseIds.includes(g.exerciseId);
        let n = 0;
        return (
          <Card key={`${g.exerciseId}${i}`} padding={12} gap={2}>
            <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: '/exercises/[id]', params: { id: g.exerciseId } })}>
              <Title size={20} weight="semibold">
                {info?.name ?? g.exerciseId}
              </Title>
            </Pressable>
            {isPr ? <Tag label="New record" /> : null}
            {g.sets.map((s, j) => {
              if (s.type !== 'warmup') n += 1;
              return (
                <View key={j} style={styles.setRow}>
                  <Txt weight="bold" color={s.type === 'warmup' ? colors.faint : colors.ink} style={{ width: 30 }}>
                    {s.type === 'warmup' ? 'W' : s.type === 'drop' ? 'D' : s.type === 'failure' ? 'F' : String(n)}
                  </Txt>
                  <Txt style={{ flex: 1 }} color={s.type === 'warmup' ? colors.muted : colors.ink}>
                    {formatWeight(s.weightKg, units)} × {s.reps}
                    {s.rpe !== null ? ` @ ${s.rpe}` : ''}
                  </Txt>
                </View>
              );
            })}
          </Card>
        );
      })}

      {workout.notes ? (
        <Card gap={2}>
          <Label>Notes</Label>
          <Txt>{workout.notes}</Txt>
        </Card>
      ) : null}

      <Button label="Save as routine" variant="secondary" onPress={() => void saveAsRoutine()} />
      <Button label="Delete workout" variant="quiet" onPress={remove} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  stats: { flexDirection: 'row', gap: 8 },
  setRow: { flexDirection: 'row', alignItems: 'center', minHeight: 26, borderTopWidth: 1, borderTopColor: colors.hairline },
});
