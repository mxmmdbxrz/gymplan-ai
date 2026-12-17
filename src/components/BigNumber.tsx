/** A big number you can type or nudge with − / + (age, height, body weight). */
import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { formatNumber, parseNumberInput } from '@/game/units';

import { colors, fonts, LINE } from './theme';
import { Label, Title, Txt } from './ui';

export function BigNumber({
  value,
  onChange,
  unit,
  min,
  max,
  step = 1,
  hint,
  label,
}: {
  value: number;
  onChange: (value: number) => void;
  unit: string;
  min: number;
  max: number;
  step?: number;
  /** small line under the number, e.g. 5′ 11″ */
  hint?: string;
  label: string;
}) {
  const [text, setText] = useState(formatNumber(value));
  const [editing, setEditing] = useState(false);
  const shown = editing ? text : formatNumber(value);
  const clamp = (v: number) => Math.min(max, Math.max(min, Math.round(v * 10) / 10));
  const nudge = (delta: number) => {
    const next = clamp(value + delta);
    onChange(next);
    setText(formatNumber(next));
  };
  return (
    <View style={{ alignItems: 'center', gap: 6 }}>
      <View style={styles.row}>
        <Pressable accessibilityRole="button" accessibilityLabel={`Less ${label}`} onPress={() => nudge(-step)} style={styles.button}>
          <Title size={30} weight="semibold">
            −
          </Title>
        </Pressable>
        <View style={{ alignItems: 'center' }}>
          <TextInput
            accessibilityLabel={`${label} in ${unit}`}
            value={shown}
            keyboardType="decimal-pad"
            selectTextOnFocus
            onFocus={() => {
              setText(formatNumber(value));
              setEditing(true);
            }}
            onBlur={() => setEditing(false)}
            onChangeText={(t) => {
              setText(t);
              const v = parseNumberInput(t);
              if (v !== null && v >= min && v <= max) onChange(v);
            }}
            style={styles.input}
          />
          <Label>{unit}</Label>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={`More ${label}`} onPress={() => nudge(step)} style={styles.button}>
          <Title size={30} weight="semibold">
            +
          </Title>
        </Pressable>
      </View>
      {hint ? (
        <Txt size={14} color={colors.muted}>
          {hint}
        </Txt>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 18 },
  button: {
    width: 56,
    height: 56,
    borderWidth: LINE,
    borderColor: colors.ink,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    minWidth: 130,
    fontFamily: fonts.title,
    fontSize: 56,
    color: colors.ink,
    textAlign: 'center',
    paddingVertical: 0,
    borderBottomWidth: 2,
    borderBottomColor: colors.ink,
  },
});
