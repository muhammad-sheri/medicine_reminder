import { Ionicons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Button from '../../src/components/Button';
import { DoseLogEntry, FamilyMember, Medicine } from '../../src/models/types';
import { buildAlertMessage, sendAlert } from '../../src/services/alerts';
import { setDoseStatus } from '../../src/services/doseScheduler';
import { cancelMissedCheck } from '../../src/services/notifications';
import {
  getDoseLogEntry,
  getFamily,
  getMedicine,
  getPatientName,
} from '../../src/storage/db';
import { colors, spacing } from '../../src/theme';
import { formatTime12 } from '../../src/utils/date';

export default function MissedDoseScreen() {
  const router = useRouter();
  const { logId } = useLocalSearchParams<{ logId: string }>();
  const [entry, setEntry] = useState<DoseLogEntry | null>(null);
  const [medicine, setMedicine] = useState<Medicine | null>(null);
  const [family, setFamily] = useState<FamilyMember[]>([]);
  const [patientName, setPatientName] = useState('');
  const [sentTo, setSentTo] = useState<string[]>([]);

  useEffect(() => {
    if (!logId) return;
    (async () => {
      const e = await getDoseLogEntry(logId);
      setEntry(e ?? null);
      if (e) setMedicine((await getMedicine(e.medicineId)) ?? null);
      setFamily(await getFamily());
      setPatientName(await getPatientName());
    })();
  }, [logId]);

  if (!entry || !medicine) {
    return (
      <View style={styles.screen}>
        <Stack.Screen options={{ title: 'Missed Dose' }} />
        <Text style={styles.empty}>This dose could not be found.</Text>
      </View>
    );
  }

  const message = buildAlertMessage(
    patientName,
    medicine.name,
    medicine.dose,
    entry.time,
  );

  async function alertMember(m: FamilyMember) {
    const ok = await sendAlert(m.channel, m.phone, message);
    if (ok) setSentTo((prev) => [...prev, m.id]);
  }

  async function markTaken() {
    await setDoseStatus(entry!, 'taken');
    await cancelMissedCheck(entry!.id);
    router.back();
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: 'Missed Dose' }} />

      <View style={styles.banner}>
        <Ionicons name="alert-circle" size={40} color="#fff" />
        <Text style={styles.bannerTitle}>Dose missed</Text>
        <Text style={styles.bannerText}>
          {medicine.name}
          {medicine.dose ? ` (${medicine.dose})` : ''} was due at{' '}
          {formatTime12(entry.time)}.
        </Text>
      </View>

      <Text style={styles.heading}>Alert family</Text>
      <Text style={styles.preview}>"{message}"</Text>

      {family.length === 0 && (
        <Text style={styles.empty}>
          No family contacts yet. Add one from the Family tab.
        </Text>
      )}
      {family.map((m) => (
        <View key={m.id} style={styles.memberRow}>
          <View style={styles.flex}>
            <Text style={styles.memberName}>{m.name}</Text>
            <Text style={styles.memberMeta}>
              {m.phone} · {m.channel === 'whatsapp' ? 'WhatsApp' : 'SMS'}
            </Text>
          </View>
          <Pressable
            style={[
              styles.alertBtn,
              sentTo.includes(m.id) && styles.alertBtnSent,
            ]}
            onPress={() => alertMember(m)}
          >
            <Ionicons
              name={
                m.channel === 'whatsapp' ? 'logo-whatsapp' : 'chatbubble'
              }
              size={16}
              color="#fff"
            />
            <Text style={styles.alertBtnText}>
              {sentTo.includes(m.id) ? 'Sent' : 'Alert'}
            </Text>
          </Pressable>
        </View>
      ))}

      <Button
        title="I took it — mark as taken"
        variant="outline"
        onPress={markTaken}
        style={{ marginTop: spacing.xl }}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, paddingBottom: 48 },
  flex: { flex: 1 },
  banner: {
    backgroundColor: colors.missed,
    borderRadius: 16,
    padding: spacing.xl,
    alignItems: 'center',
  },
  bannerTitle: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '800',
    marginTop: spacing.sm,
  },
  bannerText: {
    color: '#fff',
    fontSize: 15,
    textAlign: 'center',
    marginTop: spacing.xs,
    opacity: 0.95,
  },
  heading: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.text,
    marginTop: spacing.xl,
  },
  preview: {
    fontSize: 14,
    color: colors.muted,
    fontStyle: 'italic',
    marginTop: spacing.xs,
    marginBottom: spacing.md,
  },
  empty: { color: colors.muted, fontStyle: 'italic' },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  memberName: { fontSize: 16, fontWeight: '700', color: colors.text },
  memberMeta: { fontSize: 13, color: colors.muted, marginTop: 2 },
  alertBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.primary,
    borderRadius: 10,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  alertBtnSent: { backgroundColor: colors.taken },
  alertBtnText: { color: '#fff', fontWeight: '700' },
});
