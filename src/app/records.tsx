/** Personal records per exercise: the set you lifted, and the estimate kept apart. */
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { colors } from '@/components/theme';
import { BackBar, Header, Label, List, ListRow, Loading, Screen, Title, Txt } from '@/components/ui';
import { formatWeight } from '@/game/units';
import { shortDate } from '@/state/derived';
import { useGameData } from '@/state/gameData';

export default function RecordsScreen() {
  const { data, error } = useGameData();
  if (!data) return <Loading error={error} />;
  const units = data.profile?.units ?? 'kg';
  const records = [...data.state.records.entries()]
    .filter(([, r]) => r.bestE1rmKg > 0)
    .sort((a, b) => b[1].bestE1rmAt - a[1].bestE1rmAt);

  return (
    <Screen>
      <BackBar onBack={() => router.back()} />
      <Header title="Records" subtitle="Best set = what you lifted. Est. max = a guess from that set." />
      {records.length === 0 ? (
        <Txt color={colors.muted}>No records yet. Lift with weight and they appear here.</Txt>
      ) : (
        <List>
          <View style={[styles.head]}>
            <Label size={11.5} style={{ flex: 1 }}>
              Lift
            </Label>
            <Label size={11.5} style={styles.best}>
              Best set
            </Label>
            <Label size={11.5} style={styles.est}>
              Est. max
            </Label>
          </View>
          {records.map(([exerciseId, r], i) => (
            <ListRow
              key={exerciseId}
              last={i === records.length - 1}
              onPress={() => router.push({ pathname: '/exercises/[id]', params: { id: exerciseId } })}
              accessibilityLabel={`${data.exerciseById.get(exerciseId)?.name}: best set ${formatWeight(r.bestSetKg, units)} times ${r.bestSetReps}, estimated max about ${formatWeight(r.bestE1rmKg, units)}`}
              style={{ gap: 8 }}
            >
              <View style={{ flex: 1 }}>
                <Txt size={15} numberOfLines={1}>
                  {data.exerciseById.get(exerciseId)?.name ?? exerciseId}
                </Txt>
                <Txt size={12} color={colors.muted}>
                  {`${shortDate(r.bestE1rmAt)} · heaviest ${formatWeight(r.heaviestKg, units)} × ${r.heaviestReps} · ${r.sessions} sessions`}
                </Txt>
              </View>
              <Title size={17} weight="semibold" style={styles.best}>
                {`${formatWeight(r.bestSetKg, units)} × ${r.bestSetReps}`}
              </Title>
              <Txt size={13} color={colors.muted} style={styles.est}>
                {`~${formatWeight(r.bestE1rmKg, units)}`}
              </Txt>
            </ListRow>
          ))}
        </List>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 14,
    paddingTop: 8,
    paddingBottom: 6,
    borderBottomWidth: 1,
    borderBottomColor: colors.hairline,
  },
  best: { width: 100, textAlign: 'right' },
  est: { width: 66, textAlign: 'right' },
});
