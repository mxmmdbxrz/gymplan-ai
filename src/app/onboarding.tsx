/**
 * First launch: one question per screen (like a conversation, not a form).
 * The answers shape the hero, the program, the food targets and the coach.
 *
 * Single-choice questions move on as soon as you tap an answer; the back
 * arrow always works. Body questions (sex, age, height, weight) are only used
 * to calculate calories and stay on the phone.
 */
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { BigNumber } from '@/components/BigNumber';
import { confirm } from '@/components/dialogs';
import { ChipChoice, MultiChoice, OptionList } from '@/components/forms';
import { DEFAULT_LOOK, HeroArt } from '@/components/HeroArt';
import { HeroLookPicker, type LookChoice } from '@/components/HeroLookPicker';
import { colors } from '@/components/theme';
import { EQUIPMENT_OPTIONS, EXPERIENCE_OPTIONS, GOAL_OPTIONS } from '@/components/TrainingQuestions';
import { Bar, Button, Card, Field, IconButton, Label, NightPanel, Note, Screen, Title, Txt } from '@/components/ui';
import { addBodyWeight, replaceCampaign, saveEquippedGear, saveProfile } from '@/db/repo';
import { buildCampaign } from '@/game/campaign';
import { COACH_STYLES, coachLine } from '@/game/coach';
import { STARTING_GEAR } from '@/game/gear';
import { hairColorHex, skinHex } from '@/game/heroStyle';
import { DIET_OPTIONS } from '@/game/mealPlan';
import { ACTIVITY_OPTIONS, nutritionTargets, typicalWeightKg } from '@/game/nutrition';
import { programById, programToDays, recommendPrograms, swapPlannedDays } from '@/game/programs';
import type {
  Activity,
  CoachStyle,
  Diet,
  EquipmentProfile,
  Experience,
  FocusArea,
  Goal,
  Kit,
  Limitation,
  PhotoEvery,
  Profile,
  Sex,
  Units,
} from '@/game/types';
import { displayToKg, formatNumber, kgToDisplay } from '@/game/units';
import { builtInExercise } from '@/library/exercises';
import { prefetchGifs } from '@/library/gifs';
import { speak } from '@/state/coach';
import { bumpData } from '@/state/gameData';
import { addPhoto, PHOTO_EVERY_OPTIONS } from '@/state/photos';
import { askReminderPermission } from '@/state/reminders';

interface Answers {
  name: string;
  look: LookChoice;
  units: Units;
  goal: Goal;
  sex: Sex;
  age: number;
  heightCm: number;
  weightKg: number;
  /** false until the player changes the weight; until then we use a typical weight for their height */
  weightTouched: boolean;
  targetKg: number | null;
  experience: Experience;
  equipment: EquipmentProfile;
  kit: Kit[];
  daysPerWeek: number;
  sessionMinutes: number;
  focus: FocusArea[];
  limits: Limitation[];
  activity: Activity;
  diet: Diet;
  mealsPerDay: number;
  coachStyle: CoachStyle;
  coachVoice: boolean;
  adult: boolean;
  photoEvery: PhotoEvery;
  /** hour for reminders, null = no reminders */
  reminderHour: number | null;
  /** 'custom' or a program id; '' = take the best match */
  plan: string;
}

const START: Answers = {
  name: '',
  look: { hair: 'spiky', hairColor: 'black', skin: 'warm' },
  units: 'kg',
  goal: 'muscle',
  sex: 'male',
  age: 25,
  heightCm: 175,
  weightKg: 75,
  weightTouched: false,
  targetKg: null,
  experience: 'beginner',
  equipment: 'gym',
  kit: [],
  daysPerWeek: 3,
  sessionMinutes: 60,
  focus: [],
  limits: [],
  activity: 'light',
  diet: 'any',
  mealsPerDay: 4,
  coachStyle: 'friend',
  coachVoice: false,
  adult: false,
  photoEvery: 'month',
  reminderHour: 18,
  plan: '',
};

const STEPS = [
  'intro',
  'name',
  'look',
  'goal',
  'sex',
  'units',
  'age',
  'height',
  'weight',
  'target',
  'experience',
  'where',
  'kit',
  'days',
  'minutes',
  'focus',
  'limits',
  'activity',
  'diet',
  'meals',
  'coach',
  'photos',
  'reminders',
  'plan',
] as const;
type StepId = (typeof STEPS)[number];

