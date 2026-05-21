import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Button from '../../src/components/Button';
import DoseCard from '../../src/components/DoseCard';
import { DoseLogEntry, Medicine } from '../../src/models/types';
import {
  clearFutureDoses,
  setDoseStatus,
  syncDoseLog,
} from '../../src/services/doseScheduler';
import { cancelMissedCheck } from '../../src/services/notifications';
import {
  deleteDoseLogForMedicine,
  deleteMedicine,
  getDoseLog,
  getMedicines,
} from '../../src/storage/db';
import { colors, spacing } from '../../src/theme';
import { todayStr } from '../../src/utils/date';

export default function HomeScreen() {
  const router = useRouter();
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [doses, setDoses] = useState<DoseLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      await syncDoseLog();
      const [meds, log] = await Promise.all([getMedicines(), getDoseLog()]);
      const today = todayStr();
      setMedicines(meds);
      setDoses(
        log
          .filter((d) => d.date === today)
          .sort((a, b) => a.time.localeCompare(b.time)),
      );
    } catch {
      // Offline or not yet synced — keep whatever is shown.
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const medById = new Map(medicines.map((m) => [m.id, m]));

  async function mark(entry: DoseLogEntry, status: 'taken' | 'skipped') {
    await setDoseStatus(entry, status);
    await cancelMissedCheck(entry.id);
    load();
  }

  function confirmDelete(medicine: Medicine) {
    Alert.alert(
      'Delete medicine',
      `Remove "${medicine.name}" and its reminders?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await clearFutureDoses(medicine.id);
            await deleteDoseLogForMedicine(medicine.id);
            await deleteMedicine(medicine.id);
            load();
          },
        },
      ],
    );
  }

  const taken = doses.filter((d) => d.status === 'taken').length;
  const pending = doses.filter((d) => d.status === 'pending').length;

  return (
    <SafeAreaView style={styles.screen} edges={['bottom']}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              load();
            }}
          />
        }
      >
        <View style={styles.summary}>
          <Text style={styles.summaryTitle}>Today's progress</Text>
          <Text style={styles.summaryText}>
            {doses.length === 0
              ? 'No doses scheduled for today.'
              : `${taken} taken · ${pending} still due · ${doses.length} total`}
          </Text>
        </View>

        <Text style={styles.heading}>Today's Doses</Text>
        {!loading && doses.length === 0 && (
          <Text style={styles.empty}>
            Nothing scheduled today. Add a medicine to get started.
          </Text>
        )}
        {doses.map((entry) => {
          const med = medById.get(entry.medicineId);
          return (
            <DoseCard
              key={entry.id}
              entry={entry}
              medicineName={med?.name ?? 'Medicine'}
              dose={med?.dose ?? ''}
              onTaken={() => mark(entry, 'taken')}
              onSkip={() => mark(entry, 'skipped')}
            />
          );
        })}

        <View style={styles.medHeader}>
          <Text style={styles.heading}>My Medicines ({medicines.length})</Text>
        </View>
        {!loading && medicines.length === 0 && (
          <Text style={styles.empty}>No medicines added yet.</Text>
        )}
        {medicines.map((m) => (
          <View key={m.id} style={styles.medRow}>
            <Pressable
              style={styles.medInfo}
              onPress={() => router.push(`/medicine/${m.id}`)}
            >
              <Text style={styles.medName}>{m.name}</Text>
              <Text style={styles.medMeta}>
                {m.dose} · {m.times.length} time{m.times.length > 1 ? 's' : ''}/
                {m.frequency === 'daily' ? 'day' : 'week'}
              </Text>
            </Pressable>
            <Pressable
              hitSlop={8}
              onPress={() => router.push(`/medicine/add?id=${m.id}`)}
              style={styles.iconBtn}
            >
              <Ionicons name="pencil" size={20} color={colors.primary} />
            </Pressable>
            <Pressable
              hitSlop={8}
              onPress={() => confirmDelete(m)}
              style={styles.iconBtn}
            >
              <Ionicons name="trash" size={20} color={colors.danger} />
            </Pressable>
          </View>
        ))}

        <Button
          title="+ Add Medicine"
          onPress={() => router.push('/medicine/add')}
          style={{ marginTop: spacing.lg }}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, paddingBottom: 48 },
  summary: {
    backgroundColor: colors.primary,
    borderRadius: 16,
    padding: spacing.lg,
    marginBottom: spacing.lg,
  },
  summaryTitle: { color: '#fff', fontSize: 14, fontWeight: '700', opacity: 0.9 },
  summaryText: { color: '#fff', fontSize: 18, fontWeight: '800', marginTop: 4 },
  heading: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.text,
    marginBottom: spacing.md,
  },
  medHeader: { marginTop: spacing.xl },
  empty: {
    color: colors.muted,
    fontSize: 14,
    marginBottom: spacing.md,
    fontStyle: 'italic',
  },
  medRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  medInfo: { flex: 1 },
  medName: { fontSize: 16, fontWeight: '700', color: colors.text },
  medMeta: { fontSize: 13, color: colors.muted, marginTop: 2 },
  iconBtn: { padding: spacing.sm },
});
