/** Create your own exercise. */
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { BackBar, Button, Chip, Field, Header, Screen, Txt } from '@/components/ui';
import { notify } from '@/components/dialogs';
import { ChipChoice, Question } from '@/components/forms';
import { colors } from '@/components/theme';
import { createCustomExercise } from '@/db/repo';
import { EQUIPMENT_FILTERS, MUSCLE_LABELS } from '@/library/exercises';
import { MUSCLE_GROUPS, type MuscleGroup } from '@/library/muscles';
import { bumpData } from '@/state/gameData';

type Mechanic = 'compound' | 'isolation';

const MECHANICS: { value: Mechanic; label: string }[] = [
  { value: 'compound', label: 'Many joints (squat, press, row)' },
  { value: 'isolation', label: 'One joint (curl, raise)' },
];

function toggle(list: MuscleGroup[], m: MuscleGroup): MuscleGroup[] {
  return list.includes(m) ? list.filter((x) => x !== m) : [...list, m];
}

export default function NewExerciseScreen() {
  const [name, setName] = useState('');
  const [equipment, setEquipment] = useState<string>('barbell');
  const [mechanic, setMechanic] = useState<Mechanic>('compound');
  const [primary, setPrimary] = useState<MuscleGroup[]>([]);
  const [secondary, setSecondary] = useState<MuscleGroup[]>([]);
  const [instructions, setInstructions] = useState('');
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!name.trim()) {
      notify('Name missing', 'Give your exercise a name.');
      return;
    }
    if (primary.length === 0) {
      notify('Main muscle missing', 'Pick at least one main muscle.');
      return;
    }
    setSaving(true);
    await createCustomExercise({ name, equipment, mechanic, primary, secondary, instructions });
    bumpData();
    router.back();
  };

  return (
    <Screen footer={<Button label="Save exercise" size="lg" onPress={() => void save()} disabled={saving} />}>
      <BackBar onBack={() => router.back()} />
      <Header title="New exercise" />
      <Question title="Name">
        <Field value={name} onChangeText={setName} placeholder="e.g. Landmine Press" maxLength={60} accessibilityLabel="Exercise name" />
      </Question>
      <Question title="Equipment">
        <ChipChoice options={EQUIPMENT_FILTERS.map((f) => ({ value: f.key, label: f.label }))} value={equipment} onChange={setEquipment} />
      </Question>
      <Question title="Type">
        <ChipChoice options={MECHANICS} value={mechanic} onChange={setMechanic} />
      </Question>
      <Question title="Main muscles">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {MUSCLE_GROUPS.map((m) => (
            <Chip key={m} label={MUSCLE_LABELS[m]} selected={primary.includes(m)} onPress={() => setPrimary(toggle(primary, m))} />
          ))}
        </View>
      </Question>
      <Question title="Helper muscles">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {MUSCLE_GROUPS.filter((m) => !primary.includes(m)).map((m) => (
            <Chip
              key={m}
              label={MUSCLE_LABELS[m]}
              selected={secondary.includes(m)}
              onPress={() => setSecondary(toggle(secondary, m))}
            />
          ))}
        </View>
      </Question>
      <Question title="How to (optional)">
        <Field
          value={instructions}
          onChangeText={setInstructions}
          placeholder="One step per line"
          multiline
          style={{ minHeight: 90, textAlignVertical: 'top', paddingTop: 10 }}
          accessibilityLabel="Instructions"
        />
        <Txt size={12} color={colors.muted}>
          Each line becomes one numbered step.
        </Txt>
      </Question>
    </Screen>
  );
}
