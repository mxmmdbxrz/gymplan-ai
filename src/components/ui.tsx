/**
 * v3 building blocks: thin ink lines, square corners, no drop shadows.
 * Oswald for titles and labels, Inter for everything you read.
 */
import { useId, type ReactNode } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Defs, Line, Path, Pattern, Rect } from 'react-native-svg';

import { Icon, type IconName } from './icons';
import { colors, fonts, LINE, TAB_BAR_HEIGHT } from './theme';

// ─── Text ───────────────────────────────────────────────────────────────────

type Weight = 'medium' | 'semibold' | 'bold';

/** Inter body text. */
export function Txt({
  children,
  size = 14,
  weight = 'semibold',
  color = colors.ink,
  style,
  numberOfLines,
}: {
  children: ReactNode;
  size?: number;
  weight?: Weight;
  color?: string;
  style?: StyleProp<TextStyle>;
  numberOfLines?: number;
}) {
  const family = weight === 'bold' ? fonts.bold : weight === 'semibold' ? fonts.semibold : fonts.body;
  return (
    <Text numberOfLines={numberOfLines} style={[{ fontFamily: family, fontSize: size, color, lineHeight: Math.round(size * 1.4) }, style]}>
      {children}
    </Text>
  );
}

/** Oswald titles and big numbers. */
export function Title({
  children,
  size = 22,
  weight = 'bold',
  color = colors.ink,
  style,
  numberOfLines,
  adjustsFontSizeToFit,
}: {
  children: ReactNode;
  size?: number;
  weight?: 'bold' | 'semibold';
  color?: string;
  style?: StyleProp<TextStyle>;
  numberOfLines?: number;
  adjustsFontSizeToFit?: boolean;
}) {
  return (
    <Text
      numberOfLines={numberOfLines}
      adjustsFontSizeToFit={adjustsFontSizeToFit}
      minimumFontScale={0.6}
      style={[
        {
          fontFamily: weight === 'bold' ? fonts.title : fonts.titleSemi,
          fontSize: size,
          color,
          lineHeight: Math.round(size * 1.15),
        },
        style,
      ]}
    >
      {children}
    </Text>
  );
}

/** Small letter-spaced Oswald label: "TODAY · MISSION 2 OF 3". */
export function Label({
  children,
  color = colors.muted,
  size = 12,
  style,
  numberOfLines,
}: {
  children: ReactNode;
  color?: string;
  size?: number;
  style?: StyleProp<TextStyle>;
  numberOfLines?: number;
}) {
  return (
    <Text
      numberOfLines={numberOfLines}
      style={[
        { fontFamily: fonts.label, fontSize: size, letterSpacing: size * 0.16, color, lineHeight: Math.round(size * 1.45) },
        style,
      ]}
    >
      {typeof children === 'string' ? children.toUpperCase() : children}
    </Text>
  );
}

// ─── Layout ─────────────────────────────────────────────────────────────────

/** A full screen with the paper background; scrolls by default. */
export function Screen({
  children,
  scroll = true,
  tabBar = false,
  footer,
  bottomBar,
  contentStyle,
}: {
  children: ReactNode;
  scroll?: boolean;
  /** leave room for the bottom tab bar */
  tabBar?: boolean;
  /** pinned at the bottom (e.g. the main action button) */
  footer?: ReactNode;
  /** full-width bar under the scrolling content (e.g. the rest timer) */
  bottomBar?: ReactNode;
  contentStyle?: StyleProp<ViewStyle>;
}) {
  const bottom = (tabBar ? TAB_BAR_HEIGHT : 0) + (footer ? 104 : 24);
  return (
    <SafeAreaView style={styles.screen} edges={tabBar ? ['top'] : ['top', 'bottom']}>
      {scroll ? (
        <ScrollView
          contentContainerStyle={[styles.content, { paddingBottom: bottom }, contentStyle]}
          keyboardShouldPersistTaps="handled"
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.content, { flex: 1, paddingBottom: bottom }, contentStyle]}>{children}</View>
      )}
      {footer ? <View style={styles.footer}>{footer}</View> : null}
      {bottomBar}
    </SafeAreaView>
  );
}

