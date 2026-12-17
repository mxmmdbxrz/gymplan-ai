/**
 * Boss screen. A boss is never a max-weight attempt: it has a health bar, and
 * normal, well-prescribed training wears it down. Win: new gear.
 * Skipping never heals the boss.
 */
import { router } from 'expo-router';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { BossArt } from '@/components/BossArt';
import { colors } from '@/components/theme';
import { BackBar, Bar, Button, Card, Label, Loading, NightPanel, Screen, Tag, Title, Txt } from '@/components/ui';
import { BOSS_DAMAGE, MAX_DAMAGE_PER_WORKOUT } from '@/game/boss';
import { GEAR, isGearUnlocked, type GearItem } from '@/game/gear';
import { shortDate } from '@/state/derived';
import { useGameData } from '@/state/gameData';
import { startEmpty, startRoutine } from '@/state/missions';

export default function BossScreen() {
  const { width } = useWindowDimensions();
  const { data, error } = useGameData();
  if (!data) return <Loading error={error} />;
  const boss = data.state.boss;
  const nameOf = (workoutId: string) => data.workouts.find((w) => w.id === workoutId)?.name ?? 'Workout';
  // The next boss reward: the locked boss item needing the fewest wins.
  const winsNeeded = (g: GearItem) => (g.unlock.type === 'boss' ? g.unlock.wins : Infinity);
  const loot = GEAR.filter((g) => g.unlock.type === 'boss' && !isGearUnlocked(g, data.state, data.achievements)).sort(
    (a, b) => winsNeeded(a) - winsNeeded(b),
  )[0];
  const lootThisWin = loot !== undefined && winsNeeded(loot) === data.state.bossWins + 1;
  const hits = [...boss.hits].reverse().slice(0, 4);
  const artWidth = Math.min(354, width - 36);
  const next = data.nextMission;
  const lastDefeated = data.state.boss.defeated.at(-1);

  return (
    <Screen
      footer={
        <View style={{ gap: 2 }}>
          <Button
            label={next ? 'Start today’s mission' : 'Start a workout'}
            size="lg"
            onPress={() => (next ? startRoutine(next) : startEmpty())}
          />
          <Button label="Back to Train" variant="quiet" onPress={() => (router.canGoBack() ? router.back() : router.replace('/train'))} />
        </View>
      }
    >
      <BackBar label={`Boss ${boss.index + 1}${lastDefeated ? ` · ${data.state.bossWins} beaten` : ''}`} onBack={() => router.back()} />

      <NightPanel height={Math.round(artWidth * 0.565)} accessibilityLabel={`${boss.name} faces your hero`}>
        <BossArt name={boss.name} width={artWidth} height={Math.round(artWidth * 0.565)} />
      </NightPanel>

      <View style={{ gap: 2 }}>
        <Title size={30}>{boss.name}</Title>
        <Txt size={14} color={colors.muted}>
          Beaten by steady training, not by one heavy lift.
        </Txt>
      </View>

      <Card gap={6} accessibilityLabel={`Boss health: ${boss.hp} of ${boss.maxHp}`}>
        <View style={styles.between}>
          <Label>Boss health</Label>
          <Title size={26}>
            {`${boss.hp} `}
            <Title size={15} weight="semibold" color={colors.muted}>{`/ ${boss.maxHp}`}</Title>
          </Title>
        </View>
        <Bar
          fraction={boss.hp / boss.maxHp}
          color={colors.ink}
          track={colors.paper}
          height={10}
          outlined
          accessibilityLabel={`Boss health ${boss.hp} of ${boss.maxHp}`}
        />
        {hits.length === 0 ? (
          <Txt size={13} color={colors.muted}>
            No hits yet. Your next finished workout starts the fight.
          </Txt>
        ) : (
          <View style={{ gap: 2, paddingTop: 2 }}>
            {hits.map((h) => (
              <View key={h.workoutId} style={styles.between}>
                <Txt size={13} numberOfLines={1} style={{ flex: 1 }}>{`${shortDate(h.at)} · ${nameOf(h.workoutId)}`}</Txt>
                <Txt size={13} weight="bold">{`−${h.damage.total}`}</Txt>
              </View>
            ))}
          </View>
        )}
      </Card>

      <View style={{ gap: 4 }}>
        <Label>Every workout hits the boss</Label>
        {(
          [
            ['Finish a workout', `−${BOSS_DAMAGE.finished}`],
            ['It was your planned mission', `−${BOSS_DAMAGE.mission}`],
            ['Each set that hits its target', `−${BOSS_DAMAGE.perOnTargetSet} (up to −${BOSS_DAMAGE.onTargetCap})`],
            ['Beat one of your records', `−${BOSS_DAMAGE.record}`],
          ] as const
        ).map(([label, value]) => (
          <View key={label} style={styles.between}>
            <Txt size={14}>{label}</Txt>
            <Txt size={14} weight="bold">
              {value}
            </Txt>
          </View>
        ))}
        <Txt size={13} color={colors.muted}>
          {`${next ? `Today’s ${next.name}` : 'A good workout'} can do up to −${MAX_DAMAGE_PER_WORKOUT}. Skip a week and the boss just waits; damage is never lost.`}
        </Txt>
      </View>

      <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
        <Tag label="Gear reward" />
        {loot && lootThisWin ? (
          <Txt size={13} weight="bold" color={colors.goldText}>{`+ ${loot.name} (${loot.rarity} gear)`}</Txt>
        ) : loot ? (
          <Txt size={13} color={colors.muted}>{`${loot.name} unlocks after ${winsNeeded(loot)} bosses`}</Txt>
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
});
