/**
 * The workout in progress: log sets, rest between them, finish to save.
 * Every change is saved immediately, so leaving this screen loses nothing.
 *
 * The current exercise is open; done exercises fold into one line and the
 * rest wait under "Up next". Tap any folded exercise to open it.
 */
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { confirm, notify } from '@/components/dialogs';
import { Icon } from '@/components/icons';
import { changeText, repRange, setsText } from '@/components/parts';
import { RestTimer } from '@/components/RestTimer';
import { SetRow } from '@/components/SetRow';
import { colors, LINE } from '@/components/theme';
import { ExerciseMedia } from '@/components/ExerciseMedia';
import { Bar, Button, Card, Chip, Field, IconButton, Label, Loading, Screen, TextLink, Title, Txt } from '@/components/ui';
import { getExercises, getProfile } from '@/db/repo';
import type { DraftExercise } from '@/db/types';
import { platesText } from '@/game/gymHelpers';
import { adjustAfterFeel } from '@/game/startingWeights';
import type { Units } from '@/game/types';
import { formatWeight } from '@/game/units';
import { describeExercise, metricFor, type LibraryExercise } from '@/library/exercises';
import { useActiveWorkout } from '@/state/activeWorkout';
import { coachSay, useCoach } from '@/state/coach';
import { clock } from '@/state/derived';

const REST_CHOICES = [60, 90, 120, 150, 180, 240, 0];


/** Keeps the screen on during a workout. Errors (e.g. no wake lock in a browser) are ignored. */
function useScreenAwake() {
  useEffect(() => {
    const tag = 'mission';
    activateKeepAwakeAsync(tag).catch(() => undefined);
    return () => {
      deactivateKeepAwake(tag).catch(() => undefined);
    };
  }, []);
}

function isFinished(e: DraftExercise) {
  return e.sets.length > 0 && e.sets.every((s) => s.done);
}

