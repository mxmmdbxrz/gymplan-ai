/** What the first-time weight guess needs: sex, latest body weight, experience. */
import { getProfile, listBodyWeights } from '@/db/repo';
import type { Athlete } from '@/game/startingWeights';

export async function loadAthlete(): Promise<Athlete | null> {
  const [profile, weights] = await Promise.all([getProfile(), listBodyWeights()]);
  const bodyWeightKg = weights.at(-1)?.weightKg;
  if (!profile || !bodyWeightKg) return null;
  // Without a saved sex we use the lighter table: too light is safer than too heavy.
  return { sex: profile.sex ?? 'female', bodyWeightKg, experience: profile.experience };
}
