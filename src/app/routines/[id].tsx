/** Create or edit a routine. `id` is "new" for a new one. */
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { BackBar, Button, Card, Field, Header, Loading, Screen, Title, Txt } from '@/components/ui';
import { confirm, notify } from '@/components/dialogs';
import { Stepper } from '@/components/forms';
import { Icon } from '@/components/icons';
import { colors } from '@/components/theme';
import { deleteRoutine, getExercises, getRoutine, saveRoutine } from '@/db/repo';
import type { LibraryExercise } from '@/library/exercises';
import { clock } from '@/state/derived';
import { bumpData } from '@/state/gameData';
import { startRoutine } from '@/state/missions';
import { useRoutineDraft } from '@/state/routineDraft';

export default function RoutineEditorScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const isNew = id === 'new';
  const draft = useRoutineDraft();
  const [library, setLibrary] = useState<Map<string, LibraryExercise> | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    void (async () => {
      const { byId } = await getExercises();
      setLibrary(byId);
      useRoutineDraft.getState().load(isNew ? null : await getRoutine(id));
      setLoaded(true);
    })();
  }, [id, isNew]);

  if (!loaded || !library) return <Loading />;

  const save = async (): Promise<string | null> => {
    if (!draft.name.trim()) {
      notify('Name missing', 'Give your routine a name, like "Arm Day".');
      return null;
    }
    if (draft.exercises.length === 0) {
      notify('No exercises', 'Add at least one exercise.');
      return null;
    }
    const savedId = await saveRoutine(
      {
        id: draft.routineId ?? undefined,
        name: draft.name,
        exercises: draft.exercises.map((e) => ({
          exerciseId: e.exerciseId,
          targetSets: e.targetSets,
          repMin: e.repMin,
          repMax: Math.max(e.repMax, e.repMin),
          restSeconds: e.restSeconds,
          weightStepKg: e.weightStepKg,
        })),
      },
      draft.isCampaign,
    );
    bumpData();
    return savedId;
  };

  const remove = () =>
    confirm({
      title: 'Delete this routine?',
      message: draft.isCampaign ? 'It leaves your campaign. Your workout history stays.' : 'Your workout history stays.',
      confirmText: 'Delete',
      destructive: true,
      onConfirm: async () => {
        if (draft.routineId) await deleteRoutine(draft.routineId);
        bumpData();
        router.back();
      },
    });

  return (
    <Screen
      footer={
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Button
            label="Save"
            size="lg"
            variant="secondary"
            onPress={async () => {
              if (await save()) router.back();
            }}
            style={{ flex: 1 }}
          />
          <Button
            label="Save & start"
            size="lg"
            onPress={async () => {
              const savedId = await save();
              if (!savedId) return;
              const routine = await getRoutine(savedId);
              router.back();
              if (routine) startRoutine(routine);
            }}
            style={{ flex: 1 }}
          />
        </View>
      }
    >
      <BackBar onBack={() => router.back()} />
      <Header title={isNew ? 'New routine' : 'Edit routine'} subtitle={draft.isCampaign ? 'Campaign mission' : undefined} />
      <Field value={draft.name} onChangeText={draft.setName} placeholder="Routine name, e.g. Arm Day" maxLength={40} accessibilityLabel="Routine name" />

      {draft.exercises.map((e, index) => {
        const info = library.get(e.exerciseId);
        return (
          <Card key={e.key} padding={12} gap={2}>
            <View style={styles.titleRow}>
              <Title size={19} weight="semibold" style={{ flex: 1 }} numberOfLines={2}>
                {info?.name ?? e.exerciseId}
              </Title>
              <Pressable accessibilityRole="button" accessibilityLabel="Move up" onPress={() => draft.move(e.key, -1)} disabled={index === 0} style={styles.small}>
                <Icon name="up" size={20} color={index === 0 ? colors.hairline : colors.ink} />
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Move down"
                onPress={() => draft.move(e.key, 1)}
                disabled={index === draft.exercises.length - 1}
                style={styles.small}
              >
                <Icon name="down" size={20} color={index === draft.exercises.length - 1 ? colors.hairline : colors.ink} />
              </Pressable>
              <Pressable accessibilityRole="button" accessibilityLabel="Remove exercise" onPress={() => draft.remove(e.key)} style={styles.small}>
                <Icon name="close" size={20} />
              </Pressable>
            </View>
            <View style={styles.settingRow}>
              <Txt weight="bold">Sets</Txt>
              <Stepper label="sets" value={e.targetSets} min={1} max={10} onChange={(v) => draft.update(e.key, { targetSets: v })} />
            </View>
            <View style={styles.settingRow}>
              <Txt weight="bold">Reps</Txt>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <Stepper label="lowest reps" value={e.repMin} min={1} max={30} onChange={(v) => draft.update(e.key, { repMin: v, repMax: Math.max(v, e.repMax) })} />
                <Txt weight="bold">–</Txt>
                <Stepper label="highest reps" value={e.repMax} min={e.repMin} max={40} onChange={(v) => draft.update(e.key, { repMax: v })} />
              </View>
            </View>
            <View style={styles.settingRow}>
              <Txt weight="bold">Rest</Txt>
              <Stepper
                label="rest"
                value={e.restSeconds}
                min={0}
                max={600}
                step={15}
                format={(v) => clock(v * 1000)}
                onChange={(v) => draft.update(e.key, { restSeconds: v })}
              />
            </View>
          </Card>
        );
      })}

      <Button
        label="+ Add exercise"
        variant="secondary"
        onPress={() => router.push({ pathname: '/exercises', params: { pick: 'routine' } })}
      />

      {!isNew ? (
        <Button label="Delete routine" variant="quiet" onPress={remove} />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  small: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  settingRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 44 },
});
