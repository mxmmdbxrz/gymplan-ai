/**
 * Local reminders (training day, streak at risk, photo day). They are
 * scheduled on the phone itself, nothing is sent to a server. The plan is
 * rebuilt whenever the app's data changes, so finished days get no nag.
 */
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications/build/NotificationChannelManager.types';
import { Platform } from 'react-native';

import { effectiveStyle } from '@/game/coach';
import { planReminders } from '@/game/reminders';
import { dayStreak } from '@/game/streak';

import type { GameData } from './gameData';
import { daysUntilPhoto } from './photos';

const CHANNEL = 'reminders';
let configured = false;

function configure() {
  if (configured || Platform.OS === 'web') return;
  configured = true;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
  });
  if (Platform.OS === 'android') {
    void Notifications.setNotificationChannelAsync(CHANNEL, { name: 'Reminders', importance: AndroidImportance.DEFAULT }).catch(
      () => undefined,
    );
  }
}

/** Asks for permission (shows the system dialog once). Returns true when allowed. */
export async function askReminderPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  configure();
  try {
    const current = await Notifications.getPermissionsAsync();
    if (current.granted) return true;
    const asked = await Notifications.requestPermissionsAsync();
    return asked.granted;
  } catch {
    return false;
  }
}

let lastKey = '';

/** Cancels and reschedules the next week of reminders from the current data. */
export async function rescheduleReminders(data: GameData): Promise<void> {
  if (Platform.OS === 'web') return;
  const profile = data.profile;
  configure();
  try {
    if (!profile?.reminders) {
      if (lastKey !== 'off') await Notifications.cancelAllScheduledNotificationsAsync();
      lastKey = 'off';
      return;
    }
    const permission = await Notifications.getPermissionsAsync();
    if (!permission.granted) return;
    const workoutTimes = data.workouts.map((w) => w.startedAt);
    const plan = planReminders({
      now: data.now,
      workoutTimes,
      daysPerWeek: profile.daysPerWeek,
      hour: profile.reminderHour ?? 18,
      streakDays: dayStreak(workoutTimes, profile.daysPerWeek, data.now).days,
      photoDueInDays: daysUntilPhoto(data.photos, profile.photoEvery, data.now),
      style: effectiveStyle(profile.coachStyle, profile.adult),
      name: profile.heroName?.trim() || 'Hero',
    });
    const key = JSON.stringify(plan.map((r) => [r.at, r.kind]));
    if (key === lastKey) return;
    lastKey = key;
    await Notifications.cancelAllScheduledNotificationsAsync();
    for (const r of plan) {
      await Notifications.scheduleNotificationAsync({
        content: { title: r.title, body: r.body, data: { kind: r.kind } },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(r.at), channelId: CHANNEL },
      });
    }
  } catch {
    // Reminders are a nice extra; never break the app over them.
  }
}
