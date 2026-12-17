/**
 * The "how to" demo for an exercise: the licensed GIF when we have one,
 * otherwise the drawn moving figure (works for every exercise, offline).
 */
import { Image } from 'expo-image';
import { useState } from 'react';
import { View } from 'react-native';

import type { ExerciseInfo } from '@/game/types';
import { gifUrlFor } from '@/library/gifs';

import { ExerciseAnimation } from './ExerciseAnimation';
import { colors, LINE } from './theme';

export function ExerciseMedia({
  exercise,
  height = 220,
}: {
  exercise: Pick<ExerciseInfo, 'id' | 'name' | 'category' | 'primary' | 'equipment'> & { force?: string | null };
  height?: number;
}) {
  const gif = gifUrlFor(exercise.id);
  const [failed, setFailed] = useState(false);
  if (!gif || failed) return <ExerciseAnimation exercise={exercise} height={height} />;
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={`Animation showing how to do ${exercise.name}`}
      style={{ height, borderWidth: LINE, borderColor: colors.ink, backgroundColor: colors.white }}
    >
      <Image source={{ uri: gif }} style={{ width: '100%', height: '100%' }} contentFit="contain" cachePolicy="disk" onError={() => setFailed(true)} />
    </View>
  );
}
