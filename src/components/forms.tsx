/** Choice controls for questionnaires and settings. */
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from './icons';
import { colors, LINE } from './theme';
import { Chip, Label, Title, Txt } from './ui';

export interface Option<T extends string | number> {
  value: T;
  label: string;
  detail?: string;
}

/** Vertical list of big selectable cards. */
export function OptionList<T extends string | number>({
  options,
  value,
  onChange,
}: {
  options: Option<T>[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <View style={{ gap: 8 }} accessibilityRole="radiogroup">
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <Pressable
            key={String(o.value)}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            onPress={() => onChange(o.value)}
            style={[styles.card, selected ? styles.cardSelected : null]}
          >
            <View style={{ flex: 1 }}>
              <Txt size={15} weight="bold">
                {o.label}
              </Txt>
              {o.detail ? (
                <Txt size={13} color={colors.muted}>
                  {o.detail}
                </Txt>
              ) : null}
            </View>
            <View style={[styles.radio, selected ? { backgroundColor: colors.ink } : null]}>
              {selected ? <Icon name="check" size={14} color={colors.paper} strokeWidth={3} /> : null}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

/** A row of chips where one is selected. */
export function ChipChoice<T extends string | number>({
  options,
  value,
  onChange,
}: {
  options: Option<T>[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <View style={styles.chips} accessibilityRole="radiogroup">
      {options.map((o) => (
        <Chip key={String(o.value)} label={o.label} selected={o.value === value} onPress={() => onChange(o.value)} />
      ))}
    </View>
  );
}

/** "−  8  +" number control. */
export function Stepper({
  label,
  value,
  onChange,
  min = 0,
  max = 999,
  step = 1,
  format = (v: number) => String(v),
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  format?: (value: number) => string;
}) {
  const change = (delta: number) => {
    const next = Math.round((value + delta) * 100) / 100;
    if (next >= min && next <= max) onChange(next);
  };
  return (
    <View style={styles.stepper} accessibilityLabel={`${label}: ${format(value)}`}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Less ${label}`}
        onPress={() => change(-step)}
        style={styles.stepButton}
        hitSlop={4}
      >
        <Title size={20} weight="semibold">
          −
        </Title>
      </Pressable>
      <View style={{ minWidth: 44, alignItems: 'center' }}>
        <Txt size={16} weight="bold">
          {format(value)}
        </Txt>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`More ${label}`}
        onPress={() => change(step)}
        style={styles.stepButton}
        hitSlop={4}
      >
        <Title size={20} weight="semibold">
          +
        </Title>
      </Pressable>
    </View>
  );
}

/** Chips where any number can be selected. */
export function MultiChoice<T extends string>({
  options,
  value,
  onChange,
}: {
  options: Option<T>[];
  value: T[];
  onChange: (value: T[]) => void;
}) {
  return (
    <View style={styles.chips}>
      {options.map((o) => {
        const selected = value.includes(o.value);
        return (
          <Chip
            key={o.value}
            label={o.label}
            selected={selected}
            onPress={() => onChange(selected ? value.filter((v) => v !== o.value) : [...value, o.value])}
          />
        );
      })}
    </View>
  );
}

/** Round colour swatches; the selected one gets a thick ring. */
export function Swatches<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string; color: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <View style={styles.chips} accessibilityRole="radiogroup">
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="radio"
            accessibilityLabel={o.label}
            accessibilityState={{ checked: selected }}
            onPress={() => onChange(o.value)}
            style={[styles.swatchRing, selected ? { borderColor: colors.ink, borderWidth: 3 } : null]}
          >
            <View style={[styles.swatch, { backgroundColor: o.color }]} />
          </Pressable>
        );
      })}
    </View>
  );
}

export function Question({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: 8 }}>
      <Label>{title}</Label>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  swatchRing: { width: 46, height: 46, borderRadius: 23, borderWidth: LINE, borderColor: colors.hairline, alignItems: 'center', justifyContent: 'center' },
  swatch: { width: 34, height: 34, borderRadius: 17, borderWidth: 1, borderColor: colors.ink },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    minHeight: 56,
    backgroundColor: colors.card,
    borderWidth: LINE,
    borderColor: colors.ink,
  },
  cardSelected: { backgroundColor: colors.white, borderWidth: 2.5, padding: 11 },
  radio: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: LINE,
    borderColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.white,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  stepButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: LINE,
    borderColor: colors.ink,
    backgroundColor: colors.card,
  },
});
