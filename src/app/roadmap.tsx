/**
 * Strength roadmap: your level on every lift (Beginner → Elite), based on how
 * much you lift compared with your body weight, and what it takes to reach
 * the next level. Tap a lift to see the whole ladder for your body weight.
 */
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { colors, LINE } from '@/components/theme';
import { BackBar, Bar, Button, Card, Header, Label, Loading, Note, Screen, Tag, Title, Txt } from '@/components/ui';
import { LEVEL_NAMES } from '@/game/strengthLevels';
import type { Units } from '@/game/types';
import { formatWeight } from '@/game/units';
import { useGameData } from '@/state/gameData';
import { strengthOverview, type PlayerLift } from '@/state/strength';

function amount(value: number, metric: 'kg' | 'reps', units: Units): string {
  return metric === 'reps' ? `${Math.round(value)} reps` : formatWeight(value, units);
}

/** The five levels with what each one needs, current level highlighted. */
const SHORT = ['Beg.', 'Novice', 'Inter.', 'Adv.', 'Elite'];

function Ladder({ thresholds, metric, level, units }: { thresholds: number[]; metric: 'kg' | 'reps'; level: number; units: Units }) {
  return (
    <View style={styles.ladder}>
      {LEVEL_NAMES.map((name, i) => {
        const need = i === 0 ? null : thresholds[i - 1];
        const current = i === level;
        return (
          <View key={name} style={[styles.step, current ? styles.stepNow : null, i < level ? styles.stepDone : null]}>
            <Txt size={12} weight="bold" color={i < level ? colors.paper : colors.ink} numberOfLines={1}>
              {SHORT[i]}
            </Txt>
            <Txt size={11} color={i < level ? colors.paper : colors.muted} numberOfLines={1}>
              {need === null ? 'start' : `${metric === 'reps' ? `${need}` : formatWeight(need, units, false)}+`}
            </Txt>
          </View>
        );
      })}
    </View>
  );
}

function LiftCard({ lift, units }: { lift: PlayerLift; units: Units }) {
  const [open, setOpen] = useState(false);
  const { level } = lift;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${lift.exercise.name}: ${level.levelName}. Tap for all levels.`}
      onPress={() => setOpen(!open)}
      style={({ pressed }) => [styles.card, pressed ? { backgroundColor: colors.pressed } : null]}
    >
      <View style={styles.between}>
        <Txt size={16} weight="bold" style={{ flex: 1 }} numberOfLines={1}>
          {lift.exercise.name}
        </Txt>
        <Tag label={level.levelName} tone={level.level >= 3 ? 'gold' : 'ink'} />
      </View>
      <Txt size={13} color={colors.muted}>
        {level.metric === 'reps' ? `Best: ${level.value} reps in one set` : `Estimated max: ${formatWeight(level.value, units)}`}
      </Txt>
      <Bar fraction={level.fraction} color={colors.ink} height={6} accessibilityLabel={`Progress to ${level.next?.name ?? 'the top'}`} />
      <Txt size={14} weight="semibold">
        {level.next
          ? `Next: ${level.next.name} at ${amount(level.next.target, level.metric, units)} · +${amount(level.next.missing, level.metric, units)}${
              lift.weeksToNext ? ` · about ${lift.weeksToNext} ${lift.weeksToNext === 1 ? 'week' : 'weeks'}` : ''
            }`
          : 'Top level reached. Keep it up.'}
      </Txt>
      {open ? <Ladder thresholds={level.thresholds} metric={level.metric} level={level.level} units={units} /> : null}
    </Pressable>
  );
}

export default function RoadmapScreen() {
  const { data, error } = useGameData();
  if (!data) return <Loading error={error} />;
  const units = data.profile?.units ?? 'kg';
  const s = strengthOverview(data);

  return (
    <Screen>
      <BackBar onBack={() => router.back()} />
      <Header
        title="Strength roadmap"
        subtitle={
          s.bodyWeightKg !== null
            ? `Your level on each lift, compared with your body weight (${formatWeight(s.bodyWeightKg, units)}).`
            : 'Your level on each lift, compared with your body weight.'
        }
      />
      {s.bodyWeightKg === null ? (
        <Card gap={8}>
          <Txt>Add your body weight so we can work out your levels.</Txt>
          <Button label="Log body weight" size="sm" onPress={() => router.push('/bodyweight')} />
        </Card>
      ) : (
        <>
          <Card gap={8}>
            <Label>Overall</Label>
            <Title size={34}>{s.overallName.toUpperCase()}</Title>
            <View style={styles.levelsRow}>
              {LEVEL_NAMES.map((name, i) => (
                <View key={name} style={[styles.pip, i <= s.overall ? { backgroundColor: colors.ink } : null]} accessibilityLabel={name} />
              ))}
            </View>
            <Txt size={13} color={colors.muted}>
              {s.lifts.length === 0 ? 'Finish a workout with weight to get your first levels.' : 'The middle level of your most-trained lifts.'}
            </Txt>
          </Card>

          {s.lifts.map((lift) => (
            <LiftCard key={lift.exercise.id} lift={lift} units={units} />
          ))}

          {s.untried.length > 0 ? (
            <View style={{ gap: 8 }}>
              <Label>In your program, not done yet</Label>
              {s.untried.map((u) => (
                <View key={u.exercise.id} style={styles.card}>
                  <Txt size={15} weight="bold">
                    {u.exercise.name}
                  </Txt>
                  <Ladder thresholds={u.thresholds} metric={u.metric} level={-1} units={units} />
                </View>
              ))}
            </View>
          ) : null}
        </>
      )}
      <Note title="How levels work">
        Loaded lifts use your estimated one-rep max (from your best set) compared with common strength standards for your
        body weight and sex. Pull-ups, push-ups and dips use the most reps in one set. Weeks are estimates for steady
        training.
      </Note>
    </Screen>
  );
}

const styles = StyleSheet.create({
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  card: { gap: 6, padding: 14, borderWidth: LINE, borderColor: colors.ink, backgroundColor: colors.card },
  levelsRow: { flexDirection: 'row', gap: 6 },
  pip: { flex: 1, height: 8, borderWidth: LINE, borderColor: colors.ink },
  ladder: { flexDirection: 'row', gap: 4, marginTop: 4 },
  step: { flex: 1, paddingVertical: 6, paddingHorizontal: 4, borderWidth: LINE, borderColor: colors.hairline, alignItems: 'center' },
  stepNow: { borderColor: colors.ink, borderWidth: 2.5, backgroundColor: colors.white },
  stepDone: { backgroundColor: colors.ink, borderColor: colors.ink },
});
