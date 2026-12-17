/**
 * Progress photos: take one with the camera (or pick from the gallery), keep a
 * private copy in the app's own folder, and remember it in the database.
 * Photos never leave the phone.
 */
import { Directory, File, Paths } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';

import { notify } from '@/components/dialogs';
import { newId } from '@/db/db';
import { addProgressPhoto, deleteProgressPhoto } from '@/db/repo';
import type { PhotoPose, ProgressPhoto } from '@/db/types';
import type { PhotoEvery } from '@/game/types';

import { bumpData } from './gameData';

const DAY = 24 * 60 * 60 * 1000;

async function keepCopy(uri: string): Promise<string> {
  if (Platform.OS === 'web') return uri;
  const dir = new Directory(Paths.document, 'progress-photos');
  dir.create({ idempotent: true, intermediates: true });
  const target = new File(dir, `${newId()}.jpg`);
  await new File(uri).copy(target);
  return target.uri;
}

/** Opens the camera (or the gallery) and saves the photo. Returns true if one was saved. */
export async function addPhoto(pose: PhotoPose, weightKg: number | null, source: 'camera' | 'gallery' = 'camera'): Promise<boolean> {
  try {
    let result: ImagePicker.ImagePickerResult;
    if (source === 'camera') {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        notify('Camera is off', 'Allow camera access in your phone settings, or pick a photo from the gallery.');
        return false;
      }
      result = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.7 });
    } else {
      result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7 });
    }
    if (result.canceled || result.assets.length === 0) return false;
    const uri = await keepCopy(result.assets[0].uri);
    await addProgressPhoto({ takenAt: Date.now(), pose, uri, weightKg });
    bumpData();
    return true;
  } catch (e) {
    notify('Could not save the photo', e instanceof Error ? e.message : String(e));
    return false;
  }
}

export async function removePhoto(photo: ProgressPhoto): Promise<void> {
  await deleteProgressPhoto(photo.id);
  if (Platform.OS !== 'web') {
    try {
      new File(photo.uri).delete();
    } catch {
      // already gone
    }
  }
  bumpData();
}

/** Deletes every saved photo file (used by "Delete all my data"). */
export function deleteAllPhotoFiles(): void {
  if (Platform.OS === 'web') return;
  try {
    const dir = new Directory(Paths.document, 'progress-photos');
    if (dir.exists) dir.delete();
  } catch {
    // nothing to delete
  }
}

export function photoIntervalDays(every: PhotoEvery | undefined): number | null {
  if (every === 'week') return 7;
  if (every === 'month') return 30;
  if (every === 'off') return null;
  return 30;
}

/** Days until the next photo is due (0 or less = due now), or null when reminders are off. */
export function daysUntilPhoto(photos: Pick<ProgressPhoto, 'takenAt'>[], every: PhotoEvery | undefined, now: number): number | null {
  const interval = photoIntervalDays(every);
  if (interval === null) return null;
  if (photos.length === 0) return 0;
  const last = Math.max(...photos.map((p) => p.takenAt));
  return Math.ceil((last + interval * DAY - now) / DAY);
}

export const PHOTO_EVERY_OPTIONS: { value: PhotoEvery; label: string }[] = [
  { value: 'week', label: 'Every week' },
  { value: 'month', label: 'Every month' },
  { value: 'off', label: 'No reminders' },
];

export const POSES: { value: PhotoPose; label: string; tip: string }[] = [
  { value: 'front', label: 'Front', tip: 'Face the camera, arms relaxed by your sides.' },
  { value: 'side', label: 'Side', tip: 'Turn 90°, stand tall, arms relaxed.' },
  { value: 'back', label: 'Back', tip: 'Back to the camera, arms relaxed.' },
];
