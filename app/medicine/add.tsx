import DateTimePicker from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Button from '../../src/components/Button';
import { Frequency, Medicine } from '../../src/models/types';
import { clearFutureDoses, syncDoseLog } from '../../src/services/doseScheduler';
import { getMedicine, newId, upsertMedicine } from '../../src/storage/db';
import { colors, spacing } from '../../src/theme';
import { formatTime12, parseHHMM, WEEKDAY_LABELS } from '../../src/utils/date';

function toHHMM(d: Date): string {
  return `${String(d.getHours()).padStart(2, '0')}:${String(
    d.getMinutes(),
  ).padStart(2, '0')}`;
}

function hhmmToDate(hhmm: string): Date {
  const { hour, minute } = parseHHMM(hhmm);
  const d = new Date();
  d.setHours(hour, minute, 0, 0);
  return d;
}

export default function AddMedicineScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const isEdit = !!id;

  const [name, setName] = useState('');
  const [dose, setDose] = useState('');
  const [times, setTimes] = useState<string[]>(['08:00']);
  const [frequency, setFrequency] = useState<Frequency>('daily');
  const [daysOfWeek, setDaysOfWeek] = useState<number[]>([]);
  const [createdAt, setCreatedAt] = useState(Date.now());
  const [pickerIndex, setPickerIndex] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!id) return;
    getMedicine(id).then((m) => {
      if (!m) return;
      setName(m.name);
      setDose(m.dose);
      setTimes(m.times.length ? m.times : ['08:00']);
      setFrequency(m.frequency);
      setDaysOfWeek(m.daysOfWeek);
      setCreatedAt(m.createdAt);
    });
  }, [id]);

  function updateTime(index: number, d: Date) {
    setTimes((prev) => {
      const next = [...prev];
      next[index] = toHHMM(d);
      return next;
    });
  }

  function toggleDay(day: number) {
    setDaysOfWeek((prev) =>
      prev.includes(day) ? prev.filter((x) => x !== day) : [...prev, day],
    );
  }

  async function save() {
    setError(null);
    if (!name.trim()) {
      setError('Enter a medicine name.');
      return;
    }
    if (times.length === 0) {
      setError('Add at least one reminder time.');
      return;
    }
    if (frequency === 'weekly' && daysOfWeek.length === 0) {
      setError('Pick at least one day of the week.');
      return;
    }

    const medicine: Medicine = {
      id: id ?? newId(),
      name: name.trim(),
      dose: dose.trim(),
      times: [...new Set(times)].sort(),
      frequency,
      daysOfWeek: frequency === 'weekly' ? [...daysOfWeek].sort() : [],
      createdAt,
    };

    setBusy(true);
    try {
      await upsertMedicine(medicine);
      if (isEdit) await clearFutureDoses(medicine.id);
      await syncDoseLog();
      router.back();
    } catch {
      setError('Could not save. Check your connection and try again.');
      setBusy(false);
    }
  }

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <Stack.Screen
        options={{ title: isEdit ? 'Edit Medicine' : 'Add Medicine' }}
      />

      <Text style={styles.label}>Medicine name *</Text>
      <TextInput
        style={styles.input}
        value={name}
        onChangeText={setName}
        placeholder="e.g. Blood Pressure"
      />

      <Text style={styles.label}>Dose</Text>
      <TextInput
        style={styles.input}
        value={dose}
        onChangeText={setDose}
        placeholder="e.g. 1 tablet, 5 mg"
      />

      <Text style={styles.label}>Reminder times</Text>
      {times.map((t, i) => (
        <View key={`${t}-${i}`} style={styles.timeRow}>
          <Pressable style={styles.timeChip} onPress={() => setPickerIndex(i)}>
            <Ionicons name="time" size={18} color={colors.primary} />
            <Text style={styles.timeText}>{formatTime12(t)}</Text>
          </Pressable>
          {times.length > 1 && (
            <Pressable
              hitSlop={8}
              onPress={() => setTimes(times.filter((_, idx) => idx !== i))}
            >
              <Ionicons name="close-circle" size={24} color={colors.muted} />
            </Pressable>
          )}
        </View>
      ))}
      <Pressable
        style={styles.addTime}
        onPress={() => setTimes([...times, '12:00'])}
      >
        <Ionicons name="add" size={18} color={colors.primary} />
        <Text style={styles.addTimeText}>Add another time</Text>
      </Pressable>

      <Text style={styles.label}>Frequency</Text>
      <View style={styles.segment}>
        {(['daily', 'weekly'] as Frequency[]).map((f) => (
          <Pressable
            key={f}
            style={[styles.segItem, frequency === f && styles.segItemActive]}
            onPress={() => setFrequency(f)}
          >
            <Text
              style={[
                styles.segText,
                frequency === f && styles.segTextActive,
              ]}
            >
              {f === 'daily' ? 'Every day' : 'Specific days'}
            </Text>
          </Pressable>
        ))}
      </View>

      {frequency === 'weekly' && (
        <View style={styles.days}>
          {WEEKDAY_LABELS.map((label, day) => {
            const on = daysOfWeek.includes(day);
            return (
              <Pressable
                key={day}
                style={[styles.dayChip, on && styles.dayChipOn]}
                onPress={() => toggleDay(day)}
              >
                <Text style={[styles.dayText, on && styles.dayTextOn]}>
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      )}

      {!!error && <Text style={styles.error}>{error}</Text>}

      <Button
        title={isEdit ? 'Save Changes' : 'Add Medicine'}
        onPress={save}
        loading={busy}
        style={{ marginTop: spacing.xl }}
      />

      {pickerIndex !== null && (
        <DateTimePicker
          mode="time"
          value={hhmmToDate(times[pickerIndex])}
          is24Hour={false}
          onChange={(event, date) => {
            const idx = pickerIndex;
            setPickerIndex(null);
            if (event.type === 'set' && date && idx !== null) {
              updateTime(idx, date);
            }
          }}
        />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, paddingBottom: 60 },
  label: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
    marginTop: spacing.lg,
    marginBottom: spacing.xs,
  },
  input: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: spacing.md,
    height: 50,
    fontSize: 16,
    color: colors.text,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.sm,
  },
  timeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  timeText: { fontSize: 16, fontWeight: '700', color: colors.text },
  addTime: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
  addTimeText: { color: colors.primary, fontWeight: '700' },
  segment: {
    flexDirection: 'row',
    backgroundColor: colors.border,
    borderRadius: 12,
    padding: 3,
  },
  segItem: {
    flex: 1,
    paddingVertical: spacing.md,
    borderRadius: 10,
    alignItems: 'center',
  },
  segItemActive: { backgroundColor: colors.card },
  segText: { fontWeight: '700', color: colors.muted },
  segTextActive: { color: colors.primary },
  days: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  dayChip: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  dayChipOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  dayText: { fontSize: 12, fontWeight: '700', color: colors.muted },
  dayTextOn: { color: '#fff' },
  error: { color: colors.danger, marginTop: spacing.lg, fontSize: 14 },
});
