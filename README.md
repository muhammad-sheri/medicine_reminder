# Medicine Reminder

A React Native (Expo) medication reminder app. Add medicines, get local
notifications at dose times, mark doses taken or skipped, and automatically
alert a family member by WhatsApp/SMS when a dose is missed. History is shown
on a calendar. Data is backed up and synced to the cloud per user account.

## Features

- **Add medicine** — name, dose, one or more times, daily or weekly frequency.
- **Local notifications** — reminders fire at the set time even when the app is
  closed, with **Taken** / **Skip** action buttons.
- **Mark as taken / skip** — one tap on the notification or in the app.
- **Missed dose detection** — if a dose is not marked within 30 minutes, a
  "missed dose" notification fires and opens the family-alert screen.
- **Add family members** — name + phone number only; no signup for them.
- **WhatsApp / SMS alert** — one tap sends "Mom missed her 8:00 PM Blood
  Pressure pill" to a family contact.
- **History calendar** — green = all taken, red = missed, amber = partial.
- **Multiple medicines** — no limit; works well past 5 medicines.
- **Accounts + cloud sync** — Firebase email/password login; data stored under
  `users/{uid}` in Cloud Firestore so it survives reinstalls and syncs across
  devices.

## Tech stack

Expo (managed) · expo-router · expo-notifications · Firebase Auth + Cloud
Firestore · react-native-calendars · expo-sms.

## Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Configure Firebase

1. Create a project at https://console.firebase.google.com
2. **Authentication → Sign-in method →** enable **Email/Password**.
3. **Build → Firestore Database →** create a database.
4. **Project settings → Your apps →** add a **Web app** and copy the config.
5. Paste the values into `src/services/firebaseConfig.ts`, or create a `.env`
   file with `EXPO_PUBLIC_FIREBASE_*` variables (see that file for the names).

Recommended Firestore security rules (each user can only touch their own data):

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{uid}/{document=**} {
      allow read, write: if request.auth != null && request.auth.uid == uid;
    }
  }
}
```

### 3. Run the app

```bash
npx expo start
```

> **Notifications:** scheduled notifications and the **Taken/Skip** action
> buttons require a **development build** — they do not work fully in Expo Go.
> Build and run one with:
>
> ```bash
> npx expo run:android
> ```

## How missed-dose alerts work

Expo (managed) cannot send an SMS silently in the background. When a dose is
scheduled, the app schedules two notifications: the reminder at dose time, and a
"missed dose" notification 30 minutes later. Marking the dose taken/skipped
cancels the missed-dose notification. If it is not marked, the missed-dose
notification fires (even with the app closed); tapping it opens a screen with a
one-tap WhatsApp/SMS button per family contact.

## Project structure

```
app/          expo-router screens (auth, tabs, medicine, missed)
src/services  firebase, auth, notifications, doseScheduler, alerts
src/storage   db (Firestore) and local (AsyncStorage notif map)
src/components Button, DoseCard, AuthForm
src/models    TypeScript types
```
