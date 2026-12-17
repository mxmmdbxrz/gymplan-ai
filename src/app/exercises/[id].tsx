/** One exercise: records, progress chart, progression settings, how-to steps, recent sessions. */
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { BackBar, Button, Card, Header, Label, Loading, Screen, SectionTitle, StatTile, Title, Txt } from '@/components/ui';
import { confirm } from '@/components/dialogs';
import { ExerciseMedia } from '@/components/ExerciseMedia';
import { ExerciseDemo } from '@/components/ExerciseDemo';
import { Stepper } from '@/components/forms';
import { LineChart } from '@/components/LineChart';
import { colors } from '@/components/theme';
import {
  deleteCustomExercise,
  getExerciseOverride,
  getExerciseSessions,
  getExercises,
  getProfile,
  saveExerciseOverride,
} from '@/db/repo';
import type { ExerciseOverride } from '@/db/types';
import { defaultProgression } from '@/game/campaign';
import { bestOneRepMax, estimateOneRepMax } from '@/game/oneRepMax';
import type { ExerciseSession } from '@/game/progression';
import type { Units } from '@/game/types';
import { formatWeight, kgToDisplay } from '@/game/units';
import { describeExercise, type LibraryExercise } from '@/library/exercises';
import { clock, shortDate } from '@/state/derived';
import { bumpData } from '@/state/gameData';