/** Cream card with a thin ink border. */
export function Card({
  children,
  padding = 14,
  gap = 8,
  style,
  accessibilityLabel,
}: {
  children: ReactNode;
  padding?: number;
  gap?: number;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}) {
  return (
    <View accessibilityLabel={accessibilityLabel} style={[styles.card, { padding, gap }, style]}>
      {children}
    </View>
  );
}

/** Fine diagonal hatching that fills its parent (put it first inside a dark View). */
export function Hatch({ slash = true }: { slash?: boolean }) {
  const id = useId().replace(/:/g, '');
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Svg width="100%" height="100%">
        <Defs>
          <Pattern id={`hatch${id}`} patternUnits="userSpaceOnUse" width={6} height={6} patternTransform="rotate(35)">
            <Line x1={0} y1={0} x2={0} y2={6} stroke={colors.nightHatch} strokeWidth={1.2} />
          </Pattern>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#hatch${id})`} />
      </Svg>
      {slash ? (
        <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" viewBox="0 0 354 204" preserveAspectRatio="xMaxYMid slice">
          <Path d="M200 204 L300 0 L344 0 L244 204 Z" fill={colors.red} />
          <Path d="M180 204 L280 0 L286 0 L186 204 Z" fill={colors.red} opacity={0.45} />
        </Svg>
      ) : null}
    </View>
  );
}

/** Dark graphic-novel panel. Only for the hero card, the boss and the rest timer. */
export function NightPanel({
  children,
  height,
  slash = true,
  style,
  accessibilityLabel,
}: {
  children: ReactNode;
  height?: number;
  slash?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}) {
  return (
    <View accessibilityLabel={accessibilityLabel} style={[styles.night, height ? { height } : null, style]}>
      <Hatch slash={slash} />
      {children}
    </View>
  );
}

// ─── Actions ────────────────────────────────────────────────────────────────

type ButtonVariant = 'primary' | 'secondary' | 'quiet';

/**
 * primary: red, the ONE main action on a screen.
 * secondary: outlined. quiet: underlined text link.
 */
export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  disabled = false,
  icon,
  style,
  accessibilityLabel,
}: {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  icon?: IconName;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}) {
  const height = size === 'lg' ? 54 : size === 'md' ? 48 : 40;
  const fontSize = size === 'lg' ? 18 : size === 'md' ? 15 : 13;
  if (variant === 'quiet') {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? label}
        accessibilityState={{ disabled }}
        onPress={onPress}
        disabled={disabled}
        style={[{ minHeight: 44, alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.45 : 1 }, style]}
      >
        <Txt size={14} weight="semibold" style={{ textDecorationLine: 'underline' }}>
          {label}
        </Txt>
      </Pressable>
    );
  }
  const primary = variant === 'primary';
  const fg = primary ? colors.white : colors.ink;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled }}
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        {
          height,
          backgroundColor: primary ? (pressed ? '#A50D26' : colors.red) : pressed ? colors.pressed : colors.card,
          borderWidth: primary ? 0 : LINE,
          opacity: disabled ? 0.45 : 1,
        },
        style,
      ]}
    >
      {icon ? <Icon name={icon} size={fontSize} color={fg} fill={icon === 'play' ? fg : 'none'} strokeWidth={2.4} /> : null}
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.7}
        style={{ fontFamily: fonts.titleSemi, fontSize, letterSpacing: fontSize * 0.16, color: fg, flexShrink: 1 }}
      >
        {label.toUpperCase()}
      </Text>
    </Pressable>
  );
}

/** 44 × 44 touch target with an icon (back, close, settings…). */
export function IconButton({
  onPress,
  label,
  icon,
  color = colors.ink,
  bordered = false,
}: {
  onPress: () => void;
  label: string;
  icon: IconName;
  color?: string;
  bordered?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.iconButton,
        bordered ? { borderWidth: LINE, borderColor: colors.ink, backgroundColor: colors.card } : null,
        pressed ? { backgroundColor: colors.pressed } : null,
      ]}
    >
      <Icon name={icon} size={22} color={color} strokeWidth={2} />
    </Pressable>
  );
}

