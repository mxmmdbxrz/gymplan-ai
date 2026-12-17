/**
 * Exercise library: search, filter by muscle and equipment.
 * With `pick=workout` or `pick=routine`, tapping an exercise adds it and goes back.
 */
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { FlatList, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BackBar, Chip, Field, Header, ListRow, TextLink, Title, Txt } from '@/components/ui';
import { Icon } from '@/components/icons';
import { colors } from '@/components/theme';
import { getExercises } from '@/db/repo';
import { describeExercise, EQUIPMENT_FILTERS, matchesSearch, MUSCLE_LABELS, type LibraryExercise } from '@/library/exercises';
import { MUSCLE_GROUPS, type MuscleGroup } from '@/library/muscles';
import { useActiveWorkout } from '@/state/activeWorkout';
import { useDataVersion } from '@/state/gameData';
import { useRoutineDraft } from '@/state/routineDraft';

export default function ExerciseLibraryScreen() {
  const params = useLocalSearchParams<{ pick?: string; muscle?: string }>();
  const pick = params.pick === 'workout' || params.pick === 'routine' ? params.pick : null;
  const version = useDataVersion((s) => s.version);
  const [all, setAll] = useState<LibraryExercise[]>([]);
  const [query, setQuery] = useState('');
  const [muscle, setMuscle] = useState<MuscleGroup | null>(
    MUSCLE_GROUPS.includes(params.muscle as MuscleGroup) ? (params.muscle as MuscleGroup) : null,
  );
  const [equipment, setEquipment] = useState<string | null>(null);
  const [showStretches, setShowStretches] = useState(false);

  useEffect(() => {
    void getExercises().then((e) => setAll(e.list));
  }, [version]);

  const results = useMemo(
    () =>
      all.filter(
        (e) =>
          (showStretches || e.category !== 'stretching') &&
          (!muscle || e.primary.includes(muscle)) &&
          (!equipment || (equipment === 'other' ? !e.equipment || e.equipment === 'other' : e.equipment === equipment)) &&
          (!query.trim() || matchesSearch(e, query)),
      ),
    [all, muscle, equipment, query, showStretches],
  );

  const choose = (exercise: LibraryExercise) => {
    if (pick === 'workout') {
      void useActiveWorkout.getState().addExercise(exercise.id);
      router.back();
    } else if (pick === 'routine') {
      useRoutineDraft.getState().addExercise(exercise.id, exercise);
      router.back();
    } else {
      router.push({ pathname: '/exercises/[id]', params: { id: exercise.id } });
    }
  };

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <View style={styles.top}>
        <BackBar onBack={() => router.back()} right={<TextLink label="+ Your own" onPress={() => router.push('/exercises/new')} />} />
        <Header title={pick ? 'Add exercise' : 'Exercises'} subtitle={`${results.length} of ${all.length}`} />
        <Field value={query} onChangeText={setQuery} placeholder="Search, e.g. bench press" accessibilityLabel="Search exercises" autoCorrect={false} />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          <Chip label="All muscles" selected={muscle === null} onPress={() => setMuscle(null)} />
          {MUSCLE_GROUPS.map((m) => (
            <Chip key={m} label={MUSCLE_LABELS[m]} selected={muscle === m} onPress={() => setMuscle(muscle === m ? null : m)} />
          ))}
        </ScrollView>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          <Chip label="Any equipment" selected={equipment === null} onPress={() => setEquipment(null)} />
          {EQUIPMENT_FILTERS.map((f) => (
            <Chip
              key={f.key}
              label={f.label}
              selected={equipment === f.key}
              onPress={() => setEquipment(equipment === f.key ? null : f.key)}
            />
          ))}
          <Chip label="Stretches" selected={showStretches} onPress={() => setShowStretches(!showStretches)} />
        </ScrollView>
      </View>
      <FlatList
        data={results}
        keyExtractor={(e) => e.id}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        initialNumToRender={20}
        ListEmptyComponent={
          <View style={{ padding: 20, alignItems: 'center', gap: 8 }}>
            <Title size={22}>Nothing found</Title>
            <Txt color={colors.muted}>Try another word, or create your own exercise.</Txt>
          </View>
        }
        renderItem={({ item }) => (
          <ListRow boxed onPress={() => choose(item)} accessibilityLabel={pick ? `Add ${item.name}` : item.name}>
            <View style={{ flex: 1 }}>
              <Txt size={15} weight="bold" numberOfLines={1}>
                {item.name}
              </Txt>
              <Txt size={12} color={colors.muted} numberOfLines={1}>
                {item.custom ? 'Your exercise · ' : ''}
                {describeExercise(item)}
              </Txt>
            </View>
            {pick ? <Icon name="plus" size={22} /> : <Icon name="chevron" size={18} strokeWidth={2} />}
          </ListRow>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  top: { paddingHorizontal: 18, paddingTop: 12, gap: 10 },
  chips: { gap: 8, paddingRight: 18 },
  list: { paddingHorizontal: 18, paddingTop: 12, paddingBottom: 40, gap: 8 },
});
