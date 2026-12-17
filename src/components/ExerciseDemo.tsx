/**
 * How to do an exercise: the dataset's two pictures (start and end position)
 * shown one after the other, like a slow animation. Loaded from the internet
 * once, then cached on the phone by expo-image.
 */
import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { demoImageUrls, type LibraryExercise } from '@/library/exercises';

import { colors, LINE } from './theme';
import { Label, Txt } from './ui';

export function ExerciseDemo({ exercise, height = 220 }: { exercise: Pick<LibraryExercise, 'id' | 'hasImages' | 'name'>; height?: number }) {
  const urls = demoImageUrls(exercise);
  const [frame, setFrame] = useState(0);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (urls.length < 2) return;
    const timer = setInterval(() => setFrame((f) => (f + 1) % 2), 1100);
    return () => clearInterval(timer);
  }, [urls.length]);

  if (urls.length === 0 || failed) {
    return (
      <View style={[styles.box, styles.empty]}>
        <Txt size={13} color={colors.muted}>
          {failed ? 'The demo needs internet the first time. Follow the steps below.' : 'No demo pictures for this exercise yet. Follow the steps below.'}
        </Txt>
      </View>
    );
  }

  return (
    <View style={[styles.box, { height }]} accessible accessibilityRole="image" accessibilityLabel={`${exercise.name}, start and end position`}>
      {urls.map((uri, i) => (
        <Image
          key={uri}
          source={{ uri }}
          style={[StyleSheet.absoluteFill, { opacity: frame === i ? 1 : 0 }]}
          contentFit="contain"
          cachePolicy="disk"
          transition={250}
          onError={() => setFailed(true)}
        />
      ))}
      <View style={styles.badge}>
        <Label size={11} color={colors.paper}>
          {frame === 0 ? 'Start' : 'Finish'}
        </Label>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderWidth: LINE, borderColor: colors.ink, backgroundColor: colors.white, overflow: 'hidden' },
  empty: { padding: 14 },
  badge: { position: 'absolute', left: 8, top: 8, backgroundColor: colors.ink, paddingHorizontal: 8, paddingVertical: 2 },
});
