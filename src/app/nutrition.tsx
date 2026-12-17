/**
 * Food: today's calories and macros against your targets, what you ate per
 * meal, and a ready meal plan for the day that you can log with one tap.
 */
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { aiConfigured } from '@/ai/client';
import { confirm } from '@/components/dialogs';
import { Icon } from '@/components/icons';
import { colors, LINE } from '@/components/theme';
import { BackBar, Bar, Button, Card, Chip, Header, Label, Loading, Note, Screen, TextLink, Title, Txt } from '@/components/ui';
import { addFoodLog, dayKey, deleteFoodLog, getWater, setWater } from '@/db/repo';
import type { FoodLogEntry } from '@/db/types';
import { buildDayPlan, MEAL_LABELS, mealSlots, type MealSlot, type PlannedMeal } from '@/game/mealPlan';
import { formatNumber } from '@/game/units';
import { targetsFor, totalsOf, useFoodDay } from '@/state/food';
import { bumpData, useGameData } from '@/state/gameData';

const DAY = 24 * 60 * 60 * 1000;

function dayTitle(time: number, now: number): string {
  const key = dayKey(time);
  if (key === dayKey(now)) return 'Today';
  if (key === dayKey(now - DAY)) return 'Yesterday';
  return new Date(time).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
}

function MacroBar({ label, value, target, unit = 'g' }: { label: string; value: number; target: number; unit?: string }) {
  return (
    <View style={{ gap: 3 }}>
      <View style={styles.between}>
        <Txt size={13} weight="bold">
          {label}
        </Txt>
        <Txt size={13} color={colors.muted}>{`${Math.round(value)} / ${target} ${unit}`}</Txt>
      </View>
      <Bar fraction={target > 0 ? Math.min(1, value / target) : 0} color={colors.ink} accessibilityLabel={`${label} ${Math.round(value)} of ${target}`} />
    </View>
  );
}

