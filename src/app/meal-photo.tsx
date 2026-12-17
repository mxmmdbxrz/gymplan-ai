/**
 * Food calculator: snap your plate or describe what you ate. Claude lists the
 * foods with grams, calories and macros; you fix the grams if needed and add
 * it to the diary in one tap.
 */
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { aiConfigured, AiError, aiPost, toJpegBase64 } from '@/ai/client';
import { AiNotConnected } from '@/components/AiNotice';
import { notify } from '@/components/dialogs';
import { ChipChoice } from '@/components/forms';
import { colors, LINE } from '@/components/theme';
import { BackBar, Button, Card, Field, Header, Label, Note, Screen, Tag, Txt } from '@/components/ui';
import { addFoodLog, dayKey } from '@/db/repo';
import { MEAL_LABELS, type MealSlot } from '@/game/mealPlan';
import { parseNumberInput } from '@/game/units';
import { bumpData, useGameData } from '@/state/gameData';

interface Item {
  name: string;
  grams: number;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
}
interface MealAnswer {
  items: Item[];
  confidence: 'low' | 'medium' | 'high';
  note: string;
  demo?: boolean;
}

const MEALS: MealSlot[] = ['breakfast', 'lunch', 'dinner', 'snack'];

export default function MealPhotoScreen() {
  const params = useLocalSearchParams<{ meal?: string; day?: string }>();
  const { data } = useGameData();
  const [meal, setMeal] = useState<MealSlot>(MEALS.includes(params.meal as MealSlot) ? (params.meal as MealSlot) : 'lunch');
  const [photo, setPhoto] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [answer, setAnswer] = useState<MealAnswer | null>(null);
  const [grams, setGrams] = useState<string[]>([]);
  const [problem, setProblem] = useState<string | null>(null);
  const [description, setDescription] = useState('');
  const day = params.day ?? dayKey();

  /** Sends a photo or a description to the AI and shows the foods it found. */
  const calculate = async (input: { image?: string; text?: string }) => {
    setAnswer(null);
    setBusy(true);
    setProblem(null);
    try {
      const res = await aiPost<MealAnswer>('/meal', { ...input, diet: data?.profile?.diet ?? 'any' });
      setAnswer(res);
      setGrams(res.items.map((i) => String(Math.round(i.grams))));
    } catch (e) {
      setProblem(e instanceof AiError ? e.message : 'Something went wrong. Try again.');
    } finally {
      setBusy(false);
    }
  };

  const pick = async (source: 'camera' | 'gallery') => {
    setProblem(null);
    if (source === 'camera') {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        notify('Camera is off', 'Allow camera access in your phone settings, or pick a photo from the gallery.');
        return;
      }
    }
    const result =
      source === 'camera'
        ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.8 })
        : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8 });
    if (result.canceled || result.assets.length === 0) return;
    const uri = result.assets[0].uri;
    setPhoto(uri);
    try {
      await calculate({ image: await toJpegBase64(uri, 1024) });
    } catch {
      setProblem('Could not read the photo. Try another one.');
    }
  };

  /** The items with the player's grams; macros scale with the grams. */
  const scaled = (answer?.items ?? []).map((item, i) => {
    const g = parseNumberInput(grams[i] ?? '') ?? item.grams;
    const k = item.grams > 0 ? g / item.grams : 1;
    return { ...item, grams: g, kcal: item.kcal * k, protein: item.protein * k, carbs: item.carbs * k, fat: item.fat * k };
  });
  const total = scaled.reduce((s, x) => s + x.kcal, 0);

  const save = async () => {
    const entries = scaled
      .filter((x) => x.grams > 0)
      .map((x) => ({
        day,
        meal,
        foodId: null,
        name: x.name,
        grams: x.grams,
        kcal: Math.round(x.kcal),
        protein: Math.round(x.protein * 10) / 10,
        carbs: Math.round(x.carbs * 10) / 10,
        fat: Math.round(x.fat * 10) / 10,
      }));
    if (entries.length === 0) return;
    await addFoodLog(entries);
    bumpData();
    if (router.canGoBack()) router.back();
    else router.replace('/nutrition');
  };

  return (
    <Screen
      footer={answer && scaled.length > 0 ? <Button label={`Add ${Math.round(total)} kcal to ${MEAL_LABELS[meal].toLowerCase()}`} size="lg" onPress={() => void save()} /> : undefined}
    >
      <BackBar onBack={() => router.back()} />
      <Header title="Food calculator" subtitle="Snap your plate from above, or write what you ate. The AI counts calories, protein, carbs and fat." />
      {!aiConfigured() ? <AiNotConnected /> : null}
      <ChipChoice options={MEALS.map((m) => ({ value: m, label: MEAL_LABELS[m] }))} value={meal} onChange={setMeal} />
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Button label={photo ? 'New photo' : 'Take photo'} icon="plus" disabled={busy} onPress={() => void pick('camera')} style={{ flex: 1 }} />
        <Button label="Gallery" variant="secondary" disabled={busy} onPress={() => void pick('gallery')} />
      </View>
      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
        <Field
          value={description}
          onChangeText={setDescription}
          placeholder="Or type it: 2 eggs, toast and a banana"
          style={{ flex: 1 }}
          onSubmitEditing={() => description.trim().length > 1 && void calculate({ text: description.trim() })}
          returnKeyType="done"
          accessibilityLabel="Describe your meal"
        />
        <Button label="Count" size="sm" disabled={busy || description.trim().length < 2} onPress={() => void calculate({ text: description.trim() })} />
      </View>
      {photo ? <Image source={{ uri: photo }} style={styles.photo} contentFit="cover" /> : null}
      {busy ? <Txt color={colors.muted}>Looking at your meal…</Txt> : null}
      {problem ? <Txt color={colors.red}>{problem}</Txt> : null}

      {answer ? (
        <Card gap={8}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Label>{`What I found · ${answer.confidence} confidence`}</Label>
            {answer.demo ? <Tag label="Demo" tone="outline" /> : null}
          </View>
          {scaled.length === 0 ? <Txt>No food found in this photo.</Txt> : null}
          {scaled.map((item, i) => (
            <View key={`${item.name}-${i}`} style={styles.row}>
              <View style={{ flex: 1 }}>
                <Txt size={15} weight="bold">
                  {item.name}
                </Txt>
                <Txt size={12} color={colors.muted}>{`${Math.round(item.kcal)} kcal · P ${Math.round(item.protein)} · C ${Math.round(item.carbs)} · F ${Math.round(item.fat)}`}</Txt>
              </View>
              <Field
                value={grams[i]}
                onChangeText={(t) => setGrams((g) => g.map((x, j) => (j === i ? t : x)))}
                keyboardType="number-pad"
                style={{ width: 70, textAlign: 'center' }}
                accessibilityLabel={`${item.name} grams`}
              />
              <Txt size={13}>g</Txt>
            </View>
          ))}
          {answer.note ? (
            <Txt size={13} color={colors.muted}>
              {answer.note}
            </Txt>
          ) : null}
        </Card>
      ) : null}
      <Note title="Estimates">Photos can be off by 20–30%, mostly from oil and sauces. Change the grams if you know better.</Note>
    </Screen>
  );
}

const styles = StyleSheet.create({
  photo: { width: '100%', height: 220, borderWidth: LINE, borderColor: colors.ink },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 48 },
});
