/** Privacy in plain words: what stays on the phone, what the AI features send, how to delete everything. */
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { View } from 'react-native';

import { aiConfigured } from '@/ai/client';
import { colors } from '@/components/theme';
import { BackBar, Button, Card, Header, Label, Screen, Txt } from '@/components/ui';

const POLICY_URL = process.env.EXPO_PUBLIC_PRIVACY_URL ?? '';

function Section({ title, children }: { title: string; children: string }) {
  return (
    <Card gap={6}>
      <Label>{title}</Label>
      <Txt size={14}>{children}</Txt>
    </Card>
  );
}

export default function PrivacyScreen() {
  return (
    <Screen>
      <BackBar onBack={() => router.back()} />
      <Header title="Privacy" subtitle="Short version. No ads, no tracking, no selling your data." />
      <Section title="Stays on your phone">
        Your answers from setup (including sex, age, height and weight), workouts, food diary, water, progress photos and
        settings are stored only on this phone. There is no account and no cloud copy.
      </Section>
      {aiConfigured() ? (
        <Section title="AI coach and food calculator">
          Only when you use them: your message, a short summary of your training and food data, and what the coach
          remembers about you (or your meal photo or description) are sent to our AI server and to Anthropic (Claude) to
          write the answer. Our server keeps only counts of requests for cost and abuse limits, not your messages or photos.
        </Section>
      ) : null}
      <Section title="Exercise pictures">
        Demo photos of exercises are loaded from a public exercise database on GitHub the first time you open them, so GitHub
        sees a normal web request from your phone.
      </Section>
      <Section title="Reminders">
        Reminders are scheduled on the phone itself. Nothing is sent anywhere to show them.
      </Section>
      <Section title="Delete everything">
        Settings → Delete all my data removes everything from this phone, including photos. Uninstalling the app does the
        same.
      </Section>
      <Section title="Health">
        This app is not medical advice. If something hurts, stop and see a doctor or physio. The Savage coach style swears
        and is for adults only.
      </Section>
      {POLICY_URL ? (
        <View>
          <Button label="Full privacy policy" variant="secondary" onPress={() => void WebBrowser.openBrowserAsync(POLICY_URL)} />
        </View>
      ) : null}
      <Txt size={12} color={colors.muted}>
        Questions: use the contact address on the app’s store page.
      </Txt>
    </Screen>
  );
}