export default function NutritionScreen() {
  const { data, error } = useGameData();
  const [offset, setOffset] = useState(0);
  const [shuffle, setShuffle] = useState(0);
  const now = data?.now ?? 0;
  const time = now - offset * DAY;
  const day = dayKey(time);
  const { entries } = useFoodDay(day);
  const { entries: yesterday } = useFoodDay(dayKey(time - DAY));
  const [water, setWaterState] = useState<{ day: string; ml: number } | null>(null);
  useEffect(() => {
    let alive = true;
    void getWater(day).then((ml) => alive && setWaterState({ day, ml }));
    return () => {
      alive = false;
    };
  }, [day]);
  const waterMl = water && water.day === day ? water.ml : 0;
  const drink = async (ml: number) => {
    const next = Math.max(0, waterMl + ml);
    setWaterState({ day, ml: next });
    await setWater(day, next);
  };

  if (!data || !entries) return <Loading error={error} />;
  const profile = data.profile;
  const weightKg = data.bodyWeights.at(-1)?.weightKg ?? null;
  const targets = targetsFor(profile, weightKg);
  const totals = totalsOf(entries);
  const mealsPerDay = profile?.mealsPerDay ?? 4;
  const slots = [...new Set(mealSlots(mealsPerDay).map((m) => m.slot))];
  for (const e of entries) if (!slots.includes(e.meal)) slots.push(e.meal);
  const dayNumber = Math.floor(time / DAY);
  const plan = targets ? buildDayPlan({ kcal: targets.kcal, diet: profile?.diet ?? 'any', mealsPerDay, seed: dayNumber * 31 + shuffle + 1 }) : null;
  const left = targets ? targets.kcal - totals.kcal : 0;

  const logMeal = async (meal: PlannedMeal) => {
    await addFoodLog(
      meal.items.map((i) => ({
        day,
        meal: meal.slot,
        foodId: i.foodId,
        name: i.name,
        grams: i.grams,
        kcal: i.kcal,
        protein: i.protein,
        carbs: i.carbs,
        fat: i.fat,
      })),
    );
    bumpData();
  };

  /** Logs yesterday's entries of one meal again for today. */
  const repeat = async (slot: MealSlot) => {
    const items = (yesterday ?? []).filter((e) => e.meal === slot);
    await addFoodLog(items.map(({ meal, foodId, name, grams, kcal, protein, carbs, fat }) => ({ day, meal, foodId, name, grams, kcal, protein, carbs, fat })));
    bumpData();
  };

  const remove = (e: FoodLogEntry) =>
    confirm({
      title: `Remove ${e.name}?`,
      confirmText: 'Remove',
      destructive: true,
      onConfirm: async () => {
        await deleteFoodLog(e.id);
        bumpData();
      },
    });

  const add = (meal: MealSlot) => router.push({ pathname: '/food-add', params: { meal, day } });

  return (
    <Screen>
      <BackBar onBack={() => router.back()} />
      <Header
        title="Food"
        eyebrow={dayTitle(time, now)}
        right={
          <View style={{ flexDirection: 'row', gap: 4 }}>
            <Pressable accessibilityRole="button" accessibilityLabel="Previous day" onPress={() => setOffset(offset + 1)} style={styles.dayButton}>
              <Icon name="back" size={18} />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Next day"
              disabled={offset === 0}
              onPress={() => setOffset(Math.max(0, offset - 1))}
              style={[styles.dayButton, offset === 0 ? { opacity: 0.3 } : null]}
            >
              <Icon name="chevron" size={18} />
            </Pressable>
          </View>
        }
      />

      {targets ? (
        <Card gap={10}>
          <View style={[styles.between, { alignItems: 'flex-end' }]}>
            <View>
              <Label>Calories</Label>
              <Title size={36}>{`${formatNumber(Math.round(totals.kcal))}`}</Title>
              <Txt size={13} color={colors.muted}>{`of ${formatNumber(targets.kcal)} kcal`}</Txt>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Label>{left >= 0 ? 'Left' : 'Over'}</Label>
              <Title size={26} color={left >= 0 ? colors.ink : colors.red}>{`${formatNumber(Math.abs(Math.round(left)))}`}</Title>
            </View>
          </View>
          <Bar fraction={Math.min(1, totals.kcal / targets.kcal)} color={colors.gold} height={8} accessibilityLabel="Calories eaten" />
          <MacroBar label="Protein" value={totals.protein} target={targets.proteinG} />
          <MacroBar label="Carbs" value={totals.carbs} target={targets.carbsG} />
          <MacroBar label="Fat" value={totals.fat} target={targets.fatG} />
          <Txt size={12} color={colors.muted}>{`Also aim for ${targets.fiberG} g fibre.`}</Txt>
        </Card>
      ) : (
        <Card gap={8}>
          <Label>Your targets</Label>
          <Txt>Add your sex, age, height and body weight to get daily calorie and protein targets.</Txt>
          <Button label="Add body stats" size="sm" variant="secondary" onPress={() => router.push('/settings')} />
        </Card>
      )}

      <Card gap={8}>
        <View style={styles.between}>
          <Label>Water</Label>
          <Txt size={14} weight="bold">{`${(waterMl / 1000).toFixed(2).replace(/0$/, '')} / ${((targets?.waterMl ?? 2500) / 1000).toFixed(1)} L`}</Txt>
        </View>
        <Bar fraction={Math.min(1, waterMl / (targets?.waterMl ?? 2500))} color={colors.ink} accessibilityLabel="Water today" />
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          <Chip label="+ Glass 250 ml" selected={false} onPress={() => void drink(250)} />
          <Chip label="+ Bottle 500 ml" selected={false} onPress={() => void drink(500)} />
          {waterMl > 0 ? <Chip label="Undo 250" selected={false} onPress={() => void drink(-250)} /> : null}
        </View>
      </Card>

      {aiConfigured() ? (
        <Button label="Food calculator · AI" variant="secondary" icon="plus" onPress={() => router.push({ pathname: '/meal-photo', params: { day } })} />
      ) : null}

      {slots.map((slot) => {
        const items = entries.filter((e) => e.meal === slot);
        const kcal = Math.round(items.reduce((s, e) => s + e.kcal, 0));
        return (
          <View key={slot} style={{ gap: 6 }}>
            <View style={styles.between}>
              <Label>{kcal > 0 ? `${MEAL_LABELS[slot]} · ${kcal} kcal` : MEAL_LABELS[slot]}</Label>
              <TextLink label="+ Add food" onPress={() => add(slot)} />
            </View>
            {items.length === 0 ? (
              (() => {
                const before = (yesterday ?? []).filter((e) => e.meal === slot);
                const kcalBefore = Math.round(before.reduce((s, e) => s + e.kcal, 0));
                return before.length > 0 ? (
                  <TextLink label={`Same as yesterday · ${kcalBefore} kcal`} onPress={() => void repeat(slot)} />
                ) : (
                  <Txt size={13} color={colors.faint}>
                    Nothing yet
                  </Txt>
                );
              })()
            ) : (
              <View style={styles.box}>
                {items.map((e, i) => (
                  <Pressable
                    key={e.id}
                    accessibilityRole="button"
                    accessibilityLabel={`${e.name}, ${Math.round(e.kcal)} kcal. Tap to remove.`}
                    onPress={() => remove(e)}
                    style={({ pressed }) => [styles.entry, i < items.length - 1 ? styles.hair : null, pressed ? { backgroundColor: colors.pressed } : null]}
                  >
                    <View style={{ flex: 1 }}>
                      <Txt size={14} numberOfLines={1}>
                        {e.name}
                      </Txt>
                      <Txt size={12} color={colors.muted}>
                        {e.foodId || e.grams > 0 ? `${Math.round(e.grams)} g · P ${Math.round(e.protein)} · C ${Math.round(e.carbs)} · F ${Math.round(e.fat)}` : `P ${Math.round(e.protein)} g`}
                      </Txt>
                    </View>
                    <Txt size={14} weight="bold">{`${Math.round(e.kcal)}`}</Txt>
                  </Pressable>
                ))}
              </View>
            )}
          </View>
        );
      })}

      {plan ? (
        <View style={{ gap: 8 }}>
          <View style={styles.between}>
            <Label>{`Meal plan · ${formatNumber(plan.kcal)} kcal · ${plan.protein} g protein`}</Label>
            <TextLink label="Shuffle" onPress={() => setShuffle(shuffle + 1)} />
          </View>
          {plan.meals.map((meal, i) => (
            <Card key={`${meal.templateId}-${i}`} gap={4}>
              <View style={styles.between}>
                <Label>{MEAL_LABELS[meal.slot]}</Label>
                <Txt size={13} color={colors.muted}>{`${meal.kcal} kcal · P ${meal.protein} g`}</Txt>
              </View>
              <Txt size={15} weight="bold">
                {meal.name}
              </Txt>
              <Txt size={13} color={colors.muted}>
                {meal.items.map((it) => `${it.name.split(',')[0]} ${it.grams} g`).join(' · ')}
              </Txt>
              <Button label="I ate this" size="sm" variant="secondary" icon="check" onPress={() => void logMeal(meal)} style={{ marginTop: 4 }} />
            </Card>
          ))}
        </View>
      ) : null}

      <Note title="How the targets work">
        Calories come from your body stats, daily activity and training (Mifflin-St Jeor formula). Weigh yourself once or
        twice a week: if the scale moves faster or slower than planned for two weeks, change your calories by 100–150 a day.
        This is general guidance, not medical advice.
      </Note>
    </Screen>
  );
}

const styles = StyleSheet.create({
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  dayButton: { width: 40, height: 40, borderWidth: LINE, borderColor: colors.ink, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.card },
  box: { borderWidth: LINE, borderColor: colors.ink, backgroundColor: colors.card },
  entry: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 8, minHeight: 48 },
  hair: { borderBottomWidth: 1, borderBottomColor: colors.hairline },
});
