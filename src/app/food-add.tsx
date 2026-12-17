/** Add food to a meal: search the offline food list, or quick-add calories. */
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ChipChoice } from '@/components/forms';
import { colors, LINE } from '@/components/theme';
import { BackBar, Button, Card, Field, Header, Label, Screen, Txt } from '@/components/ui';
import { addFoodLog, dayKey } from '@/db/repo';
import { foodAllowed, MEAL_LABELS, type MealSlot } from '@/game/mealPlan';
import type { Diet } from '@/game/types';
import { parseNumberInput } from '@/game/units';
import { macrosFor, searchFoods, type Food } from '@/library/foods';
import { bumpData, useGameData } from '@/state/gameData';

const MEALS: MealSlot[] = ['breakfast', 'lunch', 'dinner', 'snack'];

export default function FoodAddScreen() {
  const params = useLocalSearchParams<{ meal?: string; day?: string }>();
  const { data } = useGameData();
  const [meal, setMeal] = useState<MealSlot>(MEALS.includes(params.meal as MealSlot) ? (params.meal as MealSlot) : 'snack');
  const [mode, setMode] = useState<'search' | 'quick'>('search');
  const [query, setQuery] = useState('');
  const [picked, setPicked] = useState<Food | null>(null);
  const [gramsText, setGramsText] = useState('');
  const [quickName, setQuickName] = useState('');
  const [quickKcal, setQuickKcal] = useState('');
  const [quickProtein, setQuickProtein] = useState('');
  const day = params.day ?? dayKey();
  const diet: Diet = data?.profile?.diet ?? 'any';

  const results = searchFoods(query).slice(0, 40);
  const grams = parseNumberInput(gramsText) ?? picked?.serving.grams ?? 0;
  const preview = picked ? macrosFor(picked, grams) : null;

  const save = async () => {
    if (mode === 'search' && picked && grams > 0) {
      await addFoodLog([{ day, meal, foodId: picked.id, name: picked.name, grams, ...macrosFor(picked, grams) }]);
    } else if (mode === 'quick') {
      const kcal = parseNumberInput(quickKcal);
      if (kcal === null || kcal <= 0) return;
      await addFoodLog([
        { day, meal, foodId: null, name: quickName.trim() || 'Quick add', grams: 0, kcal, protein: parseNumberInput(quickProtein) ?? 0, carbs: 0, fat: 0 },
      ]);
    } else return;
    bumpData();
    if (router.canGoBack()) router.back();
    else router.replace('/nutrition');
  };

  const canSave = mode === 'search' ? picked !== null && grams > 0 : (parseNumberInput(quickKcal) ?? 0) > 0;

  return (
    <Screen footer={<Button label={`Add to ${MEAL_LABELS[meal].toLowerCase()}`} size="lg" disabled={!canSave} onPress={() => void save()} />}>
      <BackBar onBack={() => router.back()} />
      <Header title="Add food" />
      <ChipChoice options={MEALS.map((m) => ({ value: m, label: MEAL_LABELS[m] }))} value={meal} onChange={setMeal} />
      <ChipChoice
        options={[
          { value: 'search', label: 'Food list' },
          { value: 'quick', label: 'Quick calories' },
        ]}
        value={mode}
        onChange={setMode}
      />

      {mode === 'quick' ? (
        <Card gap={10}>
          <Field value={quickName} onChangeText={setQuickName} placeholder="What was it? (optional)" accessibilityLabel="Food name" />
          <Field value={quickKcal} onChangeText={setQuickKcal} placeholder="Calories (kcal)" keyboardType="number-pad" accessibilityLabel="Calories" />
          <Field value={quickProtein} onChangeText={setQuickProtein} placeholder="Protein in grams (optional)" keyboardType="decimal-pad" accessibilityLabel="Protein in grams" />
          <Txt size={12} color={colors.muted}>
            Use this for restaurant meals or packaged food: copy the calories from the label.
          </Txt>
        </Card>
      ) : picked ? (
        <Card gap={8}>
          <Label>{picked.name}</Label>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Field
              value={gramsText}
              onChangeText={setGramsText}
              placeholder={String(picked.serving.grams)}
              keyboardType="decimal-pad"
              style={{ flex: 1 }}
              accessibilityLabel="Grams"
              autoFocus
            />
            <Txt weight="bold">g</Txt>
          </View>
          <Txt size={13} color={colors.muted}>{`1 portion = ${picked.serving.label} (${picked.serving.grams} g)`}</Txt>
          {preview ? (
            <Txt size={15} weight="bold">{`${preview.kcal} kcal · Protein ${preview.protein} g · Carbs ${preview.carbs} g · Fat ${preview.fat} g`}</Txt>
          ) : null}
          <Button label="Choose another food" variant="quiet" onPress={() => setPicked(null)} />
        </Card>
      ) : (
        <>
          <Field value={query} onChangeText={setQuery} placeholder="Search: chicken, rice, banana…" accessibilityLabel="Search foods" autoFocus />
          <View style={styles.box}>
            {results.map((f, i) => {
              const ok = foodAllowed(f, diet);
              return (
                <Pressable
                  key={f.id}
                  accessibilityRole="button"
                  accessibilityLabel={`${f.name}, ${f.kcal} kcal per 100 grams`}
                  onPress={() => {
                    setPicked(f);
                    setGramsText('');
                  }}
                  style={({ pressed }) => [styles.row, i < results.length - 1 ? styles.hair : null, pressed ? { backgroundColor: colors.pressed } : null]}
                >
                  <View style={{ flex: 1 }}>
                    <Txt size={14} color={ok ? colors.ink : colors.faint}>
                      {f.name}
                    </Txt>
                    <Txt size={12} color={colors.muted}>{`${f.kcal} kcal · P ${f.protein} g per 100 g${ok ? '' : ' · not in your diet'}`}</Txt>
                  </View>
                </Pressable>
              );
            })}
          </View>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  box: { borderWidth: LINE, borderColor: colors.ink, backgroundColor: colors.card },
  row: { paddingHorizontal: 12, paddingVertical: 8, minHeight: 48, justifyContent: 'center' },
  hair: { borderBottomWidth: 1, borderBottomColor: colors.hairline },
});
