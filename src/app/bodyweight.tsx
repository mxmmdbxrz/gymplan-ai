/** Body weight log with a chart. */
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { useWindowDimensions, View } from 'react-native';

import { BackBar, Button, Card, Field, Header, Label, List, ListRow, Loading, Screen, Txt } from '@/components/ui';
import { confirm, notify } from '@/components/dialogs';
import { LineChart } from '@/components/LineChart';
import { addBodyWeight, deleteBodyWeight, getProfile, listBodyWeights } from '@/db/repo';
import type { BodyWeightEntry } from '@/db/types';
import type { Units } from '@/game/types';
import { displayToKg, formatWeight, kgToDisplay, parseNumberInput } from '@/game/units';
import { shortDate } from '@/state/derived';

export default function BodyWeightScreen() {
  const { width } = useWindowDimensions();
  const [entries, setEntries] = useState<BodyWeightEntry[] | null>(null);
  const [units, setUnits] = useState<Units>('kg');
  const [text, setText] = useState('');
  const [version, setVersion] = useState(0);
  const load = () => setVersion((v) => v + 1);

  useEffect(() => {
    let cancelled = false;
    void Promise.all([listBodyWeights(), getProfile()]).then(([list, profile]) => {
      if (cancelled) return;
      setEntries(list);
      if (profile) setUnits(profile.units);
    });
    return () => {
      cancelled = true;
    };
  }, [version]);

  if (!entries) return <Loading />;

  const add = async () => {
    const value = parseNumberInput(text);
    if (value === null || value < 20 || value > 700) {
      notify('Check the number', `Type your weight in ${units}, e.g. ${units === 'kg' ? '78.4' : '172'}.`);
      return;
    }
    await addBodyWeight(displayToKg(value, units));
    setText('');
    load();
  };

  return (
    <Screen>
      <BackBar onBack={() => router.back()} />
      <Header title="Body weight" subtitle="Log it now and then; the trend matters more than one day." />
      <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
        <Field
          value={text}
          onChangeText={setText}
          placeholder={`Today’s weight (${units})`}
          keyboardType="decimal-pad"
          style={{ flex: 1 }}
          accessibilityLabel={`Today's weight in ${units}`}
        />
        <Button label="Add" onPress={() => void add()} style={{ paddingHorizontal: 22 }} />
      </View>
      <Card gap={6}>
        <Label>Trend</Label>
        <LineChart
          points={entries.map((e) => ({ x: e.measuredAt, y: kgToDisplay(e.weightKg, units) }))}
          width={Math.min(width, 600) - 36 - 30}
          format={(v) => v.toFixed(1)}
          accessibilityLabel={`Body weight over ${entries.length} entries`}
        />
      </Card>
      {entries.length > 0 ? (
      <List>
      {[...entries].reverse().map((e, i, all) => (
        <ListRow
          last={i === all.length - 1}
          key={e.id}
          onPress={() =>
            confirm({
              title: 'Delete this entry?',
              message: `${formatWeight(e.weightKg, units)} on ${shortDate(e.measuredAt)}`,
              confirmText: 'Delete',
              destructive: true,
              onConfirm: async () => {
                await deleteBodyWeight(e.id);
                load();
              },
            })
          }
          accessibilityLabel={`${formatWeight(e.weightKg, units)}, ${shortDate(e.measuredAt)}. Tap to delete.`}
        >
          <Txt style={{ flex: 1 }}>{shortDate(e.measuredAt)}</Txt>
          <Txt weight="bold">{formatWeight(e.weightKg, units)}</Txt>
        </ListRow>
      ))}
      </List>
      ) : null}
    </Screen>
  );
}
