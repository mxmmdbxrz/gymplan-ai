import { Redirect, router } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { aiConfigured } from '@/ai/client';
import { HeroCard, HomeTile, MissionCard, NoCampaignCard, WeekStrip } from '@/components/parts';
import { colors, LINE } from '@/components/theme';
import { Bar, Button, Card, IconButton, Label, Loading, Screen, Title, Txt } from '@/components/ui';
import { dayKey } from '@/db/repo';
import { chapterName } from '@/game/campaign';
import { coachLine, effectiveStyle } from '@/game/coach';
import { dayStreak } from '@/game/streak';
import { weeklyTarget } from '@/game/weeks';
import { useActiveWorkout } from '@/state/activeWorkout';
import { targetsFor, totalsOf, useFoodDay } from '@/state/food';
import { useAppMode, type AppMode } from '@/state/appMode';
import { heroLook, heroName, longDate, missionEstimate } from '@/state/derived';
import { useGameData } from '@/state/gameData';
import { startRoutine } from '@/state/missions';
import { useMissionPreview } from '@/state/missionPreview';
import { daysUntilPhoto } from '@/state/photos';
import { rescheduleReminders } from '@/state/reminders';
import { strengthOverview } from '@/state/strength';

const DAY = 24 * 60 * 60 * 1000;

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];

