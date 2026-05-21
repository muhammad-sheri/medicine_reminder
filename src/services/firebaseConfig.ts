/**
 * Firebase project configuration.
 *
 * Replace the placeholder values below with your own Firebase web app config,
 * OR define EXPO_PUBLIC_FIREBASE_* environment variables (e.g. in a .env file) —
 * env vars take precedence when present.
 *
 * To get these values:
 *   1. Create a project at https://console.firebase.google.com
 *   2. Enable Authentication → Sign-in method → Email/Password
 *   3. Create a Cloud Firestore database
 *   4. Project settings → Your apps → Web app → copy the firebaseConfig values
 */
export const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY ?? 'YOUR_API_KEY',
  authDomain:
    process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN ??
    'YOUR_PROJECT.firebaseapp.com',
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID ?? 'YOUR_PROJECT_ID',
  storageBucket:
    process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET ??
    'YOUR_PROJECT.appspot.com',
  messagingSenderId:
    process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ?? 'YOUR_SENDER_ID',
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID ?? 'YOUR_APP_ID',
};

/** True once real (non-placeholder) Firebase keys are configured. */
export const isFirebaseConfigured =
  !firebaseConfig.apiKey.startsWith('YOUR_') &&
  !firebaseConfig.projectId.startsWith('YOUR_');