export default function ExerciseDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { width } = useWindowDimensions();
  const [exercise, setExercise] = useState<LibraryExercise | null | undefined>(undefined);
  const [sessions, setSessions] = useState<ExerciseSession[]>([]);
  const [settings, setSettings] = useState<ExerciseOverride | null>(null);
  const [units, setUnits] = useState<Units>('kg');
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void Promise.all([getExercises(), getExerciseSessions(id, 30), getProfile(), getExerciseOverride(id)]).then(
      ([{ byId }, list, profile, override]) => {
        if (cancelled) return;
        const found = byId.get(id) ?? null;
        setExercise(found);
        setSessions(list);
        if (profile) setUnits(profile.units);
        if (override) setSettings(override);
        else if (found) setSettings({ ...defaultProgression(found), restSeconds: profile?.restSeconds ?? 90 });
      },
    );
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (exercise === undefined || !settings) return <Loading />;
  if (exercise === null) return <Loading error="This exercise does not exist anymore." />;

  const chartPoints = [...sessions]
    .reverse()
    .map((s) => ({ x: s.date, y: kgToDisplay(bestOneRepMax(s.sets), units) }))
    .filter((p) => p.y > 0);
  // The best set you actually lifted, and the estimate made from it (kept apart).
  const bestSet = sessions
    .flatMap((s) => s.sets.filter((x) => x.type !== 'warmup' && x.reps > 0))
    .reduce((a, b) => (estimateOneRepMax(b.weightKg, b.reps) > estimateOneRepMax(a.weightKg, a.reps) ? b : a), {
      weightKg: 0,
      reps: 0,
    });
  const best = estimateOneRepMax(bestSet.weightKg, bestSet.reps);

  const update = (patch: Partial<ExerciseOverride>) => {
    setSettings({ ...settings, ...patch });
    setDirty(true);
  };

  const save = async () => {
    const fixed = { ...settings, repMax: Math.max(settings.repMax, settings.repMin) };
    await saveExerciseOverride(exercise.id, fixed);
    setSettings(fixed);
    setDirty(false);
    bumpData();
  };

  const remove = () =>
    confirm({
      title: 'Delete this exercise?',
      message: 'Your logged sets stay in your history.',
      confirmText: 'Delete',
      destructive: true,
      onConfirm: async () => {
        await deleteCustomExercise(exercise.id);
        bumpData();
        router.back();
      },
    });

  return (
    <Screen>
      <BackBar onBack={() => router.back()} />
      <Header title={exercise.name} subtitle={describeExercise(exercise)} />
      <ExerciseMedia exercise={exercise} />
      {exercise.hasImages ? (
        <>
          <Label>Photos</Label>
          <ExerciseDemo exercise={exercise} height={180} />
        </>
      ) : null}

      <View style={styles.stats}>
        {(
          [
            ['Best set', bestSet.weightKg > 0 ? `${formatWeight(bestSet.weightKg, units)} × ${bestSet.reps}` : '—', 'what you lifted'],
            ['Est. max', best > 0 ? `~${formatWeight(best, units)}` : '—', 'a guess'],
            ['Sessions', String(sessions.length), undefined],
          ] as const
        ).map(([label, value, caption]) => (
          <StatTile key={label} label={label} value={value} caption={caption} />
        ))}
      </View>

      <Card gap={6}>
        <Label>Estimated max · trend</Label>
        <Txt size={12} color={colors.muted}>
          {`Worked out from the best set of each session (${units}). Not a tested max.`}
        </Txt>
        <LineChart
          points={chartPoints}
          width={Math.min(width, 600) - 36 - 30}
          accessibilityLabel={`Estimated max over ${chartPoints.length} sessions`}
          format={(v) => String(Math.round(v))}
        />
      </Card>

      <Card gap={4}>
        <Label>Auto progression</Label>
        <Txt size={12} color={colors.muted}>
          Hit the top of the range on every set and the weight goes up by one step. Campaign missions use their own targets.
        </Txt>
        <View style={styles.settingRow}>
          <Txt weight="bold">Lowest reps</Txt>
          <Stepper label="lowest reps" value={settings.repMin} min={1} max={30} onChange={(v) => update({ repMin: v })} />
        </View>
        <View style={styles.settingRow}>
          <Txt weight="bold">Highest reps</Txt>
          <Stepper label="highest reps" value={settings.repMax} min={settings.repMin} max={40} onChange={(v) => update({ repMax: v })} />
        </View>
        <View style={styles.settingRow}>
          <Txt weight="bold">Weight step</Txt>
          <Stepper
            label="weight step"
            value={settings.weightStepKg}
            min={0.5}
            max={20}
            step={0.5}
            format={(v) => formatWeight(v, units)}
            onChange={(v) => update({ weightStepKg: v })}
          />
        </View>
        <View style={styles.settingRow}>
          <Txt weight="bold">Rest</Txt>
          <Stepper
            label="rest"
            value={settings.restSeconds}
            min={0}
            max={600}
            step={15}
            format={(v) => clock(v * 1000)}
            onChange={(v) => update({ restSeconds: v })}
          />
        </View>
        {dirty ? <Button label="Save settings" size="sm" variant="secondary" onPress={() => void save()} style={{ marginTop: 6 }} /> : null}
      </Card>

      {exercise.instructions.length > 0 ? (
        <>
          <SectionTitle>How to</SectionTitle>
          <View style={{ gap: 6 }}>
            {exercise.instructions.map((step, i) => (
              <View key={i} style={{ flexDirection: 'row', gap: 8 }}>
                <Title size={16} weight="semibold" style={{ width: 22 }}>
                  {`${i + 1}.`}
                </Title>
                <Txt style={{ flex: 1 }}>{step}</Txt>
              </View>
            ))}
          </View>
        </>
      ) : null}

      {sessions.length > 0 ? (
        <>
          <SectionTitle>Recent</SectionTitle>
          {sessions.slice(0, 8).map((s) => (
            <View key={s.date} style={styles.session}>
              <Txt weight="bold">{shortDate(s.date)}</Txt>
              <Txt color={colors.muted} style={{ flex: 1, textAlign: 'right' }}>
                {s.sets
                  .filter((x) => x.type !== 'warmup')
                  .map((x) => `${formatWeight(x.weightKg, units, false)}×${x.reps}`)
                  .join('  ')}
              </Txt>
            </View>
          ))}
        </>
      ) : null}

      {exercise.custom ? <Button label="Delete exercise" variant="quiet" onPress={remove} /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  stats: { flexDirection: 'row', gap: 8 },
  settingRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 46 },
  session: {
    flexDirection: 'row',
    gap: 12,
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderColor: colors.hairline,
  },
});