function visible(id: StepId, a: Answers): boolean {
  if (id === 'target') return a.goal === 'fatloss' || a.goal === 'muscle';
  return true;
}

function nextIndex(from: number, dir: 1 | -1, a: Answers): number {
  let i = from + dir;
  while (i > 0 && i < STEPS.length - 1 && !visible(STEPS[i], a)) i += dir;
  return Math.max(0, Math.min(STEPS.length - 1, i));
}

const SEX_OPTIONS: { value: Sex; label: string; detail: string }[] = [
  { value: 'male', label: 'Male', detail: 'Used only to calculate your calories' },
  { value: 'female', label: 'Female', detail: 'Used only to calculate your calories' },
];
const UNIT_OPTIONS: { value: Units; label: string; detail: string }[] = [
  { value: 'kg', label: 'Metric', detail: 'Kilograms and centimetres' },
  { value: 'lb', label: 'Imperial', detail: 'Pounds, feet and inches' },
];
const KIT_OPTIONS: { value: Kit; label: string }[] = [
  { value: 'pullupbar', label: 'Pull-up bar' },
  { value: 'kettlebell', label: 'Kettlebell' },
  { value: 'bands', label: 'Resistance bands' },
  { value: 'jumprope', label: 'Jump rope' },
];
const FOCUS_OPTIONS: { value: FocusArea; label: string }[] = [
  { value: 'chest', label: 'Chest' },
  { value: 'back', label: 'Back' },
  { value: 'shoulders', label: 'Shoulders' },
  { value: 'arms', label: 'Arms' },
  { value: 'abs', label: 'Abs' },
  { value: 'legs', label: 'Legs' },
  { value: 'glutes', label: 'Glutes' },
];
const LIMIT_OPTIONS: { value: Limitation; label: string }[] = [
  { value: 'knees', label: 'Knees' },
  { value: 'lowerback', label: 'Lower back' },
  { value: 'shoulders', label: 'Shoulders' },
  { value: 'wrists', label: 'Wrists' },
];
const DAY_OPTIONS = [2, 3, 4, 5, 6].map((d) => ({ value: d, label: `${d} days` }));
const MINUTE_OPTIONS = [20, 30, 45, 60, 75, 90].map((m) => ({ value: m, label: `${m} min` }));
const MEAL_OPTIONS = [3, 4, 5].map((m) => ({ value: m, label: `${m} meals` }));

function feetInches(cm: number): string {
  const inches = Math.round(cm / 2.54);
  return `${Math.floor(inches / 12)}′ ${inches % 12}″`;
}

function buildProfile(a: Answers, heroName: string, plan: string): Profile {
  return {
    heroName,
    hair: a.look.hair,
    hairColor: a.look.hairColor,
    skin: a.look.skin,
    goal: a.goal,
    experience: a.experience,
    daysPerWeek: a.daysPerWeek,
    sessionMinutes: a.sessionMinutes,
    equipment: a.equipment,
    units: a.units,
    restSeconds: 90,
    createdAt: Date.now(),
    sex: a.sex,
    birthYear: new Date().getFullYear() - a.age,
    heightCm: a.heightCm,
    targetWeightKg: a.targetKg,
    activity: a.activity,
    focus: a.focus,
    limits: a.limits,
    kit: a.kit,
    diet: a.diet,
    mealsPerDay: a.mealsPerDay,
    coachStyle: a.coachStyle,
    coachVoice: a.coachVoice,
    adult: a.adult,
    photoEvery: a.photoEvery,
    programId: plan,
    autoWarmup: true,
    reminders: a.reminderHour !== null,
    reminderHour: a.reminderHour ?? 18,
  };
}

