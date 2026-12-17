/** Rebuild the campaign with new answers (from Train or Settings). */
import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';

import { CampaignPreview } from '@/components/CampaignPreview';
import { BackBar, Button, Header, Label, Loading, Screen, Txt } from '@/components/ui';
import { confirm } from '@/components/dialogs';
import { colors } from '@/components/theme';
import { TrainingQuestions } from '@/components/TrainingQuestions';
import { getProfile, replaceCampaign, saveProfile } from '@/db/repo';
import { buildCampaign, type CampaignInput } from '@/game/campaign';
import { swapPlannedDays } from '@/game/programs';
import type { Profile } from '@/game/types';
import { builtInExercise } from '@/library/exercises';
import { bumpData } from '@/state/gameData';

export default function CampaignScreen() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [answers, setAnswers] = useState<CampaignInput | null>(null);

  useEffect(() => {
    void getProfile().then((p) => {
      if (!p) {
        router.replace('/onboarding');
        return;
      }
      setProfile(p);
      setAnswers({
        goal: p.goal,
        experience: p.experience,
        daysPerWeek: p.daysPerWeek,
        sessionMinutes: p.sessionMinutes,
        equipment: p.equipment,
      });
    });
  }, []);

  const limits = profile?.limits;
  const campaign = useMemo(
    () => (answers ? swapPlannedDays(buildCampaign(answers, builtInExercise), builtInExercise, limits ?? []) : []),
    [answers, limits],
  );

  if (!profile || !answers) return <Loading />;

  const save = () => {
    confirm({
      title: 'Start a new campaign?',
      message: 'Your missions are replaced. Your history and records stay.',
      confirmText: 'Start it',
      onConfirm: async () => {
        await saveProfile({ ...profile, ...answers, programId: 'custom' });
        await replaceCampaign(campaign);
        bumpData();
        router.back();
      },
    });
  };

  return (
    <Screen footer={<Button label="Start new campaign" size="lg" onPress={save} />}>
      <BackBar onBack={() => router.back()} />
      <Header title="New campaign" subtitle="Change your answers and get a fresh plan. History and records stay." />
      <TrainingQuestions value={answers} onChange={setAnswers} />
      <View style={{ gap: 8 }}>
        <Label>Preview</Label>
        <Txt size={13} color={colors.muted}>
          {campaign.length} missions a week
        </Txt>
        <CampaignPreview days={campaign} exerciseById={builtInExercise} />
      </View>
    </Screen>
  );
}
