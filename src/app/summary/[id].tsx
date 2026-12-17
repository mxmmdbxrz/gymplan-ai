/**
 * After a workout: what you did (sets, kilograms, time), your day streak,
 * new records (the set you lifted and the estimated max, kept apart),
 * strength levels you reached, boss damage and new gear.
 * "Before" is computed by replaying the history without this workout.
 */
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef } from 'react';
import { StyleSheet, View } from 'react-native';

import { HeroArt } from '@/components/HeroArt';
import { colors } from '@/components/theme';
import { Bar, Button, Card, Label, Loading, NightPanel, Screen, Tag, Title, Txt } from '@/components/ui';
import { dayStreak } from '@/game/streak';
import { liftLevel } from '@/game/strengthLevels';
import { ACHIEVEMENTS, unlockedAchievements } from '@/game/achievements';
import { GEAR, isGearUnlocked } from '@/game/gear';
import { replayHistory } from '@/game/history';
import { estimateOneRepMax } from '@/game/oneRepMax';
import { isWorkingSet } from '@/game/types';
import { formatWeight } from '@/game/units';
import { useCoach } from '@/state/coach';
import { duration, heroLook } from '@/state/derived';
import { useGameData } from '@/state/gameData';

export default function SummaryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, error } = useGameData();

  const result = useMemo(() => {
    if (!data) return null;
    const workout = data.workouts.find((w) => w.id === id);
    if (!workout) return null;
    const lookup = (exerciseId: string) => data.exerciseById.get(exerciseId);
    const before = replayHistory(
      data.workouts.filter((w) => w.id !== id),
      lookup,
      { daysPerWeek: data.profile?.daysPerWeek ?? 3, now: data.now },
    );
    const after = data.state;
    const xp = after.workoutXp.get(id)!;
    const badgesBefore = unlockedAchievements(before);
    const newBadges = ACHIEVEMENTS.filter((a) => data.achievements.has(a.id) && !badgesBefore.has(a.id));
    const newGear = GEAR.filter((g) => isGearUnlocked(g, after, data.achievements) && !isGearUnlocked(g, before, badgesBefore));
    const working = workout.sets.filter(isWorkingSet);
    // Records: the set you actually lifted, and how much the estimate went up.
    const records = xp.prExerciseIds.map((exerciseId) => {
      const sets = working.filter((s) => s.exerciseId === exerciseId);
      const best = sets.reduce((a, b) => (estimateOneRepMax(b.weightKg, b.reps) > estimateOneRepMax(a.weightKg, a.reps) ? b : a));
      const estimate = estimateOneRepMax(best.weightKg, best.reps);
      const previous = before.records.get(exerciseId)?.bestE1rmKg ?? null;
      return { exerciseId, best, estimate, gain: previous !== null ? estimate - previous : null };
    });
    const volumeKg = working.reduce((sum, s) => sum + s.weightKg * s.reps, 0);
    return { workout, before, after, xp, newBadges, newGear, records, volumeKg, workingCount: working.length };
  }, [data, id]);

  // The coach reacts once to the finished workout (and speaks if the voice is on).
  const coachText = useCoach((s) => s.line);
  const said = useRef(false);
  const recordCount = result ? result.records.length : null;
  const profile = data?.profile ?? null;
  useEffect(() => {
    if (said.current || recordCount === null || !profile) return;
    said.current = true;
    useCoach.getState().configure(profile);
    useCoach.getState().say(recordCount > 0 ? 'record' : 'finish');
  }, [recordCount, profile]);

  if (!data || !result) return <Loading error={error ?? (data ? 'Workout not found' : null)} />;
  const { workout, before, after, xp, newBadges, newGear, records, volumeKg, workingCount } = result;
  const units = data.profile?.units ?? 'kg';
  const daily = dayStreak(data.workouts.map((w) => w.startedAt), data.profile?.daysPerWeek ?? 3, workout.startedAt);
  const bodyKg = data.bodyWeights.at(-1)?.weightKg ?? null;
  const sex = data.profile?.sex ?? 'male';
  // Strength levels reached with this workout's records.
  const levelUps = records
    .map((r) => {
      const exercise = data.exerciseById.get(r.exerciseId);
      if (!exercise || bodyKg === null) return null;
      const now = liftLevel(exercise, r.estimate, bodyKg, sex);
      const was = r.estimate - (r.gain ?? r.estimate) > 0 ? liftLevel(exercise, r.estimate - (r.gain ?? 0), bodyKg, sex) : null;
      if (!now || (was && was.level >= now.level)) return null;
      return { name: exercise.name, from: (was?.levelName ?? null) as string | null, to: now.levelName as string };
    })
    .filter((x): x is { name: string; from: string | null; to: string } => x !== null);
  const planned = workout.routineId !== null;
  const damage = xp.bossDamage;
  const bossBefore = before.boss;


  return (
    <Screen footer={<Button label="Done" size="lg" onPress={() => router.replace('/')} />}>
      <NightPanel height={190} accessibilityLabel={`${planned ? 'Mission' : 'Workout'} complete`}>
        <View style={styles.heroArt} pointerEvents="none">
          <HeroArt look={heroLook(data)} width={190} />
        </View>
        <View style={styles.heroText}>
          <Label color={colors.onNightMuted}>{planned ? 'Mission complete' : 'Workout complete'}</Label>
          <Title size={34} color={colors.onNight} numberOfLines={2}>
            {workout.name}
          </Title>
          <Txt size={13} color={colors.onNightMuted}>
            {`${duration(workout.endedAt - workout.startedAt)} · ${workingCount} sets · ${Math.round(volumeKg).toLocaleString()} kg`}
          </Txt>
        </View>
      </NightPanel>

      {coachText ? (
        <View style={styles.coach}>
          <Label size={11}>Coach</Label>
          <Txt size={15} weight="bold" style={{ flex: 1 }}>{`“${coachText}”`}</Txt>
        </View>
      ) : null}

      <Card gap={6}>
        <View style={styles.line}>
          <Label>Streak</Label>
          <Title size={28}>{`${daily.days} ${daily.days === 1 ? 'DAY' : 'DAYS'}`}</Title>
        </View>
        <Txt size={14} color={colors.muted}>
          {daily.days <= 1 ? 'A new streak starts today. Keep showing up.' : `${daily.days} days in a row without skipping the gym.`}
        </Txt>
        <View style={[styles.line, styles.hair]}>
          <Txt size={14}>Working sets</Txt>
          <Txt size={14} weight="bold">{String(workingCount)}</Txt>
        </View>
        <View style={[styles.line, styles.hair]}>
          <Txt size={14}>Lifted</Txt>
          <Txt size={14} weight="bold">{`${Math.round(volumeKg).toLocaleString()} kg`}</Txt>
        </View>
        <View style={[styles.line, styles.hair]}>
          <Txt size={14}>Sets on target</Txt>
          <Txt size={14} weight="bold">{`${xp.onTargetSets} of ${xp.countedSets}`}</Txt>
        </View>
      </Card>

      {levelUps.map((u) => (
        <Card key={u.name} gap={2} style={{ borderColor: colors.gold }}>
          <Label color={colors.goldText}>New strength level</Label>
          <Txt size={16} weight="bold">{`${u.name}: ${u.from ? `${u.from} → ` : ''}${u.to}`}</Txt>
        </Card>
      ))}

      {records.map((r) => (
        <Card key={r.exerciseId} gap={2} style={{ borderColor: colors.gold }}>
          <View style={styles.line}>
            <Label color={colors.goldText}>New record</Label>
            {r.gain !== null && r.gain > 0 ? <Txt size={14} weight="bold">{`↑ +${formatWeight(r.gain, units)}`}</Txt> : null}
          </View>
          <Txt size={16} weight="bold">
            {`${data.exerciseById.get(r.exerciseId)?.name ?? 'Exercise'} · ${formatWeight(r.best.weightKg, units)} × ${r.best.reps}`}
          </Txt>
          <Txt size={13} color={colors.muted}>{`Estimated max ~${formatWeight(r.estimate, units)} (a guess from this set, not a lift you did)`}</Txt>
        </Card>
      ))}

      {damage ? (
        <Card gap={6}>
          <View style={styles.line}>
            <Label>{`Boss · ${xp.bossDefeated ?? bossBefore.name}`}</Label>
            <Txt size={14} weight="bold">{`−${damage.total} HP`}</Txt>
          </View>
          {xp.bossDefeated ? (
            <Txt size={14} weight="bold" color={colors.goldText}>
              {`Defeated! Next up: ${after.boss.name} (${after.boss.maxHp} HP).`}
            </Txt>
          ) : (
            <>
              <Bar
                fraction={after.boss.hp / after.boss.maxHp}
                color={colors.ink}
                track={colors.paper}
                height={10}
                outlined
                accessibilityLabel={`Boss health ${after.boss.hp} of ${after.boss.maxHp}`}
              />
              <Txt size={13} color={colors.muted}>
                {`${after.boss.hp} / ${after.boss.maxHp} HP left · finished −${damage.finished}`}
                {damage.mission > 0 ? ` · mission −${damage.mission}` : ''}
                {damage.onTarget > 0 ? ` · on target −${damage.onTarget}` : ''}
                {damage.record > 0 ? ` · record −${damage.record}` : ''}
              </Txt>
            </>
          )}
        </Card>
      ) : null}


      {newBadges.length > 0 || newGear.length > 0 ? (
        <Card gap={6}>
          <Label color={colors.goldText}>Unlocked</Label>
          {newBadges.map((b) => (
            <View key={b.id} style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
              <Tag label="Badge" />
              <Txt size={14} style={{ flex: 1 }}>{`${b.title} · ${b.description}`}</Txt>
            </View>
          ))}
          {newGear.map((g) => (
            <View key={g.id} style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
              <Tag label="Gear" />
              <Txt size={14} style={{ flex: 1 }}>{`${g.name} (${g.rarity}). Equip it in Progress → Gear.`}</Txt>
            </View>
          ))}
        </Card>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  heroArt: { position: 'absolute', right: -16, bottom: -54 },
  coach: { flexDirection: 'row', alignItems: 'center', gap: 10, borderLeftWidth: 3, borderLeftColor: colors.red, paddingLeft: 10, paddingVertical: 4 },
  // keep the text left of the art (art is 190 wide, 16 off the right edge)
  heroText: { position: 'absolute', left: 16, top: 14, right: 190 - 16 + 10, gap: 2 },
  line: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, minHeight: 28 },
  hair: { borderTopWidth: 1, borderTopColor: colors.hairline },
});