function greeting(now: number): string {
  const hour = new Date(now).getHours();
  if (hour < 5) return 'Good night';
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

function ModeSwitch({ mode, onChange }: { mode: AppMode; onChange: (m: AppMode) => void }) {
  return (
    <View style={styles.switch} accessibilityRole="tablist" accessibilityLabel="App mode">
      {(['adventure', 'focus'] as const).map((m) => {
        const on = m === mode;
        return (
          <Pressable
            key={m}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            onPress={() => onChange(m)}
            style={[styles.switchItem, on ? { backgroundColor: colors.ink } : null]}
          >
            <Label color={on ? colors.paper : colors.ink} size={13} style={{ letterSpacing: 1.8 }}>
              {m}
            </Label>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function HomeScreen() {
  const { data, error } = useGameData();
  const draft = useActiveWorkout((s) => s.draft);
  const mode = useAppMode((s) => s.mode);
  const setMode = useAppMode((s) => s.setMode);
  const nextMission = data?.nextMission ?? null;
  const preview = useMissionPreview(draft ? null : nextMission, data?.exerciseById);
  useEffect(() => {
    if (data) void rescheduleReminders(data);
  }, [data]);
  const { entries: foodToday } = useFoodDay(dayKey(data?.now ?? 0));

  if (!data) return <Loading error={error} />;
  if (!data.profile) return <Redirect href="/onboarding" />;

  const { state } = data;
  const units = data.profile.units;
  const adventure = mode === 'adventure';
  const estimate = nextMission ? missionEstimate(nextMission) : null;
  const target = weeklyTarget(data.profile.daysPerWeek);
  const missionCount = Math.max(data.campaignRoutines.length, 1);
  const missionNo = Math.min(data.missionInChapter, missionCount);
  const boss = state.boss;
  const lastWorkout = data.workouts.at(-1)?.startedAt ?? null;
  const away = lastWorkout !== null && data.now - lastWorkout > 7 * DAY;
  const dayNumber = Math.floor(data.now / DAY);
  const coach = coachLine(
    effectiveStyle(data.profile.coachStyle, data.profile.adult),
    away ? 'comeback' : 'welcome',
    heroName(data),
    (dayNumber % 7) / 7,
  );
  const targets = targetsFor(data.profile, data.bodyWeights.at(-1)?.weightKg ?? null);
  const eaten = totalsOf(foodToday ?? []);
  const photoDue = daysUntilPhoto(data.photos, data.profile.photoEvery, data.now);
  const daily = dayStreak(data.workouts.map((w) => w.startedAt), data.profile.daysPerWeek, data.now);
  const strength = strengthOverview(data);
  const restText =
    daily.restDaysLeft === null ? 'Train today to start a streak' : daily.restDaysLeft === 0 ? 'Train today to keep it' : `${daily.restDaysLeft} rest ${daily.restDaysLeft === 1 ? 'day' : 'days'} left`;

  return (
    <Screen tabBar>
      <View style={styles.top}>
        <ModeSwitch mode={mode} onChange={setMode} />
        <IconButton label="Settings" icon="settings" onPress={() => router.push('/settings')} />
      </View>

      {adventure ? (
        <HeroCard
          look={heroLook(data)}
          name={heroName(data).toUpperCase()}
          eyebrow={`Chapter ${ROMAN[(data.chapter - 1) % ROMAN.length]} · ${chapterName(data.chapter)}`}
          streakDays={daily.days}
          levelName={strength.overallName}
          extra={restText}
          link={{ label: 'Strength roadmap', onPress: () => router.push('/roadmap') }}
        />
      ) : (
        <View style={{ gap: 8 }}>
          <View>
            <Label>{longDate(data.now, data.now)}</Label>
            <Title size={28}>{`${greeting(data.now)}, ${heroName(data)}`}</Title>
          </View>
          <View style={styles.focusLevel}>
            <Txt size={14} weight="bold">{`${daily.days} ${daily.days === 1 ? 'day' : 'days'} in a row`}</Txt>
            <Txt size={12} color={colors.muted}>{`${restText} · Strength: ${strength.overallName}`}</Txt>
          </View>
        </View>
      )}

      <Pressable
        accessibilityRole={aiConfigured() ? 'button' : 'text'}
        accessibilityLabel={aiConfigured() ? `Coach says: ${coach}. Tap to ask your coach.` : `Coach says: ${coach}`}
        disabled={!aiConfigured()}
        onPress={() => router.push('/coach')}
        style={({ pressed }) => [styles.coach, pressed ? { backgroundColor: colors.pressed } : null]}
      >
        <Label size={11}>Coach</Label>
        <Txt size={14} weight="semibold" style={{ flex: 1 }}>
          {coach}
        </Txt>
        {aiConfigured() ? (
          <Label size={11} color={colors.ink}>
            Ask ›
          </Label>
        ) : null}
      </Pressable>

      {draft ? (
        <Card gap={6}>
          <Label>Workout in progress</Label>
          <Title size={30}>{draft.name}</Title>
          <Txt color={colors.muted}>
            {`${draft.exercises.length} exercises · ${draft.exercises.reduce((n, e) => n + e.sets.filter((s) => s.done).length, 0)} sets done`}
          </Txt>
          <Button label="Continue workout" icon="play" size="lg" onPress={() => router.push('/mission')} style={{ marginTop: 6 }} />
        </Card>
      ) : nextMission && estimate ? (
        <MissionCard
          routine={nextMission}
          eyebrow={adventure ? `Today · Mission ${missionNo} of ${missionCount}` : `Today · ${missionNo} of ${missionCount} this week`}
          minutes={estimate.minutes}
          preview={preview}
          units={units}
          compact={adventure}
          onStart={() => startRoutine(nextMission)}
        />
      ) : (
        <NoCampaignCard />
      )}

      <WeekStrip workoutTimes={data.workouts.map((w) => w.startedAt)} target={target} now={data.now} streakDays={daily.days} />


      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={targets ? `Food today, ${Math.round(eaten.kcal)} of ${targets.kcal} calories` : 'Food: set up your targets'}
          onPress={() => router.push('/nutrition')}
          style={({ pressed }) => [styles.foodTile, pressed ? { backgroundColor: colors.pressed } : null]}
        >
          <Label numberOfLines={1}>Food today</Label>
          {targets ? (
            <>
              <Title size={17} weight="semibold" numberOfLines={1}>{`${Math.round(eaten.kcal)} / ${targets.kcal} KCAL`}</Title>
              <Bar fraction={Math.min(1, eaten.kcal / targets.kcal)} accessibilityLabel="Calories eaten today" />
              <Txt size={12} color={colors.muted} numberOfLines={1}>{`Protein ${Math.round(eaten.protein)} / ${targets.proteinG} g`}</Txt>
            </>
          ) : (
            <Title size={17} weight="semibold">
              SET UP TARGETS
            </Title>
          )}
        </Pressable>
        <HomeTile
          eyebrow={photoDue === null ? 'Photos' : photoDue <= 0 ? 'Photo day' : `Photo in ${photoDue} d`}
          title={data.photos.length === 0 ? 'Take “before”' : photoDue !== null && photoDue <= 0 ? 'Take a photo' : `${data.photos.length} photos`}
          onPress={() => router.push('/photos')}
        />
      </View>

      {adventure ? (
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <HomeTile dark eyebrow={`Boss · ${boss.hp} / ${boss.maxHp} HP`} title={boss.name} onPress={() => router.push('/boss')} />
          <HomeTile
            eyebrow={strength.lifts.length > 0 ? `Strength · ${strength.lifts.length} lifts` : 'Strength'}
            title={strength.overallName}
            onPress={() => router.push('/roadmap')}
          />
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginRight: -10 },
  switch: { flexDirection: 'row', height: 36, borderWidth: LINE, borderColor: colors.ink },
  switchItem: { justifyContent: 'center', paddingHorizontal: 14 },
  focusLevel: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  coach: { flexDirection: 'row', alignItems: 'center', gap: 10, borderLeftWidth: 3, borderLeftColor: colors.red, paddingLeft: 10, paddingVertical: 2 },
  roadmap: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderWidth: LINE, borderColor: colors.ink, backgroundColor: colors.card },
  foodTile: { flex: 1.4, gap: 4, padding: 12, borderWidth: LINE, borderColor: colors.ink, backgroundColor: colors.card, minHeight: 84 },
});
