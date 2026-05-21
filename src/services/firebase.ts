import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApps, initializeApp } from 'firebase/app';
// @ts-expect-error getReactNativePersistence is exported by the RN build but
// is not in the bundled type declarations.
import { getReactNativePersistence, initializeAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { firebaseConfig } from './firebaseConfig';

const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);

/**
 * Auth with AsyncStorage persistence so the signed-in session survives app
 * restarts on a device.
 */
export const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(AsyncStorage),
});

/**
 * Cloud Firestore. The React Native JS SDK uses an in-memory cache (persistent
 * cache relies on IndexedDB, which RN lacks) — sync still works whenever the
 * device is online.
 */
export const firestore = getFirestore(app);
