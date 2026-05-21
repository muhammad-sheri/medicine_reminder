import { useFocusEffect } from 'expo-router';
import React, { useCallback, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Calendar } from 'react-native-calendars';
import { DoseLogEntry, Medicine } from '../../src/models/types';
import { syncDoseLog } from '../../src/services/doseScheduler';
import { getDoseLog, getMedicines } from '../../src/storage/db';
import { colors, spacing, statusColor } from '../../src/theme';
import { formatTime12, todayStr } from '../../src/utils/date';

/** Picks a day-marker color from that day's dose outcomes. */
function dayColor(entries: DoseLogEntry[]): string {
  if (entries.some((e) => e.status === 'missed')) return colors.missed;
  if (entries.every((e) => e.status === 'taken')) return colors.taken;
  if (entries.some((e) => e.status === 'taken')) return colors.pending;
  return colors.skipped;
}

export default function HistoryScreen() {
  const [log, setLog] = useState<DoseLogEntry[]>([]);
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [selected, setSelected] = useState(todayStr());

  const load = useCallback(async () => {
    try {
      await syncDoseLog();
      const [meds, entries] = await Promise.all([
        getMedicines(),
        getDoseLog(),
      ]);
      setMedicines(meds);
      setLog(entries);
    } catch {
      // offline
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const medById = useMemo(
    () => new Map(medicines.map((m) => [m.id, m])),
    [medicines],
  );

  const byDate = useMemo(() => {
    const map = new Map<string, DoseLogEntry[]>();
    for (const e of log) {
      const arr = map.get(e.date) ?? [];
      arr.push(e);
      map.set(e.date, arr);
    }
    return map;
  }, [log]);

  const markedDates = useMemo(() => {
    const marks: Record<string, object> = {};
    for (const [date, entries] of byDate) {
      // Only mark days that already have a recorded outcome.
      const recorded = entries.filter((e) => e.status !== 'pending');
      if (recorded.length > 0) {
        marks[date] = { marked: true, dotColor: dayColor(recorded) };
      }
    }
    marks[selected] = {
      ...(marks[selected] ?? {}),
      selected: true,
      selectedColor: colors.primary,
    };
    return marks;
  }, [byDate, selected]);

  const dayEntries = (byDate.get(selected) ?? [])
    .slice()
    .sort((a, b) => a.time.localeCompare(b.time));

  return (
    <SafeAreaView style={styles.screen} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Calendar
          current={selected}
          onDayPress={(d) => setSelected(d.dateString)}
          markedDates={markedDates}
          theme={{
            todayTextColor: colors.primary,
            arrowColor: colors.primary,
            textMonthFontWeight: '800',
          }}
          style={styles.calendar}
        />

        <View style={styles.legend}>
          <Legend color={colors.taken} label="All taken" />
          <Legend color={colors.missed} label="Missed" />
          <Legend color={colors.pending} label="Partial" />
        </View>

        <Text style={styles.heading}>{selected}</Text>
        {dayEntries.length === 0 && (
          <Text style={styles.empty}>No doses recorded for this day.</Text>
        )}
        {dayEntries.map((e) => (
          <View key={e.id} style={styles.row}>
            <View
              style={[
                styles.dot,
                { backgroundColor: statusColor[e.status] ?? colors.muted },
              ]}
            />
            <View style={styles.flex}>
              <Text style={styles.medName}>
                {medById.get(e.medicineId)?.name ?? 'Medicine'}
              </Text>
              <Text style={styles.medTime}>{formatTime12(e.time)}</Text>
            </View>
            <Text
              style={[
                styles.status,
                { color: statusColor[e.status] ?? colors.muted },
              ]}
            >
              {e.status}
            </Text>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text style={styles.legendText}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, paddingBottom: 48 },
  calendar: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    paddingBottom: spacing.sm,
  },
  legend: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: spacing.md,
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendText: { fontSize: 12, color: colors.muted, fontWeight: '600' },
  heading: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.text,
    marginTop: spacing.xl,
    marginBottom: spacing.md,
  },
  empty: { color: colors.muted, fontStyle: 'italic' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.sm,
    gap: spacing.md,
  },
  flex: { flex: 1 },
  dot: { width: 12, height: 12, borderRadius: 6 },
  medName: { fontSize: 15, fontWeight: '700', color: colors.text },
  medTime: { fontSize: 13, color: colors.muted, marginTop: 2 },
  status: { fontSize: 13, fontWeight: '700', textTransform: 'capitalize' },
});
