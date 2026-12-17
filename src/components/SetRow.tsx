/**
 * One set row in the workout screen: type · last time · weight · reps · done.
 * The next set to do is outlined, and its check box is the screen's red action.
 */
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import type { DraftSet } from '@/db/types';
import type { SetType, Units } from '@/game/types';
import { displayToKg, formatNumber, kgToDisplay, parseNumberInput, roundToStep } from '@/game/units';
import type { SetMetric } from '@/library/exercises';

import { confirm } from './dialogs';
import { Icon } from './icons';
import { colors, fonts, LINE } from './theme';
import { Title, Txt } from './ui';

const NEXT_TYPE: Record<SetType, SetType> = { normal: 'warmup', warmup: 'drop', drop: 'failure', failure: 'normal' };
const TYPE_NAME: Record<SetType, string> = { normal: 'working set', warmup: 'warm-up', drop: 'drop set', failure: 'to failure' };

function toText(kg: number | null, units: Units): string {
  if (kg === null) return '';
  return formatNumber(units === 'kg' ? kg : roundToStep(kgToDisplay(kg, units), 0.5));
}

export function SetRow({
  set,
  label,
  name,
  last,
  units,
  active = false,
  repHint,
  metric = 'reps',
  onChange,
  onToggle,
  onRemove,
}: {
  set: DraftSet;
  /** "1", "2"… for working sets */
  label: string;
  /** spoken name, e.g. "Set 2" or "Warm-up 1" */
  name: string;
  last: string;
  units: Units;
  /** the next set to do */
  active?: boolean;
  /** placeholder for empty reps, e.g. "6–8" */
  repHint?: string;
  /** reps, or minutes / seconds for cardio and holds (no weight) */
  metric?: SetMetric;
  onChange: (patch: Partial<DraftSet>) => void;
  onToggle: () => void;
  onRemove: () => void;
}) {
  const [weightText, setWeightText] = useState(toText(set.weightKg, units));
  const [repsText, setRepsText] = useState(set.reps === null ? '' : String(set.reps));
  const editing = useRef(false);

  // Follow outside changes (e.g. a new set copied from the last one) when not typing.
  useEffect(() => {
    if (!editing.current) setWeightText(toText(set.weightKg, units));
  }, [set.weightKg, units]);
  useEffect(() => {
    if (!editing.current) setRepsText(set.reps === null ? '' : String(set.reps));
  }, [set.reps]);

  const typeLabel = set.type === 'warmup' ? 'W' : set.type === 'drop' ? 'D' : set.type === 'failure' ? 'F' : label;
  const timed = metric !== 'reps';
  const canComplete = set.reps !== null && (timed || set.weightKg !== null);
  const warm = set.type === 'warmup';
  const textColor = warm ? colors.faint : colors.ink;

  return (
    <View style={[styles.row, set.done ? (warm ? null : styles.rowDone) : active ? styles.rowActive : null]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${name}, ${TYPE_NAME[set.type]}. Tap to change type, hold to delete.`}
        onPress={() => onChange({ type: NEXT_TYPE[set.type] })}
        onLongPress={() => confirm({ title: 'Delete this set?', confirmText: 'Delete', destructive: true, onConfirm: onRemove })}
        style={styles.typeCell}
      >
        <Title size={18} weight="semibold" color={set.type === 'normal' ? colors.ink : warm ? colors.faint : colors.red}>
          {typeLabel}
        </Title>
      </Pressable>
      <Txt size={14} color={warm ? colors.faint : colors.muted} style={styles.lastCell} numberOfLines={1}>
        {last}
      </Txt>
      {timed ? (
        <View style={{ width: 72, alignItems: 'center' }}>
          <Txt size={15} color={colors.faint}>
            —
          </Txt>
        </View>
      ) : (
      <TextInput
        accessibilityLabel={`${name} weight in ${units}`}
        value={weightText}
        placeholder={units}
        placeholderTextColor={colors.faint}
        keyboardType="decimal-pad"
        selectTextOnFocus
        onFocus={() => (editing.current = true)}
        onBlur={() => {
          editing.current = false;
          setWeightText(toText(set.weightKg, units));
        }}
        onChangeText={(text) => {
          setWeightText(text);
          const value = parseNumberInput(text);
          onChange({ weightKg: text.trim() === '' ? null : value === null ? set.weightKg : displayToKg(value, units) });
        }}
        style={[styles.input, { width: 72, color: textColor }, set.done ? styles.inputDone : null]}
      />
      )}
      <TextInput
        accessibilityLabel={timed ? `${name} ${metric === 'min' ? 'minutes' : 'seconds'}` : `${name} reps`}
        value={repsText}
        placeholder={repHint ?? (timed ? metric : 'reps')}
        placeholderTextColor={colors.faint}
        keyboardType="number-pad"
        selectTextOnFocus
        onFocus={() => (editing.current = true)}
        onBlur={() => {
          editing.current = false;
          setRepsText(set.reps === null ? '' : String(set.reps));
        }}
        onChangeText={(text) => {
          setRepsText(text);
          const value = parseNumberInput(text);
          const reps = text.trim() === '' ? null : value === null ? set.reps : Math.round(value);
          // Timed sets have no weight; store 0 so the set can be ticked.
          onChange(timed && set.weightKg === null ? { reps, weightKg: 0 } : { reps });
        }}
        style={[styles.input, { width: 60, color: textColor }, set.done ? styles.inputDone : null]}
      />
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: set.done, disabled: !canComplete }}
        accessibilityLabel={`Complete ${name.toLowerCase()}`}
        onPress={onToggle}
        hitSlop={4}
        style={[
          styles.check,
          set.done
            ? { backgroundColor: warm ? colors.track : colors.ink, borderWidth: 0 }
            : active
              ? { borderColor: colors.red, borderWidth: 2.5 }
              : null,
          !canComplete ? { opacity: 0.4 } : null,
        ]}
      >
        {set.done ? <Icon name="check" size={18} color={warm ? colors.muted : colors.paper} strokeWidth={3} /> : null}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 48, paddingHorizontal: 4 },
  rowDone: { backgroundColor: colors.pressed },
  rowActive: { borderWidth: 2, borderColor: colors.ink, backgroundColor: colors.white, minHeight: 52 },
  typeCell: { width: 30, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  lastCell: { flex: 1 },
  input: {
    height: 40,
    borderWidth: LINE,
    borderColor: colors.ink,
    backgroundColor: colors.white,
    fontFamily: fonts.bold,
    fontSize: 17,
    color: colors.ink,
    textAlign: 'center',
    paddingVertical: 0,
  },
  inputDone: { borderColor: 'transparent', backgroundColor: 'transparent' },
  check: {
    width: 44,
    height: 44,
    borderWidth: LINE,
    borderColor: colors.ink,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
