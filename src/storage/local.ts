import AsyncStorage from '@react-native-async-storage/async-storage';
import { NotifMap, NotifRef } from '../models/types';

/**
 * Device-local storage. Notification ids are specific to the OS install and
 * must not sync across devices, so they live in AsyncStorage rather than
 * Firestore.
 */
const NOTIF_MAP_KEY = 'notifMap';

export async function getNotifMap(): Promise<NotifMap> {
  const raw = await AsyncStorage.getItem(NOTIF_MAP_KEY);
  if (!raw) return {};
  try {
    return JSON.parse(raw) as NotifMap;
  } catch {
    return {};
  }
}

export async function setNotifRef(
  doseLogId: string,
  ref: NotifRef,
): Promise<void> {
  const map = await getNotifMap();
  map[doseLogId] = ref;
  await AsyncStorage.setItem(NOTIF_MAP_KEY, JSON.stringify(map));
}

export async function getNotifRef(
  doseLogId: string,
): Promise<NotifRef | undefined> {
  const map = await getNotifMap();
  return map[doseLogId];
}

export async function clearNotifRef(doseLogId: string): Promise<void> {
  const map = await getNotifMap();
  delete map[doseLogId];
  await AsyncStorage.setItem(NOTIF_MAP_KEY, JSON.stringify(map));
}
