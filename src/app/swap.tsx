/** Swap an exercise during a workout (machine busy, or it hurts): similar moves for the same muscle. */
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { confirm } from '@/components/dialogs';
import { Icon } from '@/components/icons';
import { colors } from '@/components/theme';
import { BackBar, Header, List, ListRow, Loading, Screen, Txt } from '@/components/ui';
import { getExercises } from '@/db/repo';
import { alternativesFor } from '@/game/gymHelpers';
import { describeExercise, type LibraryExercise } from '@/library/exercises';
import { useActiveWorkout } from '@/state/activeWorkout';

export default function SwapScreen() {
  const { key } = useLocalSearchParams<{ key: string }>();
  const draft = useActiveWorkout((s) => s.draft);
  const [library, setLibrary] = useState<LibraryExercise[] | null>(null);
  useEffect(() => {
    void getExercises().then((e) => setLibrary(e.list));
  }, []);

  const current = draft?.exercises.find((e) => e.key === key);
  if (!library || !current) return <Loading error={!draft ? 'No workout running' : null} />;
  const exercise = library.find((e) => e.id === current.exerciseId);
  if (!exercise) return <Loading error="Exercise not found" />;
  const options = alternativesFor(exercise, library, 10);
  const doneSets = current.sets.filter((s) => s.done).length;

  const pick = (choice: LibraryExercise) => {
    const go = () => {
      void useActiveWorkout
        .getState()
        .swapExercise(current.key, choice.id)
        .then(() => (router.canGoBack() ? router.back() : router.replace('/mission')));
    };
    if (doneSets > 0) {
      confirm({
        title: `Swap to ${choice.name}?`,
        message: `The ${doneSets} ${doneSets === 1 ? 'set' : 'sets'} you ticked for ${exercise.name} are removed from this workout.`,
        confirmText: 'Swap',
        onConfirm: go,
      });
    } else go();
  };

  return (
    <Screen>
      <BackBar onBack={() => router.back()} />
      <Header eyebrow="Swap exercise" title={exercise.name} subtitle="Machine busy or something hurts? These train the same muscles in a similar way." />
      {options.length === 0 ? (
        <Txt color={colors.muted}>No close match. Remove it and add any exercise from the library instead.</Txt>
      ) : (
        <List>
          {options.map((o, i) => (
            <ListRow key={o.id} last={i === options.length - 1} onPress={() => pick(o)} accessibilityLabel={`Swap to ${o.name}`}>
              <View style={{ flex: 1, paddingVertical: 4 }}>
                <Txt size={15} weight="bold">
                  {o.name}
                </Txt>
                <Txt size={12} color={colors.muted}>
                  {describeExercise(o)}
                </Txt>
              </View>
              <Icon name="chevron" size={18} strokeWidth={2} />
            </ListRow>
          ))}
        </List>
      )}
    </Screen>
  );
}
