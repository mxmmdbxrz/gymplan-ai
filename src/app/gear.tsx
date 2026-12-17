/** Equip cosmetic gear. Locked items show how to earn them. */
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { BackBar, Button, Header, Label, Loading, NightPanel, Screen, Tag, Title, Txt } from '@/components/ui';
import { GearIcon } from '@/components/GearIcon';
import { HeroArt } from '@/components/HeroArt';
import { Icon } from '@/components/icons';
import { colors, LINE } from '@/components/theme';
import { saveEquippedGear } from '@/db/repo';
import { ACHIEVEMENTS } from '@/game/achievements';
import { GEAR, isGearUnlocked, RARITY_COLORS, unlockHint, type GearSlot } from '@/game/gear';
import { heroLook } from '@/state/derived';
import { bumpData, useGameData } from '@/state/gameData';

const SLOTS: { slot: GearSlot; label: string }[] = [
  { slot: 'head', label: 'Headband' },
  { slot: 'body', label: 'Top' },
  { slot: 'hands', label: 'Hands' },
  { slot: 'feet', label: 'Shoes' },
];

const achievementTitle = (id: string) => ACHIEVEMENTS.find((a) => a.id === id)?.title ?? id;

export default function GearScreen() {
  const { data, error } = useGameData();
  if (!data) return <Loading error={error} />;

  const equip = async (slot: GearSlot, id: string) => {
    await saveEquippedGear({ ...data.equippedIds, [slot]: id });
    bumpData();
  };

  return (
    <Screen>
      <BackBar onBack={() => router.back()} />
      <Header title="Gear and look" subtitle="Looks only. Gear never changes your training." />
      <NightPanel height={200} accessibilityLabel="Your hero with the gear you have on">
        <View style={styles.previewArt} pointerEvents="none">
          <HeroArt look={heroLook(data)} width={200} />
        </View>
      </NightPanel>

      {SLOTS.map(({ slot, label }) => (
        <View key={slot} style={{ gap: 8 }}>
          <Label>{label}</Label>
          {GEAR.filter((g) => g.slot === slot).map((item) => {
            const unlocked = isGearUnlocked(item, data.state, data.achievements);
            const isEquipped = data.equipped[slot].id === item.id;
            const rarity = RARITY_COLORS[item.rarity];
            return (
              <View
                key={item.id}
                style={[styles.item, { borderColor: isEquipped ? colors.ink : unlocked ? colors.hairline : colors.faint, borderWidth: isEquipped ? 2.5 : LINE, borderStyle: unlocked ? 'solid' : 'dashed' }]}
              >
                <View style={styles.icon}>
                  {unlocked ? <GearIcon slot={slot} color={item.color} /> : <Icon name="lock" size={24} color={colors.faint} />}
                </View>
                <View style={{ flex: 1 }}>
                  <Title size={17} weight="semibold" color={unlocked ? colors.ink : colors.muted}>
                    {item.name}
                  </Title>
                  <Txt size={12} color={rarity.text}>
                    {rarity.label}
                    {unlocked ? '' : ` · ${unlockHint(item, achievementTitle)}`}
                  </Txt>
                </View>
                {isEquipped ? (
                  <Tag label="On" tone="ink" />
                ) : unlocked ? (
                  <Button label="Equip" size="sm" variant="secondary" onPress={() => void equip(slot, item.id)} />
                ) : null}
              </View>
            );
          })}
        </View>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  previewArt: { position: 'absolute', left: 0, right: 0, bottom: -50, alignItems: 'center' },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 8,
    minHeight: 60,
    backgroundColor: colors.card,
  },
  icon: { width: 44, alignItems: 'center' },
});
