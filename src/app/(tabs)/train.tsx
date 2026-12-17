import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icons';
import { colors, LINE } from '@/components/theme';
import { Button, Label, List, ListRow, Loading, Screen, SectionTitle, TextLink, Title, Txt } from '@/components/ui';
import type { Routine } from '@/db/types';
import { chapterName } from '@/game/campaign';
import { programById, PROGRAMS } from '@/game/programs';
import { formatWeight } from '@/game/units';
import { weekStart, weeklyTarget } from '@/game/weeks';
import { duration, missionEstimate } from '@/state/derived';
import { useGameData } from '@/state/gameData';
import { startEmpty, startRoutine } from '@/state/missions';

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];

function DayMark({ state }: { state: 'done' | 'today' | 'later' }) {
  if (state === 'done') {
    return (
      <View style={[styles.mark, { backgroundColor: colors.ink, borderWidth: 0 }]}>
        <Icon name="check" size={13} color={colors.paper} strokeWidth={3} />
      </View>
    );
  }
  return <View style={[styles.mark, state === 'today' ? { borderWidth: 2, borderColor: colors.ink } : null]} />;
}

function openRoutine(routine: Routine) {
  router.push({ pathname: '/routines/[id]', params: { id: routine.id } });
}

export default function TrainScreen() {
  const { data, error } = useGameData();
  if (!data) return <Loading error={error} />;
  const custom = data.routines.filter((r) => !r.isCampaign);
  const units = data.profile?.units ?? 'kg';
  const thisWeek = weekStart(data.now);
  const weekWorkouts = data.workouts.filter((w) => w.startedAt >= thisWeek);
  const doneThisWeek = new Map(
    weekWorkouts.filter((w) => w.routineId !== null).map((w) => [w.routineId as string, w] as const),
  );
  const target = weeklyTarget(data.profile?.daysPerWeek ?? 3);
  const boss = data.state.boss;
  const latestWeight = data.bodyWeights.at(-1)?.weightKg ?? null;
  const program = programById(data.profile?.programId);

  return (
    <Screen tabBar>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Label>{`Chapter ${ROMAN[(data.chapter - 1) % ROMAN.length]} · ${chapterName(data.chapter)}`}</Label>
          <Title size={32}>Train</Title>
        </View>
        <TextLink label="Programs" onPress={() => router.push('/programs')} />
      </View>

      {data.campaignRoutines.length > 0 ? (
        <List>
          <View style={[styles.listHead]}>
            <Label>{`This week · ${weekWorkouts.length} of ${target} done`}</Label>
            <Txt size={12} color={colors.muted}>{`${data.campaignRoutines.length} missions`}</Txt>
          </View>
          {data.campaignRoutines.map((r, i) => {
            const done = doneThisWeek.get(r.id);
            const isNext = !done && data.nextMission?.id === r.id;
            const estimate = missionEstimate(r);
            const detail = done
              ? `Done ${WEEKDAYS[new Date(done.startedAt).getDay()]} · ${duration(done.endedAt - done.startedAt)}`
              : `${estimate.exercises} exercises · ~${estimate.minutes} min${isNext ? '' : ' · later'}`;
            return (
              <ListRow key={r.id} last={i === data.campaignRoutines.length - 1} style={{ minHeight: 60, paddingVertical: 0 }}>
                {/* The text opens the mission; Start is its own button (no button inside a button). */}
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${r.name}, ${detail}. Open mission.`}
                  onPress={() => openRoutine(r)}
                  style={({ pressed }) => [styles.rowMain, pressed ? { opacity: 0.6 } : null]}
                >
                  <DayMark state={done ? 'done' : isNext ? 'today' : 'later'} />
                  <View style={{ flex: 1 }}>
                    <Title size={19} weight="semibold" numberOfLines={1}>
                      {r.name}
                      {isNext ? <Label color={colors.ink}>{'  · Today'}</Label> : null}
                    </Title>
                    <Txt size={13} color={colors.muted}>
                      {detail}
                    </Txt>
                  </View>
                </Pressable>
                {isNext ? <Button label="Start" size="sm" onPress={() => startRoutine(r)} style={{ height: 44 }} /> : null}
              </ListRow>
            );
          })}
        </List>
      ) : (
        <List>
          <ListRow last>
            <View style={{ flex: 1, paddingVertical: 6 }}>
              <Title size={19} weight="semibold">
                No campaign yet
              </Title>
              <Txt size={13} color={colors.muted}>
                Answer a few questions and get missions planned for your week.
              </Txt>
            </View>
            <Button label="Build" size="sm" onPress={() => router.push('/campaign')} style={{ height: 44 }} />
          </ListRow>
        </List>
      )}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Boss: ${boss.name}, ${boss.hp} of ${boss.maxHp} health left`}
        onPress={() => router.push('/boss')}
        style={({ pressed }) => [styles.boss, pressed ? { backgroundColor: '#26262A' } : null]}
      >
        <Icon name="boss" size={22} color={colors.gold} />
        <View style={{ flex: 1 }}>
          <Label color={colors.onNightMuted}>{`Boss · ${boss.hp} / ${boss.maxHp} HP`}</Label>
          <Txt size={14} color={colors.onNight}>{`${boss.name} · every workout hits it`}</Txt>
        </View>
        <Icon name="chevron" size={18} color={colors.onNight} strokeWidth={2} />
      </Pressable>

      <SectionTitle
        right={<TextLink label="+ New routine" onPress={() => router.push({ pathname: '/routines/[id]', params: { id: 'new' } })} />}
      >
        My routines
      </SectionTitle>
      {custom.length === 0 ? (
        <Txt size={13} color={colors.muted}>
          Make your own routine from any exercise in the library.
        </Txt>
      ) : (
        <List>
          {custom.map((r, i) => {
            const estimate = missionEstimate(r);
            return (
              <ListRow key={r.id} last={i === custom.length - 1} onPress={() => openRoutine(r)} accessibilityLabel={r.name}>
                <View style={{ flex: 1 }}>
                  <Txt size={15} weight="bold">
                    {r.name}
                  </Txt>
                  <Txt size={12} color={colors.muted}>{`${estimate.exercises} exercises · ~${estimate.minutes} min`}</Txt>
                </View>
                <Icon name="chevron" size={18} strokeWidth={2} />
              </ListRow>
            );
          })}
        </List>
      )}

      <Button label="Start empty workout" variant="secondary" onPress={startEmpty} />

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {[
          {
            label: 'Programs',
            detail: program ? `Now: ${program.name}` : `${PROGRAMS.length} plans · gym, home, travel`,
            go: () => router.push('/programs'),
          },
          { label: 'Exercises', detail: `${data.exercises.length} + yours`, go: () => router.push('/exercises') },
          { label: 'History', detail: `${data.state.totalWorkouts} workouts`, go: () => router.push('/history') },
          {
            label: 'Body weight',
            detail: latestWeight !== null ? formatWeight(latestWeight, units) : 'Log it',
            go: () => router.push('/bodyweight'),
          },
        ].map((t) => (
          <Pressable
            key={t.label}
            accessibilityRole="button"
            accessibilityLabel={`${t.label}, ${t.detail}`}
            onPress={t.go}
            style={({ pressed }) => [styles.tile, { flexBasis: '47%' }, pressed ? { backgroundColor: colors.pressed } : null]}
          >
            <Txt size={14} weight="bold" numberOfLines={1}>
              {t.label}
            </Txt>
            <Txt size={12} color={colors.muted} numberOfLines={1}>
              {t.detail}
            </Txt>
          </Pressable>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'flex-end', gap: 12 },
  rowMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, paddingVertical: 6 },
  listHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 6,
    borderBottomWidth: 1,
    borderBottomColor: colors.hairline,
  },
  mark: { width: 24, height: 24, borderRadius: 12, borderWidth: LINE, borderColor: colors.hairline, alignItems: 'center', justifyContent: 'center' },
  boss: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, paddingHorizontal: 14, backgroundColor: colors.night },
  tile: { flex: 1, gap: 2, paddingVertical: 8, paddingHorizontal: 10, borderWidth: LINE, borderColor: colors.ink, backgroundColor: colors.card },
});