/** Small tag. gold = a reward or record, ink = a status, outline = neutral. */
export function Tag({ label, tone = 'gold', style }: { label: string; tone?: 'gold' | 'ink' | 'outline'; style?: StyleProp<ViewStyle> }) {
  const palette =
    tone === 'gold'
      ? { border: colors.gold, bg: 'transparent', fg: colors.goldText }
      : tone === 'ink'
        ? { border: colors.ink, bg: colors.ink, fg: colors.paper }
        : { border: colors.ink, bg: 'transparent', fg: colors.ink };
  return (
    <View style={[styles.tag, { borderColor: palette.border, backgroundColor: palette.bg }, style]}>
      <Text style={{ fontFamily: fonts.titleSemi, fontSize: 12, letterSpacing: 1, color: palette.fg }}>{label.toUpperCase()}</Text>
    </View>
  );
}

/** Thin progress bar. `fraction` is 0–1. */
export function Bar({
  fraction,
  color = colors.gold,
  track = colors.track,
  height = 4,
  outlined = false,
  accessibilityLabel,
}: {
  fraction: number;
  color?: string;
  track?: string;
  height?: number;
  outlined?: boolean;
  accessibilityLabel?: string;
}) {
  const pct = Math.max(0, Math.min(1, fraction));
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(pct * 100) }}
      style={{ height, backgroundColor: track, borderWidth: outlined ? LINE : 0, borderColor: colors.ink }}
    >
      <View style={{ width: `${pct * 100}%`, height: '100%', backgroundColor: color }} />
    </View>
  );
}

// ─── Headers and sections ───────────────────────────────────────────────────

/** Screen title with an optional small label above and a right-side element. */
export function Header({
  title,
  eyebrow,
  subtitle,
  right,
}: {
  title: string;
  eyebrow?: string;
  subtitle?: string;
  right?: ReactNode;
}) {
  return (
    <View style={styles.header}>
      <View style={{ flex: 1 }}>
        {eyebrow ? <Label>{eyebrow}</Label> : null}
        <Title size={32}>{title}</Title>
        {subtitle ? (
          <Txt size={13} color={colors.muted}>
            {subtitle}
          </Txt>
        ) : null}
      </View>
      {right}
    </View>
  );
}

/** Back arrow plus a small label, for screens pushed on top of the tabs. */
export function BackBar({ label, onBack, right }: { label?: string; onBack: () => void; right?: ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginLeft: -10 }}>
      <IconButton onPress={onBack} label="Back" icon="back" />
      <View style={{ flex: 1 }}>{label ? <Label numberOfLines={1}>{label}</Label> : null}</View>
      {right}
    </View>
  );
}

/** Section title above a group of content, with an optional link on the right. */
export function SectionTitle({ children, right }: { children: string; right?: ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 4 }}>
      <Title size={20} weight="semibold">
        {children}
      </Title>
      {right}
    </View>
  );
}

/** Underlined text link ("All 18", "See all"). */
export function TextLink({ label, onPress, color = colors.ink }: { label: string; onPress: () => void; color?: string }) {
  return (
    <Pressable accessibilityRole="link" onPress={onPress} hitSlop={10}>
      <Txt size={13} color={color} style={{ textDecorationLine: 'underline' }}>
        {label}
      </Txt>
    </Pressable>
  );
}

// ─── Inputs and lists ───────────────────────────────────────────────────────

/** Toggle chip for filters and choices. Selected = ink fill. */
export function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.chip, { backgroundColor: selected ? colors.ink : colors.card }]}
    >
      <Txt size={13} weight="semibold" color={selected ? colors.paper : colors.ink}>
        {label}
      </Txt>
    </Pressable>
  );
}

/** Bordered text input. */
export function Field({ style, ...props }: TextInputProps & { style?: StyleProp<TextStyle> }) {
  return <TextInput placeholderTextColor={colors.faint} {...props} style={[styles.field, style]} />;
}

/** A bordered box of rows separated by hairlines. Pass `ListRow`s as children. */
export function List({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.list, style]}>{children}</View>;
}

