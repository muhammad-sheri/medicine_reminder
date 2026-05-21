import * as Notifications from 'expo-notifications';
import { Stack, useRouter, useSegments } from 'expo-router';
import React, { useEffect, useRef } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from '../src/context/AuthContext';
import { getDoseLogEntry } from '../src/storage/db';
import { auth } from '../src/services/firebase';
import {
  ACTION_SKIP,
  ACTION_TAKEN,
  cancelMissedCheck,
  configureNotifications,
} from '../src/services/notifications';
import { setDoseStatus } from '../src/services/doseScheduler';
import { colors } from '../src/theme';

function Splash() {
  return (
    <View style={styles.splash}>
      <ActivityIndicator size="large" color={colors.primary} />
    </View>
  );
}

function RootNavigator() {
  const { loading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  // Auth gate bypassed — redirect everyone to the main app.
  useEffect(() => {
    if (loading) return;
    const inAuthGroup = segments[0] === '(auth)';
    if (inAuthGroup) {
      router.replace('/');
    }
  }, [loading, segments, router]);

  if (loading) return <Splash />;

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(auth)" />
      <Stack.Screen name="(tabs)" />
      <Stack.Screen
        name="medicine/add"
        options={{ headerShown: true, title: 'Medicine', presentation: 'modal' }}
      />
      <Stack.Screen
        name="medicine/[id]"
        options={{ headerShown: true, title: 'Medicine' }}
      />
      <Stack.Screen
        name="missed/[logId]"
        options={{ headerShown: true, title: 'Missed Dose' }}
      />
    </Stack>
  );
}

export default function RootLayout() {
  const router = useRouter();
  const responseListener = useRef<ReturnType<
    typeof Notifications.addNotificationResponseReceivedListener
  > | null>(null);

  useEffect(() => {
    configureNotifications();

    responseListener.current =
      Notifications.addNotificationResponseReceivedListener(async (resp) => {
        const data = resp.notification.request.content.data as {
          type?: string;
          doseLogId?: string;
        };
        if (!data?.doseLogId) return;

        const action = resp.actionIdentifier;
        if (action === ACTION_TAKEN || action === ACTION_SKIP) {
          // Marking requires a signed-in session.
          if (!auth.currentUser) return;
          const entry = await getDoseLogEntry(data.doseLogId);
          if (entry && entry.status === 'pending') {
            await setDoseStatus(
              entry,
              action === ACTION_TAKEN ? 'taken' : 'skipped',
            );
            await cancelMissedCheck(entry.id);
          }
          return;
        }

        if (data.type === 'missed') {
          router.push(`/missed/${data.doseLogId}`);
        }
      });

    return () => responseListener.current?.remove();
  }, [router]);

  return (
    <SafeAreaProvider>
      <AuthProvider>
        <RootNavigator />
      </AuthProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  splash: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.bg,
  },
});
