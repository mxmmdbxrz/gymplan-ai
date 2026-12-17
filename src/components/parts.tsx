/**
 * Shared v3 pieces used by several screens: the hero card, the mission card
 * with today's targets, the week strip and the "↑ +2.5 kg" change text.
 */
import { router } from 'expo-router';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import type { Routine } from '@/db/types';
import type { Units } from '@/game/types';
import { formatWeight } from '@/game/units';
import { weekStart } from '@/game/weeks';
import type { ExercisePreview } from '@/state/missionPreview';

import { HeroArt, HERO_RATIO, type HeroLook } from './HeroArt';
import { Icon } from './icons';
import { colors, LINE } from './theme';
import { Button, Card, Label, NightPanel, Title, Txt } from './ui';

// ─── Formatting ─────────────────────────────────────────────────────────────

/** "6–8" or "8" */
export function repRange(min: number, max: number): string {
  return min === max ? String(min) : `${min}–${max}`;
}

/** "75 kg × 8, 8, 8" */
export function setsText(weightKg: number, reps: number[], units: Units): string {
  return `${formatWeight(weightKg, units)} × ${reps.join(', ')}`;
}

/** How today's target compares with last time, always written out (never color only). */
export function changeText(p: Pick<ExercisePreview, 'kind' | 'weightKg' | 'lastWeightKg' | 'reps'>, units: Units): string {
  if (p.kind === 'first' || p.weightKg === null || p.lastWeightKg === null) return 'first time';
  const diff = p.weightKg - p.lastWeightKg;
  if (diff > 0.001) return `↑ +${formatWeight(diff, units)}`;
  if (diff < -0.001) return `↓ ${formatWeight(Math.abs(diff), units)} · build back up`;
  return `same · aim ${p.reps}`;
}

// ─── Hero card ──────────────────────────────────────────────────────────────

const TEXT_WIDTH = 150;
const ART_OVERHANG = 4;

