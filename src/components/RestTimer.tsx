/** Rest timer: a dark panel pinned to the bottom of the workout. Buzzes when time is up. */
import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Vibration, View } from 'react-native';

import { useActiveWorkout } from '@/state/activeWorkout';
import { coachSay } from '@/state/coach';
import { clock } from '@/state/derived';

import { colors, LINE } from './theme';
import { Bar, Hatch, Label, Title, Txt } from './ui';

function TimerButton({ label, spoken, onPress }: { label: string; spoken: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={spoken}
      onPress={onPress}
      style={({ pressed }) => [styles.button, pressed ? { backgroundColor: colors.nightLine } : null]}
    >
      <Txt size={14} color={colors.onNight}>
        {label}
      </Txt>
    </Pressable>
  );
}

export function RestTimer() {
  const restEndsAt = useActiveWorkout((s) => s.restEndsAt);
  const restTotal = useActiveWorkout((s) => s.restTotal);
  const skipRest = useActiveWorkout((s) => s.skipRest);
  const adjustRest = useActiveWorkout((s) => s.adjustRest);
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    if (!restEndsAt) return;
    const timer = setInterval(() => {
      const t = Date.now();
      setNow(t);
      if (t >= restEndsAt) {
        clearInterval(timer);
        Vibration.vibrate([0, 300, 150, 300]);
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
        skipRest();
        coachSay('rest');
      }
    }, 250);
    return () => clearInterval(timer);
  }, [restEndsAt, skipRest]);

  if (!restEndsAt) return null;
  // Until the first tick, show the full rest time.
  const startedAt = restEndsAt - restTotal * 1000;
  const current = now !== null && now >= startedAt ? now : startedAt;
  const left = Math.max(0, restEndsAt - current);
  const used = restTotal > 0 ? 1 - left / (restTotal * 1000) : 1;

  return (
    <View style={styles.panel} accessibilityLiveRegion="polite" accessibilityLabel={`Rest timer, ${clock(left)} left`}>
      <Hatch slash={false} />
      <View style={styles.row}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 12 }}>
          <Label color={colors.onNightMuted}>Rest</Label>
          <Title size={38} color={colors.onNight}>
            {clock(left)}
          </Title>
        </View>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          <TimerButton label="−15" spoken="15 seconds less" onPress={() => adjustRest(-15)} />
          <TimerButton label="+15" spoken="15 seconds more" onPress={() => adjustRest(15)} />
          <TimerButton label="Skip" spoken="Skip rest" onPress={skipRest} />
        </View>
      </View>
      <Bar fraction={used} color={colors.onNight} track={colors.nightLine} accessibilityLabel="Rest time used" />
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { backgroundColor: colors.night, paddingHorizontal: 18, paddingTop: 12, paddingBottom: 18, gap: 8, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  button: {
    height: 44,
    minWidth: 48,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: LINE,
    borderColor: colors.onNight,
  },
});
