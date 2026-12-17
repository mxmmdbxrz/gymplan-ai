/**
 * Progress photos: take front / side / back photos every week or month and
 * compare your first one with your latest. Stored on this phone only.
 */
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';

import { confirm } from '@/components/dialogs';
import { ChipChoice } from '@/components/forms';
import { colors, LINE } from '@/components/theme';
import { BackBar, Button, Card, Header, Label, Loading, Note, Screen, Txt } from '@/components/ui';
import { saveProfile } from '@/db/repo';
import type { PhotoPose, ProgressPhoto } from '@/db/types';
import { formatWeight } from '@/game/units';
import { shortDate } from '@/state/derived';
import { bumpData, useGameData } from '@/state/gameData';
import { addPhoto, daysUntilPhoto, PHOTO_EVERY_OPTIONS, POSES, removePhoto } from '@/state/photos';

export default function PhotosScreen() {
  const { data, error } = useGameData();
  const { width } = useWindowDimensions();
  const [pose, setPose] = useState<PhotoPose>('front');
  const [beforeId, setBeforeId] = useState<string | null>(null);
  if (!data) return <Loading error={error} />;
  const profile = data.profile;
  const units = profile?.units ?? 'kg';
  const weightKg = data.bodyWeights.at(-1)?.weightKg ?? null;
  const due = daysUntilPhoto(data.photos, profile?.photoEvery, data.now);
  const ofPose = data.photos.filter((p) => p.pose === pose);
  const before = ofPose.find((p) => p.id === beforeId) ?? ofPose[0];
  const after = ofPose.at(-1);
  const half = (Math.min(width, 520) - 36 - 8) / 2;
  const thumb = (Math.min(width, 520) - 36 - 16) / 3;
  const tip = POSES.find((p) => p.value === pose)?.tip;

  const remove = (photo: ProgressPhoto) =>
    confirm({
      title: 'Delete this photo?',
      message: 'It is removed from this phone. This can’t be undone.',
      confirmText: 'Delete',
      destructive: true,
      onConfirm: () => void removePhoto(photo),
    });

  const caption = (p: ProgressPhoto) => `${shortDate(p.takenAt)}${p.weightKg !== null ? ` · ${formatWeight(p.weightKg, units)}` : ''}`;

  return (
    <Screen>
      <BackBar onBack={() => router.back()} />
      <Header
        title="Progress photos"
        subtitle={
          due === null
            ? 'Reminders are off.'
            : due <= 0
              ? 'Time for a new photo. Same place, same light, same pose.'
              : `Next photo in ${due} ${due === 1 ? 'day' : 'days'}.`
        }
      />

      <ChipChoice options={POSES} value={pose} onChange={setPose} />
      <Txt size={13} color={colors.muted}>
        {tip}
      </Txt>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Button label="Take photo" icon="plus" onPress={() => void addPhoto(pose, weightKg)} style={{ flex: 1 }} />
        <Button label="Gallery" variant="secondary" onPress={() => void addPhoto(pose, weightKg, 'gallery')} />
      </View>

      {before && after && before.id !== after.id ? (
        <Card gap={8}>
          <Label>Before and now</Label>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {[before, after].map((p, i) => (
              <View key={p.id} style={{ gap: 4 }}>
                <Image source={{ uri: p.uri }} style={[styles.photo, { width: half, height: half * 1.33 }]} contentFit="cover" />
                <Label size={11}>{i === 0 ? 'Before' : 'Now'}</Label>
                <Txt size={12} color={colors.muted}>
                  {caption(p)}
                </Txt>
              </View>
            ))}
          </View>
          {before.weightKg !== null && after.weightKg !== null ? (
            <Txt size={14} weight="bold">
              {(() => {
                const diff = after.weightKg - before.weightKg;
                if (Math.abs(diff) < 0.05) return 'Same weight — look at the shape, not the scale.';
                return `${diff > 0 ? '↑ +' : '↓ '}${formatWeight(Math.abs(diff), units)} since the first photo`;
              })()}
            </Txt>
          ) : null}
          <Txt size={12} color={colors.muted}>
            Tap any photo below to compare it with the newest one.
          </Txt>
        </Card>
      ) : ofPose.length === 1 ? (
        <Note title="One photo so far">Take the next one later and they appear side by side here.</Note>
      ) : null}

      {ofPose.length > 0 ? (
        <View style={{ gap: 8 }}>
          <Label>{`${POSES.find((p) => p.value === pose)?.label} photos · ${ofPose.length}`}</Label>
          <View style={styles.grid}>
            {[...ofPose].reverse().map((p) => (
              <Pressable
                key={p.id}
                accessibilityRole="button"
                accessibilityLabel={`Photo from ${shortDate(p.takenAt)}. Tap to compare, hold to delete.`}
                onPress={() => setBeforeId(p.id)}
                onLongPress={() => remove(p)}
                style={{ gap: 2 }}
              >
                <Image
                  source={{ uri: p.uri }}
                  style={[styles.photo, { width: thumb, height: thumb * 1.33 }, p.id === before?.id ? { borderWidth: 3 } : null]}
                  contentFit="cover"
                />
                <Txt size={11} color={colors.muted}>
                  {shortDate(p.takenAt)}
                </Txt>
              </Pressable>
            ))}
          </View>
        </View>
      ) : null}

      <View style={{ gap: 8 }}>
        <Label>Remind me</Label>
        <ChipChoice
          options={PHOTO_EVERY_OPTIONS}
          value={profile?.photoEvery ?? 'month'}
          onChange={async (photoEvery) => {
            if (!profile) return;
            await saveProfile({ ...profile, photoEvery });
            bumpData();
          }}
        />
      </View>
      <Note title="Private">
        Photos are saved inside the app on this phone. They are not uploaded anywhere and are deleted if you delete the app
        or your data.
      </Note>
    </Screen>
  );
}

const styles = StyleSheet.create({
  photo: { borderWidth: LINE, borderColor: colors.ink, backgroundColor: colors.track },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
