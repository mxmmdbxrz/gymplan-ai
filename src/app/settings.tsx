/** Hero look, coach, body stats, food, training, data export and reset. */
import Constants from 'expo-constants';
import { File, Paths } from 'expo-file-system';
import { router } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { BackBar, Button, Card, Field, Header, Label, Loading, Screen, Txt } from '@/components/ui';
import { confirm, notify } from '@/components/dialogs';
import { ChipChoice, MultiChoice, OptionList, Question, Stepper } from '@/components/forms';
import { HeroLookPicker } from '@/components/HeroLookPicker';
import { colors } from '@/components/theme';
import { exportWorkoutsCsv, getExercises, getProfile, saveProfile, wipeAllData } from '@/db/repo';
import { COACH_STYLES, coachLine, effectiveStyle } from '@/game/coach';
import { safeHairStyle } from '@/game/heroStyle';
import { DIET_OPTIONS } from '@/game/mealPlan';
import { ACTIVITY_OPTIONS, ageFrom } from '@/game/nutrition';
import type { Limitation, Profile, Sex, Units } from '@/game/types';
import { useActiveWorkout } from '@/state/activeWorkout';
import { useAppMode, type AppMode } from '@/state/appMode';
import { clock } from '@/state/derived';
import { speak } from '@/state/coach';
import { bumpData } from '@/state/gameData';
import { deleteAllPhotoFiles } from '@/state/photos';
import { askReminderPermission } from '@/state/reminders';

const SEX: { value: Sex; label: string }[] = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
];
const LIMITS: { value: Limitation; label: string }[] = [
  { value: 'knees', label: 'Knees' },
  { value: 'lowerback', label: 'Lower back' },
  { value: 'shoulders', label: 'Shoulders' },
  { value: 'wrists', label: 'Wrists' },
];
const MEALS = [3, 4, 5].map((m) => ({ value: m, label: `${m}` }));
const HOURS = [7, 12, 17, 18, 19, 20].map((h) => ({ value: h, label: `${h}:00` }));
const MODES: { value: AppMode; label: string }[] = [
  { value: 'adventure', label: 'Adventure' },
  { value: 'focus', label: 'Focus' },
];
const UNITS: { value: Units; label: string }[] = [
  { value: 'kg', label: 'kg' },
  { value: 'lb', label: 'lb' },
];

