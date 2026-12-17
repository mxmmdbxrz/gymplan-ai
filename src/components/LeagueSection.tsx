/**
 * League inside Progress: this week against your own past weeks, ranked by
 * the kilograms you lifted (weight × reps). Online friend leagues come later.
 */
import { StyleSheet, View } from 'react-native';

import { shadowLeague, weeklyVolume } from '@/game/league';
import type { LoggedWorkout, Units } from '@/game/types';
import { formatWeight } from '@/game/units';

import { colors, LINE } from './theme';
import { Label, Tag, Title, Txt } from './ui';

function kg(value: number, units: Units): string {
  if (value >= 1000) return `${(value / 1000).toFixed(1)} t`;
  return formatWeight(Math.round(value), units);
}

export function LeagueSection({ workouts, now, units }: { workouts: LoggedWorkout[]; now: number; units: Units }) {
  const table = shadowLeague(weeklyVolume(workouts), now);
  const you = table.entries[table.rank - 1];
  return (
    <View style={{ gap: 8 }}>
      <View style={styles.between}>
        <Title size={22} weight="semibold">
          League
        </Title>
        <Label>{`${table.daysLeft} ${table.daysLeft === 1 ? 'day' : 'days'} left`}</Label>
      </View>
      <Txt size={13} color={colors.muted}>
        {table.rank === 1
          ? you.value > 0
            ? 'You are first: this is your strongest week of the last six.'
            : 'Lift this week to take a place.'
          : `You are #${table.rank}. Lift ${kg(table.toFirst, units)} more this week to beat your best week.`}
      </Txt>
      <View style={styles.box}>
        {table.entries.map((entry, i) => (
          <View
            key={entry.key}
            style={[styles.row, i < table.entries.length - 1 ? styles.hair : null, entry.isYou ? styles.you : null]}
            accessibilityLabel={`${i + 1}. ${entry.isYou ? 'You, this week' : entry.label}: ${kg(entry.value, units)}`}
          >
            <Title size={18} weight="semibold" style={{ width: 26 }} color={i === 0 ? colors.goldText : colors.ink}>
              {String(i + 1)}
            </Title>
            <Txt size={15} weight={entry.isYou ? 'bold' : 'semibold'} style={{ flex: 1 }}>
              {entry.isYou ? 'This week' : entry.label}
            </Txt>
            {entry.isYou ? <Tag label="You" tone="ink" /> : null}
            <Txt size={15} weight="bold" color={entry.value > 0 ? colors.ink : colors.faint} style={{ minWidth: 76, textAlign: 'right' }}>
              {entry.value > 0 ? kg(entry.value, units) : 'rest'}
            </Txt>
          </View>
        ))}
      </View>
      <Txt size={12} color={colors.muted}>
        Ranked by kilograms lifted in working sets (weight × reps). Ties go to your past self. Leagues with friends come with
        online accounts.
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  box: { borderWidth: LINE, borderColor: colors.ink, backgroundColor: colors.card },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 46, paddingHorizontal: 12 },
  hair: { borderBottomWidth: 1, borderBottomColor: colors.hairline },
  you: { backgroundColor: colors.white, borderWidth: 2, borderColor: colors.ink },
});
