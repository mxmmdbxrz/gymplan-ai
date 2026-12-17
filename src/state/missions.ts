/** Starting missions: one active workout at a time. */
import { router } from 'expo-router';

import { choose } from '@/components/dialogs';
import type { Routine, WorkoutDraft } from '@/db/types';

import { draftFromRoutine, emptyDraft, useActiveWorkout } from './activeWorkout';

async function begin(build: () => Promise<WorkoutDraft> | WorkoutDraft) {
  const draft = await build();
  useActiveWorkout.getState().start(draft);
  router.push('/mission');
}

/** Starts a new mission, or asks first if one is already in progress. */
function startOrAsk(build: () => Promise<WorkoutDraft> | WorkoutDraft) {
  const current = useActiveWorkout.getState().draft;
  if (!current) {
    void begin(build);
    return;
  }
  choose('Mission in progress', `"${current.name}" is still running. What do you want to do?`, [
    { text: 'Continue it', onPress: () => router.push('/mission') },
    {
      text: 'Discard it and start the new one',
      destructive: true,
      onPress: () => {
        void useActiveWorkout
          .getState()
          .discard()
          .then(() => begin(build));
      },
    },
  ]);
}

export const startRoutine = (routine: Routine) => startOrAsk(() => draftFromRoutine(routine));
export const startEmpty = () => startOrAsk(() => emptyDraft());