export default function OnboardingScreen() {
  const [a, setA] = useState<Answers>(START);
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [photos, setPhotos] = useState(0);

  const id = STEPS[step];
  // Body weight starts as a typical weight for the height; the player can change it.
  const weightKg = a.weightTouched ? a.weightKg : typicalWeightKg(a.sex, a.heightCm, a.age);
  const heroName = a.name.trim() || 'Kai';
  const look = { ...DEFAULT_LOOK, hair: a.look.hair, hairColor: hairColorHex(a.look.hairColor), skin: skinHex(a.look.skin) };
  const questionSteps = STEPS.filter((s) => s !== 'intro' && visible(s, a));
  const questionNumber = questionSteps.indexOf(id) + 1;

  const recommended = useMemo(
    () =>
      recommendPrograms(
        { goal: a.goal, experience: a.experience, daysPerWeek: a.daysPerWeek, sessionMinutes: a.sessionMinutes, equipment: a.equipment, kit: a.kit, focus: a.focus },
        3,
      ),
    [a.goal, a.experience, a.daysPerWeek, a.sessionMinutes, a.equipment, a.kit, a.focus],
  );
  const plan = a.plan || recommended[0]?.id || 'custom';
  const targets = nutritionTargets({
    sex: a.sex,
    age: a.age,
    heightCm: a.heightCm,
    weightKg,
    activity: a.activity,
    goal: a.goal,
    experience: a.experience,
    daysPerWeek: a.daysPerWeek,
    sessionMinutes: a.sessionMinutes,
  });

  const go = (dir: 1 | -1, answers = a) => setStep((s) => nextIndex(s, dir, answers));
  /** Save an answer and move on (single-choice questions). */
  const choose = (patch: Partial<Answers>) => {
    const next = { ...a, ...patch };
    setA(next);
    setTimeout(() => go(1, next), 160);
  };
  const set = (patch: Partial<Answers>) => setA((prev) => ({ ...prev, ...patch }));

  const finish = async () => {
    setSaving(true);
    const profile = buildProfile(a, heroName, plan);
    const program = programById(plan);
    const days = program
      ? programToDays(program, builtInExercise, a.limits)
      : swapPlannedDays(buildCampaign(profile, builtInExercise), builtInExercise, a.limits);
    await saveProfile(profile);
    await addBodyWeight(weightKg);
    await saveEquippedGear({ ...STARTING_GEAR });
    await replaceCampaign(days);
    void prefetchGifs(days.flatMap((d) => d.exercises.map((e) => e.exerciseId)));
    bumpData();
    router.replace('/');
  };

  // ——— the screen around each question ———
  const frame = (
    title: string,
    body: React.ReactNode,
    { subtitle, footer }: { subtitle?: string; footer?: React.ReactNode } = {},
  ) => (
    <Screen footer={footer}>
      <View style={styles.top}>
        <IconButton label="Back" icon="back" onPress={() => go(-1)} />
        <View style={{ flex: 1, gap: 4 }}>
          <Label>{`Question ${questionNumber} of ${questionSteps.length}`}</Label>
          <Bar fraction={questionNumber / questionSteps.length} color={colors.ink} accessibilityLabel="Setup progress" />
        </View>
      </View>
      <View style={{ gap: 4 }}>
        <Title size={32}>{title}</Title>
        {subtitle ? <Txt color={colors.muted}>{subtitle}</Txt> : null}
      </View>
      {body}
    </Screen>
  );
  const next = (label = 'Next', disabled = false) => <Button label={label} size="lg" disabled={disabled} onPress={() => go(1)} />;

  const heroPanel = (height = 220) => (
    <NightPanel height={height} accessibilityLabel={`${heroName}, your hero`}>
      <View style={styles.heroArt} pointerEvents="none">
        <HeroArt look={look} width={height * 1.03} />
      </View>
      <View style={styles.nameTag}>
        <Label color={colors.onNightMuted}>Your hero</Label>
        <Title size={34} color={colors.onNight} numberOfLines={1} adjustsFontSizeToFit>
          {heroName.toUpperCase()}
        </Title>
        <Label color={colors.gold} size={14} style={{ letterSpacing: 1.4 }}>
          Strength · Beginner
        </Label>
      </View>
    </NightPanel>
  );

  switch (id) {
    case 'intro':
      return (
        <Screen footer={<Button label="Let's go" size="lg" icon="play" onPress={() => go(1)} />}>
          <View style={{ gap: 4, marginTop: 8 }}>
            <Label>Welcome</Label>
            <Title size={38}>Every rep levels you up</Title>
            <Txt color={colors.muted}>
              Answer a few quick questions, one at a time. We use them to build your training plan, your daily food targets
              and your coach. About two minutes.
            </Txt>
          </View>
          {heroPanel()}
          <Note title="Private by default">Your answers, workouts and photos are stored on this phone only.</Note>
        </Screen>
      );

    case 'name':
      return frame(
        'What should we call your hero?',
        <>
          {heroPanel(200)}
          <Field value={a.name} onChangeText={(name) => set({ name })} placeholder="Kai" maxLength={20} autoCapitalize="words" autoFocus accessibilityLabel="Hero name" />
        </>,
        { subtitle: 'Your real name or a hero name. You can change it later.', footer: next() },
      );

    case 'look':
      return frame(
        'Make them look like you',
        <>
          {heroPanel(200)}
          <HeroLookPicker value={a.look} onChange={(lookChoice) => set({ look: lookChoice })} />
        </>,
        { subtitle: 'Your hero grows stronger as you do.', footer: next() },
      );

    case 'goal':
      return frame('What is your main goal?', <OptionList options={GOAL_OPTIONS} value={a.goal} onChange={(goal) => choose({ goal })} />, {
        subtitle: 'This sets your reps, your program and your calories.',
      });

    case 'sex':
      return frame('Your body', <OptionList options={SEX_OPTIONS} value={a.sex} onChange={(sex) => choose({ sex })} />, {
        subtitle: 'Men and women burn energy a little differently, so we need this for the calorie maths.',
      });

    case 'units':
      return frame('Which units do you use?', <OptionList options={UNIT_OPTIONS} value={a.units} onChange={(units) => choose({ units })} />);

    case 'age':
      return frame(
        'How old are you?',
        <BigNumber label="age" value={a.age} unit="years" min={13} max={90} onChange={(age) => set({ age })} />,
        { subtitle: 'Energy needs drop a little each decade.', footer: next() },
      );

    case 'height':
      return frame(
        'How tall are you?',
        a.units === 'kg' ? (
          <BigNumber label="height" value={a.heightCm} unit="cm" min={120} max={230} onChange={(heightCm) => set({ heightCm })} />
        ) : (
          <BigNumber
            label="height"
            value={Math.round(a.heightCm / 2.54)}
            unit="inches"
            min={48}
            max={90}
            hint={feetInches(a.heightCm)}
            onChange={(inches) => set({ heightCm: Math.round(inches * 2.54) })}
          />
        ),
        { footer: next() },
      );

    case 'weight':
      return frame(
        'What do you weigh today?',
        <BigNumber
          label="body weight"
          value={Math.round(kgToDisplay(weightKg, a.units) * 10) / 10}
          unit={a.units}
          min={a.units === 'kg' ? 30 : 66}
          max={a.units === 'kg' ? 300 : 660}
          step={a.units === 'kg' ? 0.5 : 1}
          onChange={(v) => set({ weightKg: Math.round(displayToKg(v, a.units) * 10) / 10, weightTouched: true })}
        />,
        {
          subtitle: a.weightTouched
            ? 'This is your starting point. The scale is one number; photos and strength tell the rest.'
            : 'We filled in a typical weight for your height. Change it if you know yours.',
          footer: next(),
        },
      );

    case 'target': {
      const fallback = a.goal === 'fatloss' ? weightKg - 5 : weightKg + 3;
      const target = a.targetKg ?? fallback;
      return frame(
        'Do you have a target weight?',
        <BigNumber
          label="target weight"
          value={Math.round(kgToDisplay(target, a.units) * 10) / 10}
          unit={a.units}
          min={a.units === 'kg' ? 30 : 66}
          max={a.units === 'kg' ? 300 : 660}
          step={a.units === 'kg' ? 0.5 : 1}
          onChange={(v) => set({ targetKg: Math.round(displayToKg(v, a.units) * 10) / 10 })}
        />,
        {
          subtitle:
            a.goal === 'fatloss'
              ? 'A healthy pace is about 0.5–1% of your body weight per week.'
              : 'Lean muscle comes slowly: about 0.25–0.5 kg a month is great.',
          footer: (
            <View style={{ gap: 4 }}>
              <Button
                label="Next"
                size="lg"
                onPress={() => {
                  const answers = { ...a, targetKg: target };
                  setA(answers);
                  go(1, answers);
                }}
              />
              <Button label="No target, just get better" variant="quiet" onPress={() => choose({ targetKg: null })} />
            </View>
          ),
        },
      );
    }

    case 'experience':
      return frame(
        'How much have you trained?',
        <OptionList options={EXPERIENCE_OPTIONS} value={a.experience} onChange={(experience) => choose({ experience })} />,
      );

    case 'where':
      return frame(
        'Where will you train?',
        <OptionList options={EQUIPMENT_OPTIONS} value={a.equipment} onChange={(equipment) => choose({ equipment })} />,
        { subtitle: 'Travelling a lot? Pick "No equipment": there are hotel-room programs.' },
      );

    case 'kit':
      return frame('Any extra kit?', <MultiChoice options={KIT_OPTIONS} value={a.kit} onChange={(kit) => set({ kit })} />, {
        subtitle: 'Pick all you have. This unlocks more programs. Skip if none.',
        footer: next(a.kit.length === 0 ? 'None, next' : 'Next'),
      });

    case 'days':
      return frame(
        'How many days a week can you train?',
        <ChipChoice options={DAY_OPTIONS} value={a.daysPerWeek} onChange={(daysPerWeek) => choose({ daysPerWeek })} />,
        { subtitle: 'Be honest: 3 days you actually do beat 6 days you skip.' },
      );

    case 'minutes':
      return frame(
        'How long is one workout?',
        <ChipChoice options={MINUTE_OPTIONS} value={a.sessionMinutes} onChange={(sessionMinutes) => choose({ sessionMinutes })} />,
      );

    case 'focus':
      return frame('Any areas you want to grow most?', <MultiChoice options={FOCUS_OPTIONS} value={a.focus} onChange={(focus) => set({ focus })} />, {
        subtitle: 'Optional. We still train your whole body.',
        footer: next(a.focus.length === 0 ? 'Whole body, next' : 'Next'),
      });

    case 'limits':
      return frame(
        'Anything that hurts or needs care?',
        <>
          <MultiChoice options={LIMIT_OPTIONS} value={a.limits} onChange={(limits) => set({ limits })} />
          {a.limits.length > 0 ? (
            <Note title="We will swap exercises">
              Moves that often bother these joints get replaced with gentler ones. This is not medical advice: if something
              hurts, stop and see a doctor or physio.
            </Note>
          ) : null}
        </>,
        { footer: next(a.limits.length === 0 ? 'Nothing, next' : 'Next') },
      );

    case 'activity':
      return frame(
        'How active are you outside the gym?',
        <OptionList options={ACTIVITY_OPTIONS} value={a.activity} onChange={(activity) => choose({ activity })} />,
        { subtitle: 'Your daily steps burn more than most people think.' },
      );

    case 'diet':
      return frame('How do you eat?', <OptionList options={DIET_OPTIONS} value={a.diet} onChange={(diet) => choose({ diet })} />, {
        subtitle: 'Your daily meal plan only uses foods that fit.',
      });

    case 'meals':
      return frame(
        'How many meals a day suit you?',
        <ChipChoice options={MEAL_OPTIONS} value={a.mealsPerDay} onChange={(mealsPerDay) => choose({ mealsPerDay })} />,
        { subtitle: 'Snacks count as meals. Total food matters more than timing.' },
      );

    case 'coach': {
      const sample = coachLine(a.coachStyle === 'savage' && !a.adult ? 'hype' : a.coachStyle, 'welcome', heroName, 0);
      return frame(
        'Pick your coach',
        <>
          <OptionList
            options={COACH_STYLES}
            value={a.coachStyle}
            onChange={(coachStyle) => {
              if (coachStyle === 'savage' && !a.adult) {
                confirm({
                  title: 'Are you 18 or older?',
                  message: 'The Savage coach swears a lot. Only for adults.',
                  confirmText: 'Yes, I am 18+',
                  onConfirm: () => set({ coachStyle, adult: true }),
                });
                return;
              }
              set({ coachStyle });
            }}
          />
          <Card gap={8}>
            <Label>Your coach says</Label>
            <Txt size={16} weight="bold">{`“${sample}”`}</Txt>
            <View style={styles.between}>
              <ChipChoice
                options={[
                  { value: 'off', label: 'Text only' },
                  { value: 'on', label: 'Speak out loud' },
                ]}
                value={a.coachVoice ? 'on' : 'off'}
                onChange={(v) => set({ coachVoice: v === 'on' })}
              />
              <Button label="Hear it" size="sm" variant="secondary" icon="play" onPress={() => speak(sample, a.coachStyle === 'savage' && !a.adult ? 'hype' : a.coachStyle)} />
            </View>
          </Card>
        </>,
        { subtitle: 'The coach talks to you during workouts. Change it any time in settings.', footer: next() },
      );
    }

    case 'photos':
      return frame(
        'Take a “before” photo?',
        <>
          <Txt>
            In a month you will not remember how you look today. A quick photo now makes your progress easy to see later. Photos
            stay on your phone.
          </Txt>
          <Button
            label={photos > 0 ? `Saved ${photos}. Take another` : 'Take my first photo'}
            variant="secondary"
            icon="plus"
            onPress={() => void addPhoto('front', weightKg).then((ok) => ok && setPhotos((n) => n + 1))}
          />
          <Button
            label="Pick from gallery"
            variant="quiet"
            onPress={() => void addPhoto('front', weightKg, 'gallery').then((ok) => ok && setPhotos((n) => n + 1))}
          />
          <View style={{ gap: 8 }}>
            <Label>Remind me to take a new one</Label>
            <ChipChoice options={PHOTO_EVERY_OPTIONS} value={a.photoEvery} onChange={(photoEvery) => set({ photoEvery })} />
          </View>
        </>,
        { footer: next(photos > 0 ? 'Next' : 'Skip for now') },
      );

    case 'reminders':
      return frame(
        'Want a nudge on training days?',
        <>
          <ChipChoice
            options={[7, 12, 17, 18, 19, 20].map((h) => ({ value: h, label: `${h}:00` }))}
            value={a.reminderHour ?? -1}
            onChange={async (hour) => {
              const ok = await askReminderPermission();
              choose({ reminderHour: ok ? hour : null });
            }}
          />
          <Txt size={13} color={colors.muted}>
            We remind you on training days, warn you the day before your streak would break, and on photo days. Nothing
            else. Change it any time in settings.
          </Txt>
        </>,
        { footer: <Button label="No reminders" variant="secondary" size="lg" onPress={() => choose({ reminderHour: null })} /> },
      );

    case 'plan': {
      const options = [
        ...recommended.map((p, i) => ({
          value: p.id,
          label: i === 0 ? `${p.name} · best match` : p.name,
          detail: `${p.daysPerWeek} days · ${p.minutes} min · ${p.summary}`,
        })),
        {
          value: 'custom',
          label: 'Built from my answers',
          detail: `${a.daysPerWeek} days · ${a.sessionMinutes} min · a plan made only from your answers`,
        },
      ];
      const weekly = targets.weeklyChangeKg;
      return (
        <Screen
          footer={
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Button label="Back" variant="secondary" size="lg" onPress={() => go(-1)} />
              <Button label={saving ? 'Saving…' : 'Start'} size="lg" icon="play" disabled={saving} onPress={() => void finish()} style={{ flex: 1 }} />
            </View>
          }
        >
          <View style={{ gap: 4, marginTop: 8 }}>
            <Label>Your plan</Label>
            <Title size={34}>{`Ready, ${heroName}`}</Title>
          </View>
          <Card gap={6}>
            <Label>Eat each day</Label>
            <Title size={40}>{`${formatNumber(targets.kcal)} kcal`}</Title>
            <Txt>{`Protein ${targets.proteinG} g · Carbs ${targets.carbsG} g · Fat ${targets.fatG} g · Water ${(targets.waterMl / 1000).toFixed(1)} L`}</Txt>
            <Txt size={13} color={colors.muted}>
              {weekly < 0
                ? `About ${Math.abs(weekly)} kg less per week. Your daily meal plan is in Food on the home screen.`
                : weekly > 0
                  ? `About ${weekly} kg more per week, mostly muscle if you train hard.`
                  : 'Enough to keep your weight while you get fitter.'}
            </Txt>
          </Card>
          <View style={{ gap: 8 }}>
            <Label>Choose your program</Label>
            <OptionList options={options} value={plan} onChange={(p) => set({ plan: p })} />
            <Txt size={13} color={colors.muted}>
              More programs (home, travel, kettlebell, cardio, mobility) are in Train → Programs.
            </Txt>
          </View>
          <Note title="Train smart">
            This app is not medical advice. If you have an injury or a health condition, check with a doctor before you start,
            and skip any exercise that hurts.
          </Note>
        </Screen>
      );
    }
  }
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  heroArt: { position: 'absolute', right: -4, bottom: -60 },
  nameTag: { position: 'absolute', left: 16, top: 14, width: 170, gap: 2 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' },
});
