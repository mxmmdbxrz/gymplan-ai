/**
 * Month calendar: workout days are filled in, the current streak is shaded,
 * today has a thick outline. Arrows move between months.
 */
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { dayNumber } from '@/game/streak';

import { Icon } from './icons';
import { colors, LINE } from './theme';
import { Label, Title, Txt } from './ui';

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

export function Calendar({
  workoutDays,
  streakStart,
  now,
}: {
  /** day numbers with a workout */
  workoutDays: Set<number>;
  /** day number the current streak started, or null */
  streakStart: number | null;
  now: number;
}) {
  const today = new Date(now);
  const [offset, setOffset] = useState(0);
  const first = new Date(today.getFullYear(), today.getMonth() + offset, 1);
  const daysInMonth = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const lead = (first.getDay() + 6) % 7; // Monday first
  const todayNumber = dayNumber(now);
  const cells: (number | null)[] = [...Array<null>(lead).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];
  while (cells.length % 7 !== 0) cells.push(null);
  const monthName = first.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  const count = Array.from({ length: daysInMonth }, (_, i) => dayNumber(new Date(first.getFullYear(), first.getMonth(), i + 1, 12).getTime())).filter(
    (n) => workoutDays.has(n),
  ).length;

  const rows: (number | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) rows.push(cells.slice(i, i + 7));

  return (
    <View style={{ gap: 8 }}>
      <View style={styles.head}>
        <Pressable accessibilityRole="button" accessibilityLabel="Previous month" onPress={() => setOffset(offset - 1)} style={styles.arrow} hitSlop={6}>
          <Icon name="back" size={18} />
        </Pressable>
        <Title size={18} weight="semibold">
          {monthName.toUpperCase()}
        </Title>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Next month"
          disabled={offset >= 0}
          onPress={() => setOffset(Math.min(0, offset + 1))}
          style={[styles.arrow, offset >= 0 ? { opacity: 0.25 } : null]}
          hitSlop={6}
        >
          <Icon name="chevron" size={18} />
        </Pressable>
      </View>
      <View style={styles.row}>
        {WEEKDAYS.map((d, i) => (
          <View key={`${d}${i}`} style={styles.cell}>
            <Label size={11}>{d}</Label>
          </View>
        ))}
      </View>
      {rows.map((row, r) => (
        <View key={r} style={styles.row}>
          {row.map((day, c) => {
            if (day === null) return <View key={c} style={styles.cell} />;
            const n = dayNumber(new Date(first.getFullYear(), first.getMonth(), day, 12).getTime());
            const trained = workoutDays.has(n);
            const inStreak = streakStart !== null && n >= streakStart && n <= todayNumber;
            const isToday = n === todayNumber;
            return (
              <View
                key={c}
                accessible
                accessibilityLabel={`${day}${trained ? ', workout' : ''}${isToday ? ', today' : ''}`}
                style={[styles.cell, inStreak && !trained ? { backgroundColor: '#F3E6BF' } : null]}
              >
                <View
                  style={[
                    styles.day,
                    trained ? { backgroundColor: colors.ink } : null,
                    isToday ? { borderWidth: 2, borderColor: colors.red } : null,
                  ]}
                >
                  <Txt size={13} weight={trained || isToday ? 'bold' : 'semibold'} color={trained ? colors.paper : n > todayNumber ? colors.faint : colors.ink}>
                    {String(day)}
                  </Txt>
                </View>
              </View>
            );
          })}
        </View>
      ))}
      <Txt size={12} color={colors.muted}>{`${count} ${count === 1 ? 'workout' : 'workouts'} this month · shaded days are your current streak`}</Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  arrow: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center', borderWidth: LINE, borderColor: colors.ink, backgroundColor: colors.card },
  row: { flexDirection: 'row' },
  cell: { flex: 1, height: 40, alignItems: 'center', justifyContent: 'center' },
  day: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
});
