/**
 * Progress: your day streak and calendar, strength levels, the estimated-max
 * trend per exercise, records, the league against your past weeks, totals,
 * body weight and photos. Records keep the set you lifted apart from the
 * estimated max.
 */
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { Calendar } from '@/components/Calendar';
import { Icon } from '@/components/icons';
import { LeagueSection } from '@/components/LeagueSection';
import { LineChart } from '@/components/LineChart';
import { HeroCard } from '@/components/parts';
import { colors, LINE } from '@/components/theme';
import { Bar, Button, Card, Chip, Label, Loading, Screen, SectionTitle, StatTile, Tag, TextLink, Title, Txt } from '@/components/ui';
import { bestOneRepMax } from '@/game/oneRepMax';
import { dayStreak } from '@/game/streak';
import { formatWeight } from '@/game/units';
import { useAppMode } from '@/state/appMode';
import { heroLook, heroName, shortDate } from '@/state/derived';
import { useGameData } from '@/state/gameData';
import { strengthOverview } from '@/state/strength';

const DAY = 86_400_000;

export default function ProgressScreen() {
  const { data, error } = useGameData();
  const mode = useAppMode((s) => s.mode);
  const [picked, setPicked] = useState<string | null>(null);
  const { width } = useWindowDimensions();
  if (!data) return <Loading error={error} />;

  const { state } = data;
  const units = data.profile?.units ?? 'kg';
  const daily = dayStreak(data.workouts.map((w) => w.startedAt), data.profile?.daysPerWeek ?? 3, data.now);
  const strength = strengthOverview(data);
  const restText =
    daily.restDaysLeft === null ? 'Train today to start a streak' : daily.restDaysLeft === 0 ? 'Train today to keep it' : `${daily.restDaysLeft} rest ${daily.restDaysLeft === 1 ? 'day' : 'days'} left`;

  // Exercises with records, most trained first, for the trend chart.
  const withRecords = [...state.records.entries()].filter(([, r]) => r.bestE1rmKg > 0);
  const trendChoices = [...withRecords].sort((a, b) => b[1].sessions - a[1].sessions).slice(0, 4);
  const chartId = picked && state.records.has(picked) ? picked : (trendChoices[0]?.[0] ?? null);
  const points = chartId
    ? data.workouts
        .map((w) => ({ x: w.startedAt, y: bestOneRepMax(w.sets.filter((s) => s.exerciseId === chartId)) }))
        .filter((p) => p.y > 0)
        .slice(-8)
    : [];
  const trendChange = points.length > 1 ? points[points.length - 1].y - points[0].y : 0;
  const trendDays = points.length > 1 ? (points[points.length - 1].x - points[0].x) / DAY : 0;
  const trendSpan =
    trendDays >= 7
      ? `in ${Math.round(trendDays / 7)} ${Math.round(trendDays / 7) === 1 ? 'week' : 'weeks'}`
      : points.length > 1
        ? `since ${shortDate(points[0].x)}`
        : '';
  const chartName = chartId ? (data.exerciseById.get(chartId)?.name ?? 'Exercise') : '';
  const lastPoint = points.at(-1);
  const lastRecordSet = chartId ? state.records.get(chartId) : undefined;

  const records = [...withRecords].sort((a, b) => b[1].bestE1rmAt - a[1].bestE1rmAt).slice(0, 4);
  const weights = data.bodyWeights;
  const latestWeight = weights.at(-1);
  const monthAgo = weights.filter((w) => w.measuredAt <= data.now - 30 * DAY).at(-1) ?? weights[0];
  const weightChange = latestWeight && monthAgo && monthAgo !== latestWeight ? latestWeight.weightKg - monthAgo.weightKg : null;

  return (
    <Screen tabBar>
      {mode === 'adventure' ? (
        <HeroCard
          look={heroLook(data)}
          name={heroName(data)}
          eyebrow="Your hero"
          streakDays={daily.days}
          levelName={strength.overallName}
          extra={restText}
          link={{ label: 'Gear and look', onPress: () => router.push('/gear') }}
          height={212}
        />
      ) : (
        <View style={{ gap: 2 }}>
          <Label>Progress</Label>
          <Title size={30}>{`${daily.days} ${daily.days === 1 ? 'day' : 'days'} in a row`}</Title>
          <Txt size={13} color={colors.muted}>{restText}</Txt>
        </View>
      )}

      <Card gap={10}>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <StatTile label="Streak" value={`${daily.days} d`} caption="days in a row" />
          <StatTile label="Best" value={`${daily.bestDays} d`} caption="longest streak" />
          <StatTile label="Workouts" value={String(state.totalWorkouts)} caption="all time" />
        </View>
        <Calendar workoutDays={daily.workoutDays} streakStart={daily.startDay} now={data.now} />
        <Txt size={12} color={colors.muted}>
          Rest days don’t break the streak. It breaks only after a longer break than your plan allows.
        </Txt>
      </Card>

      <Card gap={8}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Label>Strength level</Label>
          <Tag label={strength.overallName} tone="ink" />
        </View>
        {strength.lifts.length === 0 ? (
          <Txt size={14} color={colors.muted}>
            {strength.bodyWeightKg === null
              ? 'Log your body weight to see your strength level on each lift.'
              : 'Finish a workout with weight and your level on each lift shows up here.'}
          </Txt>
        ) : (
          strength.lifts.slice(0, 3).map((l) => (
            <View key={l.exercise.id} style={{ gap: 3 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                <Txt size={14} weight="bold" style={{ flex: 1 }} numberOfLines={1}>
                  {l.exercise.name}
                </Txt>
                <Txt size={13} color={colors.muted}>
                  {l.level.levelName}
                </Txt>
              </View>
              <Bar fraction={l.level.fraction} color={colors.ink} accessibilityLabel={`${l.exercise.name}: ${l.level.levelName}`} />
            </View>
          ))
        )}
        <Button label="Strength roadmap" size="sm" variant="secondary" icon="progress" onPress={() => router.push('/roadmap')} />
      </Card>

      <Card gap={6} accessibilityLabel={chartId ? `${chartName} estimated max trend` : 'Estimated max trend'}>
        <Label>Estimated max · trend</Label>
        {chartId ? (
          <>
            {trendChoices.length > 1 ? (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                {trendChoices.map(([id]) => (
                  <Chip key={id} label={data.exerciseById.get(id)?.name ?? 'Exercise'} selected={id === chartId} onPress={() => setPicked(id)} />
                ))}
              </View>
            ) : (
              <Txt size={14}>{chartName}</Txt>
            )}
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 10 }}>
              <Title size={32}>{lastPoint ? `~${formatWeight(lastPoint.y, units)}` : '—'}</Title>
              {trendChange > 0.05 ? (
                <Txt size={14} weight="bold">{`↑ +${formatWeight(trendChange, units)} ${trendSpan}`}</Txt>
              ) : points.length > 1 ? (
                <Txt size={14} color={colors.muted}>
                  steady
                </Txt>
              ) : null}
            </View>
            <LineChart
              points={points}
              width={Math.min(width, 600) - 36 - 30}
              format={(v) => formatWeight(v, units, false)}
              accessibilityLabel={`${chartName}: estimated max over the last ${points.length} sessions`}
            />
            <Txt size={12} color={colors.muted}>
              {lastRecordSet
                ? `Worked out from your best set each session (best ever ${formatWeight(lastRecordSet.bestSetKg, units)} × ${lastRecordSet.bestSetReps}). Not a tested max.`
                : 'Worked out from your best set each session. Not a tested max.'}
            </Txt>
          </>
        ) : (
          <Txt size={14} color={colors.muted}>
            Log a few workouts with weight and your trend shows up here.
          </Txt>
        )}
      </Card>

      <View style={{ gap: 6 }}>
        <SectionTitle right={withRecords.length > 0 ? <TextLink label={`All ${withRecords.length}`} onPress={() => router.push('/records')} /> : undefined}>
          Records
        </SectionTitle>
        {records.length === 0 ? (
          <Txt size={13} color={colors.muted}>
            No records yet. Lift with weight and they appear here.
          </Txt>
        ) : (
          <View style={styles.table}>
            <View style={[styles.recordRow, styles.hair, { minHeight: 30 }]}>
              <Label size={11.5} style={{ flex: 1 }}>
                Lift
              </Label>
              <Label size={11.5} style={styles.bestCol}>
                Best set
              </Label>
              <Label size={11.5} style={styles.estCol}>
                Est. max
              </Label>
            </View>
            {records.map(([id, r], i) => {
              const isNew = data.now - r.bestE1rmAt < 7 * DAY;
              return (
                <Pressable
                  key={id}
                  accessibilityRole="button"
                  accessibilityLabel={`${data.exerciseById.get(id)?.name}: best set ${formatWeight(r.bestSetKg, units)} times ${r.bestSetReps}, estimated max about ${formatWeight(r.bestE1rmKg, units)}`}
                  onPress={() => router.push({ pathname: '/exercises/[id]', params: { id } })}
                  style={({ pressed }) => [styles.recordRow, i < records.length - 1 ? styles.hair : null, pressed ? { backgroundColor: colors.pressed } : null]}
                >
                  <View style={{ flex: 1 }}>
                    <Txt size={15} numberOfLines={1}>
                      {data.exerciseById.get(id)?.name ?? id}
                    </Txt>
                    <Txt size={12} color={isNew ? colors.goldText : colors.muted}>
                      {isNew ? `New · ${shortDate(r.bestE1rmAt)}` : shortDate(r.bestE1rmAt)}
                    </Txt>
                  </View>
                  <Title size={17} weight="semibold" style={styles.bestCol}>
                    {`${formatWeight(r.bestSetKg, units)} × ${r.bestSetReps}`}
                  </Title>
                  <Txt size={13} color={colors.muted} style={styles.estCol}>
                    {`~${formatWeight(r.bestE1rmKg, units)}`}
                  </Txt>
                </Pressable>
              );
            })}
          </View>
        )}
        {records.length > 0 ? (
          <Txt size={12} color={colors.muted}>
            Best set = what you actually lifted. Est. max = a guess from that set, never a lift you did.
          </Txt>
        ) : null}
      </View>

      <View style={styles.grid}>
        <StatTile
          label="Total lifted"
          value={state.totalVolumeKg >= 1000 ? `${(state.totalVolumeKg / 1000).toFixed(1)} t` : formatWeight(state.totalVolumeKg, units)}
        />
        <StatTile label="Records" value={String(state.prCount)} />
      </View>

      <LeagueSection workouts={data.workouts} now={data.now} units={units} />

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Body weight"
        onPress={() => router.push('/bodyweight')}
        style={({ pressed }) => [styles.weightRow, pressed ? { backgroundColor: colors.pressed } : null]}
      >
        <View style={{ flex: 1 }}>
          <Txt size={15}>Body weight</Txt>
          <Txt size={12} color={colors.muted}>
            {latestWeight
              ? `${formatWeight(latestWeight.weightKg, units)}${weightChange !== null && Math.abs(weightChange) >= 0.05 ? ` · ${weightChange > 0 ? '↑ +' : '↓ '}${formatWeight(Math.abs(weightChange), units)} this month` : ''}`
              : 'Log your weight to see a chart'}
          </Txt>
        </View>
        <Icon name="chevron" size={18} strokeWidth={2} />
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Progress photos"
        onPress={() => router.push('/photos')}
        style={({ pressed }) => [styles.weightRow, pressed ? { backgroundColor: colors.pressed } : null]}
      >
        <View style={{ flex: 1 }}>
          <Txt size={15}>Progress photos</Txt>
          <Txt size={12} color={colors.muted}>
            {data.photos.length > 0 ? `${data.photos.length} photos · last ${shortDate(data.photos[data.photos.length - 1].takenAt)}` : 'Take your “before” photo'}
          </Txt>
        </View>
        <Icon name="chevron" size={18} strokeWidth={2} />
      </Pressable>
    </Screen>
  );
}

const styles = StyleSheet.create({
  table: { borderWidth: LINE, borderColor: colors.ink, backgroundColor: colors.card },
  recordRow: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 48, paddingHorizontal: 14 },
  hair: { borderBottomWidth: 1, borderBottomColor: colors.hairline },
  bestCol: { width: 104, textAlign: 'right' },
  estCol: { width: 70, textAlign: 'right' },
  grid: { flexDirection: 'row', gap: 8 },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  badge: {
    width: '23%',
    minHeight: 72,
    padding: 6,
    borderWidth: LINE,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  weightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 52,
    paddingHorizontal: 14,
    borderWidth: LINE,
    borderColor: colors.ink,
    backgroundColor: colors.card,
  },
});