/** One row inside a `List` (or standalone with `boxed`). */
export function ListRow({
  children,
  onPress,
  last = false,
  boxed = false,
  accessibilityLabel,
  style,
}: {
  children: ReactNode;
  onPress?: () => void;
  /** no hairline under the last row */
  last?: boolean;
  /** standalone row with its own border */
  boxed?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const base = [styles.row, boxed ? styles.boxed : last ? null : styles.divider, style];
  if (!onPress) return <View style={base}>{children}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [...base, pressed ? { backgroundColor: colors.pressed } : null]}
    >
      {children}
    </Pressable>
  );
}

/** Small stat tile: label, big number, small caption. */
export function StatTile({ label, value, caption }: { label: string; value: string; caption?: string }) {
  return (
    <View style={[styles.card, { flex: 1, paddingVertical: 8, paddingHorizontal: 10, gap: 0 }]}>
      <Label size={11.5}>{label}</Label>
      <Title size={24}>{value}</Title>
      {caption ? (
        <Txt size={11.5} color={colors.muted}>
          {caption}
        </Txt>
      ) : null}
    </View>
  );
}

/** A calm note with an ink bar on the left (tips, explanations). */
export function Note({ title, children }: { title?: string; children?: ReactNode }) {
  return (
    <View style={styles.note}>
      {title ? <Title size={16} weight="semibold">{title}</Title> : null}
      {children ? (
        <Txt size={13} color={colors.muted}>
          {children}
        </Txt>
      ) : null}
    </View>
  );
}

/** Shown while a screen loads its data (usually for a split second). */
export function Loading({ error }: { error?: string | null }) {
  return (
    <SafeAreaView style={[styles.screen, { alignItems: 'center', justifyContent: 'center', padding: 24 }]}>
      <Label>{error ? 'Something went wrong' : 'Loading'}</Label>
      {error ? (
        <Txt color={colors.muted} style={{ textAlign: 'center', marginTop: 8 }}>
          {error}
        </Txt>
      ) : null}
    </SafeAreaView>
  );
}

/** Initial in a circle, for league rows. */
export function Avatar({ name, size = 32, ring = 'ink' }: { name: string; size?: number; ring?: 'ink' | 'gold' | 'bold' }) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        borderWidth: ring === 'bold' ? 3 : ring === 'gold' ? 2.5 : LINE,
        borderColor: ring === 'gold' ? colors.gold : colors.ink,
        backgroundColor: colors.paper,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Title size={size * 0.44} weight="semibold">
        {name.trim().charAt(0).toUpperCase() || '?'}
      </Title>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  content: { paddingHorizontal: 18, paddingTop: 12, gap: 12 },
  footer: { position: 'absolute', left: 18, right: 18, bottom: 24 },
  card: { backgroundColor: colors.card, borderWidth: LINE, borderColor: colors.ink },
  night: { backgroundColor: colors.night, overflow: 'hidden' },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    borderColor: colors.ink,
    paddingHorizontal: 16,
  },
  iconButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  tag: { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 1, borderWidth: LINE },
  header: { flexDirection: 'row', alignItems: 'flex-end', gap: 12 },
  chip: { minHeight: 36, paddingHorizontal: 12, justifyContent: 'center', borderWidth: LINE, borderColor: colors.ink },
  field: {
    minHeight: 44,
    borderWidth: LINE,
    borderColor: colors.ink,
    backgroundColor: colors.white,
    paddingHorizontal: 12,
    fontFamily: fonts.semibold,
    fontSize: 16,
    color: colors.ink,
  },
  list: { backgroundColor: colors.card, borderWidth: LINE, borderColor: colors.ink },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48, paddingHorizontal: 14, paddingVertical: 6 },
  divider: { borderBottomWidth: 1, borderBottomColor: colors.hairline },
  boxed: { backgroundColor: colors.card, borderWidth: LINE, borderColor: colors.ink },
  note: { borderLeftWidth: 3, borderLeftColor: colors.ink, paddingLeft: 12, paddingVertical: 2, gap: 2 },
});
