import { Stack, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import Button from '../../src/components/Button';
import { DoseLogEntry, Medicine } from '../../src/models/types';
import { clearFutureDoses } from '../../src/services/doseScheduler';
import {
  deleteDoseLogForMedicine,
  deleteMedicine,
  getDoseLog,
  getMedicine,
} from '../../src/storage/db';
import { colors, spacing, statusColor } from '../../src/theme';
import { formatTime12, WEEKDAY_LABELS } from '../../src/utils/date';

export default function MedicineDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [medicine, setMedicine] = useState<Medicine | null>(null);
  const [history, setHistory] = useState<DoseLogEntry[]>([]);

  const load = useCallback(async () => {
    if (!id) return;
    const m = await getMedicine(id);
    setMedicine(m ?? null);
    const log = await getDoseLog();
    setHistory(
      log
        .filter((d) => d.medicineId === id && d.status !== 'pending')
        .sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time))
        .slice(0, 20),
    );
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  function confirmDelete() {
    if (!medicine) return;
    Alert.alert('Delete medicine', `Remove "${medicine.name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await clearFutureDoses(medicine.id);
          await deleteDoseLogForMedicine(medicine.id);
          await deleteMedicine(medicine.id);
          router.back();
        },
      },
    ]);
  }

  if (!medicine) {
    return (
      <View style={styles.screen}>
        <Stack.Screen options={{ title: 'Medicine' }} />
        <Text style={styles.empty}>Medicine not found.</Text>
      </View>
    );
  }

  const scheduleText =
    medicine.frequency === 'daily'
      ? 'Every day'
      : medicine.daysOfWeek.map((d) => WEEKDAY_LABELS[d]).join(', ');

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: medicine.name }} />

      <View style={styles.card}>
        <Text style={styles.name}>{medicine.name}</Text>
        {!!medicine.dose && <Text style={styles.dose}>{medicine.dose}</Text>}
        <View style={styles.divider} />
        <Text style={styles.metaLabel}>Schedule</Text>
        <Text style={styles.metaValue}>{scheduleText}</Text>
        <Text style={styles.metaLabel}>Times</Text>
        <Text style={styles.metaValue}>
          {medicine.times.map(formatTime12).join(' · ')}
        </Text>
      </View>

      <View style={styles.actions}>
        <Button
          title="Edit"
          variant="outline"
          onPress={() => router.push(`/medicine/add?id=${medicine.id}`)}
          style={styles.flex}
        />
        <Button
          title="Delete"
          variant="danger"
          onPress={confirmDelete}
          style={styles.flex}
        />
      </View>

      <Text style={styles.heading}>Recent History</Text>
      {history.length === 0 && (
        <Text style={styles.empty}>No recorded doses yet.</Text>
      )}
      {history.map((h) => (
        <View key={h.id} style={styles.histRow}>
          <Text style={styles.histDate}>
            {h.date} · {formatTime12(h.time)}
          </Text>
          <View
            style={[
              styles.histBadge,
              { backgroundColor: statusColor[h.status] ?? colors.muted },
            ]}
          >
            <Text style={styles.histBadgeText}>{h.status}</Text>
          </View>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, paddingBottom: 48 },
  flex: { flex: 1 },
  card: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  name: { fontSize: 22, fontWeight: '800', color: colors.text },
  dose: { fontSize: 15, color: colors.muted, marginTop: 2 },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: spacing.md,
  },
  metaLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.muted,
    textTransform: 'uppercase',
    marginTop: spacing.sm,
  },
  metaValue: { fontSize: 16, color: colors.text, marginTop: 2 },
  actions: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.lg },
  heading: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.text,
    marginTop: spacing.xl,
    marginBottom: spacing.md,
  },
  empty: { color: colors.muted, fontStyle: 'italic' },
  histRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.card,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  histDate: { fontSize: 14, color: colors.text, fontWeight: '600' },
  histBadge: { borderRadius: 16, paddingVertical: 3, paddingHorizontal: 10 },
  histBadgeText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'capitalize',
  },
});