/** Dark graphic-novel card with the hero, the day streak and the strength level. Adventure mode only. */
export function HeroCard({
  look,
  name,
  eyebrow,
  streakDays,
  levelName,
  extra,
  link,
  height = 204,
}: {
  look: HeroLook;
  name: string;
  eyebrow: string;
  /** days in a row without skipping the gym */
  streakDays: number;
  /** overall strength level, e.g. "Novice" */
  levelName: string;
  /** one more small line, e.g. rest days left */
  extra?: string;
  link: { label: string; onPress: () => void };
  height?: number;
}) {
  const { width } = useWindowDimensions();
  // The art never reaches under the text column: the barbell and plates stop
  // at the art's left edge, so keep that edge right of the text.
  const panelWidth = width - 36;
  const artWidth = Math.max(140, Math.min(Math.round(height * 1.03), panelWidth + ART_OVERHANG - 16 - TEXT_WIDTH - 8));
  const artHeight = artWidth / HERO_RATIO;
  return (
    <NightPanel height={height} accessibilityLabel={`${name}, ${streakDays}-day streak, strength level ${levelName}`}>
      <View style={[styles.heroArt, { width: artWidth, bottom: -Math.round(artHeight * 0.24) }]} pointerEvents="none">
        <HeroArt look={look} width={artWidth} />
      </View>
      <View style={styles.heroText}>
        <View style={{ gap: 2 }}>
          <Label color={colors.onNightMuted} numberOfLines={2}>
            {eyebrow}
          </Label>
          <Title size={34} color={colors.onNight} numberOfLines={1} adjustsFontSizeToFit>
            {name}
          </Title>
          <Label color={colors.gold} size={13} style={{ letterSpacing: 1.2 }} numberOfLines={1}>{`Strength · ${levelName}`}</Label>
        </View>
        <View style={{ gap: 4 }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
          <Title size={30} color={colors.onNight}>
            {String(streakDays)}
          </Title>
          <Txt size={13} weight="bold" color={colors.onNight}>
            {streakDays === 1 ? 'day in a row' : 'days in a row'}
          </Txt>
        </View>
        {extra ? (
          <Txt size={12} color={colors.onNightMuted}>
            {extra}
          </Txt>
        ) : null}
        <Pressable accessibilityRole="link" onPress={link.onPress} hitSlop={8}>
          <Txt size={13} color={colors.onNight} style={{ textDecorationLine: 'underline' }}>
            {`${link.label} →`}
          </Txt>
        </Pressable>
        </View>
      </View>
    </NightPanel>
  );
}

// ─── Mission card ───────────────────────────────────────────────────────────

/**
 * Today's mission with the suggested weights. `compact` (Adventure) shows the
 * first exercise big and the next two as rows; full (Focus) lists them all.
 */
export function MissionCard({
  routine,
  eyebrow,
  minutes,
  preview,
  units,
  compact,
  onStart,
}: {
  routine: Routine;
  eyebrow: string;
  minutes: number;
  preview: ExercisePreview[] | null;
  units: Units;
  compact: boolean;
  onStart: () => void;
}) {
  const items = preview ?? [];
  const first = compact ? items[0] : undefined;
  const rows = compact ? items.slice(1, 3) : items;
  const rest = compact ? items.slice(3) : [];
  return (
    <Card gap={10} accessibilityLabel={`Today's mission: ${routine.name}`}>
      <View style={styles.between}>
        <Label>{eyebrow}</Label>
      </View>
      {/* Name on its own line so it never gets cut on narrow phones; details under it. */}
      <View style={[styles.hairlineBottom, { paddingBottom: 8, gap: 2 }]}>
        <Title size={compact ? 32 : 28} numberOfLines={2}>
          {compact ? routine.name.toUpperCase() : routine.name}
        </Title>
        <Txt size={13} color={colors.muted}>{`${routine.exercises.length} exercises · ~${minutes} min`}</Txt>
      </View>

      {first ? (
        <View>
          <Txt size={15}>{first.name}</Txt>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' }}>
            <Title size={first.weightKg !== null ? 32 : 24} weight="semibold">
              {first.weightKg !== null ? formatWeight(first.weightKg, units) : 'Pick a weight'}
            </Title>
            <Txt size={14} weight={first.weightKg !== null ? 'bold' : 'semibold'} color={first.weightKg !== null ? colors.ink : colors.muted}>
              {first.weightKg !== null ? changeText(first, units) : 'first time'}
            </Txt>
          </View>
          <Txt size={13} color={colors.muted}>
            {`${first.targetSets} sets × ${repRange(first.repMin, first.repMax)} reps`}
            {first.lastWeightKg !== null ? ` · last time ${setsText(first.lastWeightKg, first.lastReps, units)}` : ''}
          </Txt>
        </View>
      ) : null}

      {rows.length > 0 ? (
        <View style={styles.hairlineTop}>
          {rows.map((p) =>
            compact ? (
              <View key={p.exerciseId} style={[styles.hairlineBottom, { paddingVertical: 6 }]}>
                <Txt size={15} numberOfLines={1}>
                  {p.name}
                </Txt>
                <Txt size={14} numberOfLines={1} color={colors.muted}>
                  {`${p.targetSets} × ${repRange(p.repMin, p.repMax)}`}
                  {p.weightKg !== null ? ` · ${formatWeight(p.weightKg, units)}` : ''}
                  <Txt size={14} weight={changeText(p, units).startsWith('↑') ? 'bold' : 'semibold'} color={changeText(p, units).startsWith('↑') ? colors.ink : colors.muted}>
                    {` · ${changeText(p, units).replace(/ · aim \d+$/, '')}`}
                  </Txt>
                </Txt>
              </View>
            ) : (
              <View key={p.exerciseId} style={[styles.hairlineBottom, { paddingVertical: 7 }]}>
                <View style={styles.between}>
                  <Txt size={15} numberOfLines={1} style={{ flexShrink: 1 }}>
                    {p.name}
                  </Txt>
                  <Title size={18} weight="semibold">
                    {p.weightKg !== null ? formatWeight(p.weightKg, units) : '—'}
                  </Title>
                </View>
                <View style={styles.between}>
                  <Txt size={13} color={colors.muted} style={{ flexShrink: 1 }}>
                    {`${p.targetSets} × ${repRange(p.repMin, p.repMax)}`}
                    {p.lastWeightKg !== null ? ` · last ${setsText(p.lastWeightKg, p.lastReps, units)}` : ''}
                  </Txt>
                  <Txt size={13} weight={changeText(p, units).startsWith('↑') ? 'bold' : 'semibold'}>
                    {changeText(p, units)}
                  </Txt>
                </View>
              </View>
            ),
          )}
          {rest.length > 0 ? (
            <Txt size={13} color={colors.muted} style={{ paddingTop: 6 }}>
              {`+ ${rest.map((p) => p.name).join(', ')} · targets from your last workouts`}
            </Txt>
          ) : null}
        </View>
      ) : null}

      {preview === null ? (
        <Txt size={13} color={colors.muted}>
          Working out today’s targets…
        </Txt>
      ) : null}

      <Button label="Start workout" icon="play" size="lg" onPress={onStart} />
    </Card>
  );
}

// ─── Week strip ─────────────────────────────────────────────────────────────

const DAY_LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

/** "THIS WEEK · 1 of 3 done" with a circle per day: filled = trained, bold ring = today. */
export function WeekStrip({
  workoutTimes,
  target,
  now,
  streakDays,
}: {
  workoutTimes: number[];
  target: number;
  now: number;
  /** days in a row without skipping; shown instead of the week count when given */
  streakDays?: number;
}) {
  const start = weekStart(now);
  const trained = new Set<number>();
  for (const t of workoutTimes) {
    if (t >= start) trained.add(Math.floor((t - start) / 86_400_000));
  }
  const today = Math.floor((now - start) / 86_400_000);
  const done = workoutTimes.filter((t) => t >= start).length;
  return (
    <View
      accessibilityLabel={`This week: ${done} of ${target} workouts done`}
      style={[styles.between, { borderWidth: LINE, borderColor: colors.ink, backgroundColor: colors.card, paddingVertical: 8, paddingHorizontal: 12 }]}
    >
      <View style={{ flexShrink: 1 }}>
        <Label>{streakDays !== undefined ? 'Streak' : 'This week'}</Label>
        <Txt size={15} weight="bold">
          {streakDays !== undefined ? `${streakDays} ${streakDays === 1 ? 'day' : 'days'} in a row` : `${done} of ${target} done`}
        </Txt>
        {streakDays !== undefined ? (
          <Txt size={12} color={colors.muted}>{`${done} of ${target} this week`}</Txt>
        ) : null}
      </View>
      <View style={{ flexDirection: 'row', gap: 5 }} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        {DAY_LETTERS.map((letter, i) => {
          const isDone = trained.has(i);
          const isToday = i === today;
          const future = i > today;
          return (
            <View key={i} style={{ alignItems: 'center', gap: 2 }}>
              <View
                style={{
                  width: 22,
                  height: 22,
                  borderRadius: 11,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: isDone ? colors.ink : 'transparent',
                  borderWidth: isDone ? 0 : isToday ? 2 : LINE,
                  borderColor: isToday ? colors.ink : colors.hairline,
                }}
              >
                {isDone ? <Icon name="check" size={12} color={colors.paper} strokeWidth={3} /> : null}
              </View>
              <Txt size={11} weight={future ? 'semibold' : 'bold'} color={future ? colors.faint : colors.ink}>
                {letter}
              </Txt>
            </View>
          );
        })}
      </View>
    </View>
  );
}

// ─── Small tiles ────────────────────────────────────────────────────────────

/** Home tile for the boss (dark) or league (cream). */
export function HomeTile({
  eyebrow,
  title,
  dark = false,
  onPress,
}: {
  eyebrow: string;
  title: string;
  dark?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.tile,
        dark
          ? { backgroundColor: pressed ? '#26262A' : colors.night }
          : { backgroundColor: pressed ? colors.pressed : colors.card, borderWidth: LINE, borderColor: colors.ink },
      ]}
    >
      <Label color={dark ? colors.onNightMuted : colors.muted} numberOfLines={1}>
        {eyebrow}
      </Label>
      <Title size={17} weight="semibold" color={dark ? colors.onNight : colors.ink} numberOfLines={1} adjustsFontSizeToFit>
        {title.toUpperCase()}
      </Title>
    </Pressable>
  );
}

/** Start-a-campaign card for players without one. */
export function NoCampaignCard() {
  return (
    <Card gap={8}>
      <Label>No campaign yet</Label>
      <Title size={26}>Get a plan made for you</Title>
      <Txt size={14} color={colors.muted}>
        Answer a few questions. The campaign is built for you; your own history sets the weights.
      </Txt>
      <Button label="Build my campaign" size="lg" onPress={() => router.push('/campaign')} />
    </Card>
  );
}

const styles = StyleSheet.create({
  heroArt: { position: 'absolute', right: -ART_OVERHANG },
  heroText: { position: 'absolute', left: 16, top: 14, bottom: 14, width: TEXT_WIDTH, justifyContent: 'space-between', gap: 8 },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  hairlineBottom: { borderBottomWidth: 1, borderBottomColor: colors.hairline },
  hairlineTop: { borderTopWidth: 1, borderTopColor: colors.hairline },
  tile: { flex: 1, minHeight: 52, paddingVertical: 6, paddingHorizontal: 12, justifyContent: 'center', gap: 1 },
});
