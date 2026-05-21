import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { DoseLogEntry, Medicine } from '../models/types';
import { clearNotifRef, getNotifRef, setNotifRef } from '../storage/local';
import { dateTimeFrom, formatTime12 } from '../utils/date';

/** Minutes after a scheduled dose before it counts as missed. */
export const MISSED_DELAY_MINUTES = 30;

export const DOSE_CATEGORY = 'DOSE_REMINDER';
export const ACTION_TAKEN = 'TAKEN';
export const ACTION_SKIP = 'SKIP';
const ANDROID_CHANNEL = 'reminders';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

let configured = false;

/** Requests permission and registers the Android channel + action category. */
export async function configureNotifications(): Promise<boolean> {
  if (configured) return true;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL, {
      name: 'Medicine reminders',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#1f8a70',
    });
  }

  if (Device.isDevice) {
    const existing = await Notifications.getPermissionsAsync();
    let status = existing.status;
    if (status !== 'granted') {
      status = (await Notifications.requestPermissionsAsync()).status;
    }
    if (status !== 'granted') return false;
  }

  await Notifications.setNotificationCategoryAsync(DOSE_CATEGORY, [
    {
      identifier: ACTION_TAKEN,
      buttonTitle: 'Taken',
      options: { opensAppToForeground: false },
    },
    {
      identifier: ACTION_SKIP,
      buttonTitle: 'Skip',
      options: { opensAppToForeground: false },
    },
  ]);

  configured = true;
  return true;
}

function dateTrigger(date: Date): Notifications.NotificationTriggerInput {
  return {
    type: Notifications.SchedulableTriggerInputTypes.DATE,
    date,
    channelId: ANDROID_CHANNEL,
  };
}

/**
 * Schedules the reminder notification at dose time and the missed-dose
 * notification 30 minutes later. Replaces any existing notifications for
 * the same dose log entry.
 */
export async function scheduleDose(
  entry: DoseLogEntry,
  medicine: Medicine,
): Promise<void> {
  await cancelDose(entry.id);

  const now = Date.now();
  const reminderAt = dateTimeFrom(entry.date, entry.time);
  const missedAt = new Date(reminderAt.getTime() + MISSED_DELAY_MINUTES * 60000);

  let reminderId: string | null = null;
  let missedId: string | null = null;

  if (reminderAt.getTime() > now) {
    reminderId = await Notifications.scheduleNotificationAsync({
      content: {
        title: `Time for ${medicine.name}`,
        body: `Take ${medicine.dose} now (${formatTime12(entry.time)}).`,
        categoryIdentifier: DOSE_CATEGORY,
        data: { type: 'reminder', doseLogId: entry.id },
      },
      trigger: dateTrigger(reminderAt),
    });
  }

  if (missedAt.getTime() > now) {
    missedId = await Notifications.scheduleNotificationAsync({
      content: {
        title: `Missed dose: ${medicine.name}`,
        body: `The ${formatTime12(entry.time)} ${medicine.name} dose was not marked. Tap to alert family.`,
        data: { type: 'missed', doseLogId: entry.id },
      },
      trigger: dateTrigger(missedAt),
    });
  }

  await setNotifRef(entry.id, { reminderId, missedId });
}

/** Cancels only the pending missed-dose notification for a dose. */
export async function cancelMissedCheck(doseLogId: string): Promise<void> {
  const ref = await getNotifRef(doseLogId);
  if (ref?.missedId) {
    await Notifications.cancelScheduledNotificationAsync(ref.missedId);
    await setNotifRef(doseLogId, { ...ref, missedId: null });
  }
}

/** Cancels both reminder and missed notifications for a dose. */
export async function cancelDose(doseLogId: string): Promise<void> {
  const ref = await getNotifRef(doseLogId);
  if (!ref) return;
  if (ref.reminderId) {
    await Notifications.cancelScheduledNotificationAsync(ref.reminderId).catch(
      () => undefined,
    );
  }
  if (ref.missedId) {
    await Notifications.cancelScheduledNotificationAsync(ref.missedId).catch(
      () => undefined,
    );
  }
  await clearNotifRef(doseLogId);
}