export default function SettingsScreen() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [exporting, setExporting] = useState(false);
  const mode = useAppMode((s) => s.mode);
  const setMode = useAppMode((s) => s.setMode);

  useEffect(() => {
    void getProfile().then(setProfile);
  }, []);

  if (!profile) return <Loading />;

  const update = async (patch: Partial<Profile>) => {
    const next = { ...profile, ...patch };
    setProfile(next);
    await saveProfile(next);
    bumpData();
  };

  const exportCsv = async () => {
    setExporting(true);
    try {
      const { byId } = await getExercises();
      const csv = await exportWorkoutsCsv((id) => byId.get(id)?.name ?? id);
      const file = new File(Paths.cache, 'gymplan-ai-export.csv');
      file.create({ overwrite: true });
      await file.write(csv);
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(file.uri, { mimeType: 'text/csv', dialogTitle: 'Export workouts' });
      } else {
        notify('Saved', `Your export is at ${file.uri}`);
      }
    } catch (e) {
      notify('Export failed', e instanceof Error ? e.message : String(e));
    } finally {
      setExporting(false);
    }
  };

  const wipe = () =>
    confirm({
      title: 'Delete all your data?',
      message: 'Your hero, every workout, routine and record is deleted from this phone.',
      confirmText: 'Delete everything',
      destructive: true,
      onConfirm: () =>
        confirm({
          title: 'Are you sure?',
          message: 'This can’t be undone. Export your workouts first if you want to keep them.',
          confirmText: 'Yes, delete',
          destructive: true,
          onConfirm: async () => {
            await useActiveWorkout.getState().discard();
            await wipeAllData();
            deleteAllPhotoFiles();
            bumpData();
            router.replace('/onboarding');
          },
        }),
    });

  return (
    <Screen>
      <BackBar onBack={() => router.back()} />
      <Header title="Settings" />

      <Card>
        <Label>Look</Label>
        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <Txt weight="bold">App mode</Txt>
            <Txt size={12} color={colors.muted}>
              Focus hides the hero and game extras. Same data.
            </Txt>
          </View>
          <ChipChoice options={MODES} value={mode} onChange={setMode} />
        </View>
      </Card>

      <Card>
        <Label>Hero</Label>
        <Question title="Name">
          <Field
            defaultValue={profile.heroName}
            onEndEditing={(e) => void update({ heroName: e.nativeEvent.text.trim() || profile.heroName })}
            maxLength={20}
            accessibilityLabel="Hero name"
          />
        </Question>
        <View style={{ height: 12 }} />
        <HeroLookPicker
          value={{ hair: safeHairStyle(profile.hair), hairColor: profile.hairColor ?? 'black', skin: profile.skin ?? 'warm' }}
          onChange={(look) => void update(look)}
        />
      </Card>

      <Card>
        <Label>Reminders</Label>
        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <Txt weight="bold">Training days and streak</Txt>
            <Txt size={12} color={colors.muted}>
              A nudge on training days, a warning before your streak breaks, and photo days.
            </Txt>
          </View>
          <ChipChoice
            options={[
              { value: 'off', label: 'Off' },
              { value: 'on', label: 'On' },
            ]}
            value={profile.reminders ? 'on' : 'off'}
            onChange={async (v) => {
              if (v === 'on') {
                const ok = await askReminderPermission();
                if (!ok) {
                  notify('Notifications are off', 'Allow notifications for this app in your phone settings, then try again.');
                  return;
                }
              }
              void update({ reminders: v === 'on' });
            }}
          />
        </View>
        {profile.reminders ? (
          <Question title="Remind me at">
            <ChipChoice options={HOURS} value={profile.reminderHour ?? 18} onChange={(reminderHour) => void update({ reminderHour })} />
          </Question>
        ) : null}
      </Card>

      <Card>
        <Label>Coach</Label>
        <OptionList
          options={COACH_STYLES}
          value={profile.coachStyle ?? 'friend'}
          onChange={(coachStyle) => {
            if (coachStyle === 'savage' && !profile.adult) {
              confirm({
                title: 'Are you 18 or older?',
                message: 'The Savage coach swears a lot. Only for adults.',
                confirmText: 'Yes, I am 18+',
                onConfirm: () => void update({ coachStyle, adult: true }),
              });
              return;
            }
            void update({ coachStyle });
          }}
        />
        <View style={styles.row}>
          <Txt weight="bold">Speak out loud</Txt>
          <ChipChoice
            options={[
              { value: 'off', label: 'Off' },
              { value: 'on', label: 'On' },
            ]}
            value={profile.coachVoice ? 'on' : 'off'}
            onChange={(v) => void update({ coachVoice: v === 'on' })}
          />
        </View>
        <Button
          label="Hear a sample"
          size="sm"
          variant="secondary"
          icon="play"
          onPress={() => {
            const style = effectiveStyle(profile.coachStyle, profile.adult);
            speak(coachLine(style, 'start', profile.heroName), style);
          }}
        />
      </Card>

      <Card>
        <Label>Body (for your food targets)</Label>
        <View style={styles.row}>
          <Txt weight="bold">Sex</Txt>
          <ChipChoice options={SEX} value={profile.sex ?? 'male'} onChange={(sex) => void update({ sex })} />
        </View>
        <View style={styles.row}>
          <Txt weight="bold">Age</Txt>
          <Stepper
            label="age"
            value={profile.birthYear ? ageFrom(profile.birthYear) : 25}
            min={13}
            max={90}
            format={(v) => `${v} y`}
            onChange={(age) => void update({ birthYear: new Date().getFullYear() - age })}
          />
        </View>
        <View style={styles.row}>
          <Txt weight="bold">Height</Txt>
          <Stepper
            label="height in centimetres"
            value={profile.heightCm ?? 175}
            min={120}
            max={230}
            format={(v) => `${v} cm`}
            onChange={(heightCm) => void update({ heightCm })}
          />
        </View>
        <Txt size={12} color={colors.muted}>
          Body weight comes from Train → Body weight.
        </Txt>
        <Question title="Daily activity">
          <ChipChoice
            options={ACTIVITY_OPTIONS.map((a) => ({ value: a.value, label: a.label }))}
            value={profile.activity ?? 'light'}
            onChange={(activity) => void update({ activity })}
          />
        </Question>
        <View style={{ height: 8 }} />
        <Question title="Sore joints (we swap risky exercises)">
          <MultiChoice options={LIMITS} value={profile.limits ?? []} onChange={(limits) => void update({ limits })} />
        </Question>
        <Txt size={12} color={colors.muted}>
          Swaps apply when you next start a program.
        </Txt>
      </Card>

      <Card>
        <Label>Food</Label>
        <Question title="How you eat">
          <ChipChoice
            options={DIET_OPTIONS.map((d) => ({ value: d.value, label: d.label }))}
            value={profile.diet ?? 'any'}
            onChange={(diet) => void update({ diet })}
          />
        </Question>
        <View style={styles.row}>
          <Txt weight="bold">Meals a day</Txt>
          <ChipChoice options={MEALS} value={profile.mealsPerDay ?? 4} onChange={(mealsPerDay) => void update({ mealsPerDay })} />
        </View>
      </Card>

      <Card>
        <Label>Training</Label>
        <View style={styles.row}>
          <Txt weight="bold">Weight units</Txt>
          <ChipChoice options={UNITS} value={profile.units} onChange={(units) => void update({ units })} />
        </View>
        <View style={styles.row}>
          <Txt weight="bold">Default rest</Txt>
          <Stepper
            label="default rest"
            value={profile.restSeconds}
            min={0}
            max={600}
            step={15}
            format={(v) => clock(v * 1000)}
            onChange={(restSeconds) => void update({ restSeconds })}
          />
        </View>
        <View style={styles.row}>
          <Txt weight="bold">Weekly streak target</Txt>
          <Stepper
            label="workouts per week for the streak"
            value={profile.daysPerWeek}
            min={1}
            max={7}
            format={(v) => `${v}×`}
            onChange={(daysPerWeek) => void update({ daysPerWeek })}
          />
        </View>
        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <Txt weight="bold">Warm-up sets</Txt>
            <Txt size={12} color={colors.muted}>
              Added before the first two heavy lifts.
            </Txt>
          </View>
          <ChipChoice
            options={[
              { value: 'off', label: 'Off' },
              { value: 'on', label: 'On' },
            ]}
            value={profile.autoWarmup === false ? 'off' : 'on'}
            onChange={(v) => void update({ autoWarmup: v === 'on' })}
          />
        </View>
        <Button label="Change program" size="sm" variant="secondary" onPress={() => router.push('/programs')} style={{ marginTop: 8 }} />
      </Card>

      <Card>
        <Label>Your data</Label>
        <Txt size={13} color={colors.muted}>
          Everything is stored on this phone only. Export a CSV file of every set to keep a copy.
        </Txt>
        <Button
          label={exporting ? 'Exporting…' : 'Export CSV'}
          size="sm"
          variant="secondary"
          disabled={exporting}
          onPress={() => void exportCsv()}
          style={{ marginTop: 8 }}
        />
        <Button label="Delete all my data" variant="quiet" onPress={wipe} />
      </Card>

      <Card gap={2}>
        <Label>About</Label>
        <Txt size={13}>Version {Constants.expoConfig?.version ?? '1.0.0'}</Txt>
        <Txt size={13}>Exercise data and demo pictures: free-exercise-db (public domain, Unlicense).</Txt>
        <Txt size={13}>Food values: approximate, based on USDA FoodData Central.</Txt>
        <Txt size={13}>
          This app is not medical advice. If something hurts, stop, and check with a doctor or physio.
        </Txt>
        <Button label="Privacy" size="sm" variant="secondary" onPress={() => router.push('/privacy')} style={{ marginTop: 8 }} />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 48, gap: 8 },
});
