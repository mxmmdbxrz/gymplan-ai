/** Bottom tabs, the same three in Adventure and Focus: Home · Train · Progress (League lives inside Progress). */
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon, type IconName } from './icons';
import { colors, fonts, LINE } from './theme';

const TABS: Record<string, { label: string; icon: IconName }> = {
  index: { label: 'Home', icon: 'home' },
  train: { label: 'Train', icon: 'train' },
  progress: { label: 'Progress', icon: 'progress' },
};

export function TabBar({ state, navigateToTab, insets }: BottomTabBarProps) {
  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 8) }]}>
      {state.routes.map((route, index) => {
        const tab = TABS[route.name];
        if (!tab) return null;
        const focused = state.index === index;
        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: focused }}
            accessibilityLabel={tab.label}
            onPress={() => {
              if (!focused) navigateToTab(route.key);
            }}
            style={[styles.item, focused ? styles.active : null]}
          >
            <Icon name={tab.icon} size={24} color={colors.ink} strokeWidth={focused ? 2.6 : 1.8} />
            <Text style={[styles.label, { fontFamily: focused ? fonts.bold : fonts.semibold, color: focused ? colors.ink : colors.muted }]}>
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: colors.card,
    borderTopWidth: LINE,
    borderColor: colors.ink,
  },
  item: { alignItems: 'center', justifyContent: 'flex-start', width: 66, minHeight: 52, paddingTop: 10, gap: 4 },
  active: { borderTopWidth: 3, borderTopColor: colors.ink, paddingTop: 7, marginTop: -LINE },
  label: { fontSize: 12, lineHeight: 15 },
});