export default function MissionScreen() {
  useScreenAwake();
  const draft = useActiveWorkout((s) => s.draft);
  const store = useActiveWorkout;
  const [library, setLibrary] = useState<Map<string, LibraryExercise> | null>(null);
  const [units, setUnits] = useState<Units>('kg');
  const [now, setNow] = useState<number | null>(null);
  const [finishing, setFinishing] = useState(false);
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  /** exercises the player opened or folded by hand: key → open? */
  const [manual, setManual] = useState<Record<string, boolean>>({});
  /** exercises where the player already said how the first set felt */
  const [felt, setFelt] = useState<Record<string, 'easy' | 'good' | 'hard'>>({});
  /** exercises with the moving demo figure open */
  const [demo, setDemo] = useState<Record<string, boolean>>({});

  useEffect(() => {
    void store.getState().hydrate();
    void getExercises().then((e) => setLibrary(e.byId));
    void getProfile().then((p) => {
      if (p) setUnits(p.units);
      useCoach.getState().configure(p);
      const started = store.getState().draft?.exercises.some((e) => e.sets.some((s) => s.done));
      if (!started) coachSay('start');
    });
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [store]);

  const hydrated = useActiveWorkout((s) => s.hydrated);
  const coachText = useCoach((s) => s.line);

  if (!draft && !hydrated) return <Loading />;
  if (!draft) {
    return (
      <Screen>
        <Title size={28}>No workout running</Title>
        <Button label="Back home" onPress={() => router.replace('/')} />
      </Screen>
    );
  }
  if (!library) return <Loading />;

  const totalSets = draft.exercises.reduce((n, e) => n + e.sets.length, 0);
  const doneSets = draft.exercises.reduce((n, e) => n + e.sets.filter((s) => s.done).length, 0);
  const openSets = totalSets - doneSets;
  const currentIndex = Math.max(0, draft.exercises.findIndex((e) => !isFinished(e)));
  const isOpen = (e: DraftExercise, i: number) => manual[e.key] ?? i === currentIndex;
  const toggleOpen = (e: DraftExercise, i: number) => setManual((m) => ({ ...m, [e.key]: !isOpen(e, i) }));

  const finish = async () => {
    if (doneSets === 0) {
      notify('Nothing logged yet', 'Tick at least one set before you finish, or discard the workout.');
      return;
    }
    const go = async () => {
      setFinishing(true);
      const result = await store.getState().finish();
      setFinishing(false);
      if (result) router.replace({ pathname: '/summary/[id]', params: { id: result.workoutId } });
    };
    if (openSets > 0) {
      confirm({
        title: 'Finish workout?',
        message: `${openSets} ${openSets === 1 ? 'set is' : 'sets are'} not ticked and won’t be saved.`,
        confirmText: 'Finish',
        cancelText: 'Keep training',
        onConfirm: () => void go(),
      });
    } else {
      await go();
    }
  };

  const discard = () =>
    confirm({
      title: 'Discard this workout?',
      message: 'All sets of this workout are deleted. This can’t be undone.',
      confirmText: 'Discard',
      destructive: true,
      onConfirm: () => {
        void store.getState().discard().then(() => router.replace('/'));
      },
    });

  const removeExercise = (e: DraftExercise) =>
    confirm({
      title: `Remove ${library.get(e.exerciseId)?.name ?? 'this exercise'}?`,
      message: 'Its sets in this workout are removed.',
      confirmText: 'Remove',
      destructive: true,
      onConfirm: () => store.getState().removeExercise(e.key),
    });

  const feel = (exercise: DraftExercise, how: 'easy' | 'good' | 'hard') => {
    setFelt((m) => ({ ...m, [exercise.key]: how }));
    const workingDone = exercise.sets.filter((x) => x.done && x.type !== 'warmup');
    const lastDone = workingDone.at(-1);
    if (lastDone) store.getState().updateSet(exercise.key, lastDone.key, { rpe: how === 'easy' ? 6 : how === 'good' ? 8 : 9.5 });
    if (how === 'good') {
      coachSay('target');
      return;
    }
    for (const x of exercise.sets) {
      if (x.done || x.type === 'warmup') continue;
      if (x.weightKg !== null && x.weightKg > 0) {
        store.getState().updateSet(exercise.key, x.key, { weightKg: adjustAfterFeel(x.weightKg, how, exercise.settings.weightStepKg) });
      } else if (x.reps !== null) {
        // Bodyweight or timed: change the reps (or time) instead.
        const delta = Math.max(1, Math.round(x.reps * 0.2));
        store.getState().updateSet(exercise.key, x.key, { reps: Math.max(1, how === 'easy' ? x.reps + delta : x.reps - delta) });
      }
    }
  };

  const upNext = draft.exercises.map((e, i) => ({ e, i })).filter(({ e, i }) => i > currentIndex && !isOpen(e, i));

  return (
    <Screen bottomBar={<RestTimer />}>
      <View style={styles.header}>
        <IconButton label="Back (the workout keeps running)" icon="back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
        <View style={{ flex: 1 }}>
          <Title size={24} numberOfLines={1}>
            {draft.name}
          </Title>
          <Txt size={13} color={colors.muted}>
            {now === null ? '…' : clock(now - draft.startedAt)}
          </Txt>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Finish workout"
          disabled={finishing}
          onPress={() => void finish()}
          style={({ pressed }) => [styles.finish, pressed ? { backgroundColor: colors.pressed } : null]}
        >
          <Label color={colors.ink} size={13} style={{ letterSpacing: 1.8 }}>
            {finishing ? 'Saving…' : 'Finish'}
          </Label>
        </Pressable>
      </View>

      <View style={{ gap: 6 }}>
        <View style={styles.between}>
          <Txt size={13} color={colors.muted}>
            {`Exercise ${Math.min(currentIndex + 1, draft.exercises.length)} of ${draft.exercises.length} · ${doneSets} of ${totalSets} sets`}
          </Txt>
          <Txt size={13} weight="bold">{`${totalSets > 0 ? Math.round((doneSets / totalSets) * 100) : 0}%`}</Txt>
        </View>
        <Bar fraction={totalSets > 0 ? doneSets / totalSets : 0} color={colors.ink} accessibilityLabel="Workout progress" />
      </View>

      {coachText ? (
        <View style={styles.coach} accessibilityLiveRegion="polite">
          <Label size={11} color={colors.onNightMuted}>
            Coach
          </Label>
          <Txt size={14} weight="bold" color={colors.onNight} style={{ flex: 1 }}>
            {coachText}
          </Txt>
        </View>
      ) : null}

      {draft.exercises.map((exercise, index) => {
        const info = library.get(exercise.exerciseId);
        const name = info?.name ?? exercise.exerciseId;
        if (!isOpen(exercise, index)) {
          if (index > currentIndex) return null; // listed under "Up next"
          const done = exercise.sets.filter((s) => s.done && s.type !== 'warmup');
          return (
            <Pressable
              key={exercise.key}
              accessibilityRole="button"
              accessibilityLabel={`${name}, done. Tap to open.`}
              onPress={() => toggleOpen(exercise, index)}
              style={({ pressed }) => [styles.folded, pressed ? { backgroundColor: colors.pressed } : null]}
            >
              <View style={styles.doneMark}>
                <Icon name="check" size={13} color={colors.paper} strokeWidth={3} />
              </View>
              <Txt size={15} weight="bold" style={{ flex: 1 }} numberOfLines={1}>
                {name}
              </Txt>
              <Txt size={13} color={colors.muted}>
                {done.length > 0 && done[0].weightKg !== null
                  ? `${done.length} × ${formatWeight(done[0].weightKg, units)}`
                  : `${exercise.sets.filter((s) => s.done).length} sets`}
              </Txt>
            </Pressable>
          );
        }

        const s = exercise.suggestion;
        const lastTop = exercise.lastSets.length > 0 ? Math.max(...exercise.lastSets.map((l) => l.weightKg)) : null;
        const lastReps = exercise.lastSets.filter((l) => l.weightKg === lastTop).map((l) => l.reps);
        const range = repRange(exercise.settings.repMin, exercise.settings.repMax);
        const metric = metricFor(info);
        const timed = metric !== 'reps';
        const firstOpen = exercise.sets.findIndex((x) => !x.done);
        let working = 0;
        let warmups = 0;
        return (
          <Card key={exercise.key} gap={10}>
            <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={index === currentIndex ? name : `${name}. Tap to fold.`}
                onPress={() => (index === currentIndex ? undefined : toggleOpen(exercise, index))}
                style={{ flex: 1 }}
              >
                <Title size={24}>{name.toUpperCase()}</Title>
                {info ? (
                  <Txt size={13} color={colors.muted}>
                    {describeExercise(info)}
                  </Txt>
                ) : null}
              </Pressable>
              <TextLink
                label={demo[exercise.key] ? 'Hide' : 'How to'}
                onPress={() => setDemo((m) => ({ ...m, [exercise.key]: !m[exercise.key] }))}
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={openMenu === exercise.key ? 'Close exercise options' : 'Exercise options'}
                onPress={() => setOpenMenu(openMenu === exercise.key ? null : exercise.key)}
                style={styles.more}
              >
                <Title size={20}>{openMenu === exercise.key ? '×' : '⋯'}</Title>
              </Pressable>
            </View>

            {openMenu === exercise.key ? (
              <View style={styles.menu}>
                <Button
                  label="Move up"
                  size="sm"
                  variant="secondary"
                  disabled={index === 0}
                  onPress={() => store.getState().moveExercise(exercise.key, -1)}
                />
                <Button
                  label="Move down"
                  size="sm"
                  variant="secondary"
                  disabled={index === draft.exercises.length - 1}
                  onPress={() => store.getState().moveExercise(exercise.key, 1)}
                />
                <Button
                  label="Swap"
                  size="sm"
                  variant="secondary"
                  onPress={() => {
                    setOpenMenu(null);
                    router.push({ pathname: '/swap', params: { key: exercise.key } });
                  }}
                />
                <Button label="Remove" size="sm" variant="secondary" onPress={() => removeExercise(exercise)} />
              </View>
            ) : null}

            {demo[exercise.key] && info ? (
              <View style={{ gap: 4 }}>
                <ExerciseMedia exercise={info} height={190} />
                <TextLink label="Full steps and photos" onPress={() => router.push({ pathname: '/exercises/[id]', params: { id: exercise.exerciseId } })} />
              </View>
            ) : null}

            <View style={styles.today}>
              <View style={[styles.between, { alignItems: 'baseline' }]}>
                <Title size={22} weight="semibold" style={{ flexShrink: 1 }}>
                  <Label>{'Today  '}</Label>
                  {timed ? `${range} ${metric}` : s.weightKg !== null ? `${formatWeight(s.weightKg, units)} × ${range}` : `${range} reps`}
                </Title>
                <Txt size={14} weight="bold">
                  {changeText({ kind: s.kind, weightKg: s.weightKg, lastWeightKg: lastTop, reps: s.reps }, units).replace(/ · aim \d+$/, '')}
                </Txt>
              </View>
              <Txt size={13} color={colors.muted}>
                {lastTop !== null ? `Last time ${setsText(lastTop, lastReps, units)}. ` : ''}
                {s.reason}
              </Txt>
              {(() => {
                if (info?.equipment !== 'barbell') return null;
                const next = exercise.sets.find((x) => !x.done && x.weightKg !== null && x.weightKg > 0);
                const text = next?.weightKg ? platesText(next.weightKg, units) : null;
                return text ? (
                  <Txt size={13} weight="bold">{`${next?.type === 'warmup' ? 'Warm-up' : 'Load'}: ${text}`}</Txt>
                ) : null;
              })()}
            </View>

            <View style={styles.tableHead}>
              <Label size={11} style={{ width: 30 }}>
                Set
              </Label>
              <Label size={11} style={{ flex: 1 }}>
                Last
              </Label>
              <Label size={11} style={{ width: 72, textAlign: 'center' }}>
                {timed ? '' : units}
              </Label>
              <Label size={11} style={{ width: 60, textAlign: 'center' }}>
                {timed ? metric : 'Reps'}
              </Label>
              <View style={{ width: 44 }} />
            </View>

            <View style={{ gap: 4 }}>
              {exercise.sets.map((set, setIndex) => {
                if (set.type === 'warmup') warmups += 1;
                else working += 1;
                const last = exercise.lastSets[working - 1];
                return (
                  <SetRow
                    key={set.key}
                    set={set}
                    label={String(working)}
                    name={set.type === 'warmup' ? `Warm-up ${warmups}` : `Set ${working}`}
                    last={set.type === 'warmup' || !last ? '—' : `${formatWeight(last.weightKg, units, false)} × ${last.reps}`}
                    units={units}
                    active={index === currentIndex && setIndex === firstOpen}
                    repHint={range}
                    metric={metric}
                    onChange={(patch) => store.getState().updateSet(exercise.key, set.key, patch)}
                    onToggle={() => {
                      const wasDone = set.done;
                      store.getState().toggleDone(exercise.key, set.key);
                      if (wasDone || set.reps === null || (!timed && set.weightKg === null)) return;
                      const left = openSets - 1;
                      if (left === 0) return;
                      if (left === 1) coachSay('last');
                      else if (set.suggestedReps !== null && set.reps >= set.suggestedReps && (set.suggestedWeightKg === null || (set.weightKg ?? 0) >= set.suggestedWeightKg - 0.001))
                        coachSay('target');
                      else coachSay('set');
                    }}
                    onRemove={() => store.getState().removeSet(exercise.key, set.key)}
                  />
                );
              })}
            </View>

            {(() => {
              const workingDone = exercise.sets.filter((x) => x.done && x.type !== 'warmup').length;
              const workingLeft = exercise.sets.filter((x) => !x.done && x.type !== 'warmup').length;
              if (workingDone === 0 || workingLeft === 0 || felt[exercise.key]) return null;
              return (
                <View style={{ gap: 6 }}>
                  <Label>{`How did set ${workingDone} feel?`}</Label>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                    <Chip label="Too easy" selected={false} onPress={() => feel(exercise, 'easy')} />
                    <Chip label="Just right" selected={false} onPress={() => feel(exercise, 'good')} />
                    <Chip label="Too hard" selected={false} onPress={() => feel(exercise, 'hard')} />
                  </View>
                </View>
              );
            })()}

            <View style={styles.between}>
              <TextLink label="+ Add set" onPress={() => store.getState().addSet(exercise.key)} />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Rest time ${exercise.restSeconds} seconds. Tap to change.`}
                onPress={() => {
                  const i = REST_CHOICES.indexOf(exercise.restSeconds);
                  store.getState().setRestSeconds(exercise.key, REST_CHOICES[(i + 1) % REST_CHOICES.length]);
                }}
                hitSlop={8}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44 }}
              >
                <Icon name="clock" size={16} />
                <Txt size={13} style={{ textDecorationLine: 'underline' }}>
                  {exercise.restSeconds > 0 ? `Rest ${clock(exercise.restSeconds * 1000)}` : 'No rest timer'}
                </Txt>
              </Pressable>
            </View>
          </Card>
        );
      })}

      {upNext.length > 0 ? (
        <View style={{ gap: 4 }}>
          <Label>Up next</Label>
          <View style={styles.upNext}>
            {upNext.map(({ e, i }, n) => {
              const name = library.get(e.exerciseId)?.name ?? e.exerciseId;
              const w = e.suggestion.weightKg;
              const up = w !== null && e.lastSets.length > 0 && w > Math.max(...e.lastSets.map((l) => l.weightKg)) + 0.001;
              return (
                <Pressable
                  key={e.key}
                  accessibilityRole="button"
                  accessibilityLabel={`${name}. Tap to open.`}
                  onPress={() => toggleOpen(e, i)}
                  style={({ pressed }) => [
                    styles.nextRow,
                    n < upNext.length - 1 ? { borderBottomWidth: 1, borderBottomColor: colors.hairline } : null,
                    pressed ? { backgroundColor: colors.pressed } : null,
                  ]}
                >
                  <Txt size={15} style={{ flex: 1 }} numberOfLines={1}>
                    {name}
                  </Txt>
                  <Txt size={14} color={colors.muted}>
                    {`${e.sets.filter((s) => s.type !== 'warmup').length} × ${repRange(e.settings.repMin, e.settings.repMax)}${w !== null ? ` · ${formatWeight(w, units)}` : ''}${up ? ' ↑' : ''}`}
                  </Txt>
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : null}

      <Button
        label="+ Add exercise"
        variant="secondary"
        onPress={() => router.push({ pathname: '/exercises', params: { pick: 'workout' } })}
      />

      <Field
        value={draft.notes}
        onChangeText={(t) => store.getState().setNotes(t)}
        placeholder="Notes for this workout (optional)"
        multiline
        style={{ minHeight: 70, textAlignVertical: 'top', paddingTop: 10 }}
        accessibilityLabel="Notes"
      />

      <Button label="Discard workout" variant="quiet" onPress={discard} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  coach: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.night, paddingHorizontal: 12, paddingVertical: 10 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 6, marginLeft: -10 },
  finish: { height: 36, paddingHorizontal: 12, justifyContent: 'center', borderWidth: LINE, borderColor: colors.ink },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  folded: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 48,
    paddingHorizontal: 14,
    borderWidth: LINE,
    borderColor: colors.ink,
    backgroundColor: colors.card,
  },
  doneMark: { width: 22, height: 22, borderRadius: 11, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' },
  more: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', marginTop: -6, marginRight: -8 },
  menu: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  today: { borderTopWidth: 1, borderBottomWidth: 1, borderColor: colors.hairline, paddingVertical: 8, gap: 2 },
  tableHead: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 4 },
  upNext: { borderWidth: LINE, borderColor: colors.ink, backgroundColor: colors.card },
  nextRow: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, paddingHorizontal: 14 },
});
