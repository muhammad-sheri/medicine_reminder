import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { DoseLogEntry } from '../models/types';
import { colors, statusColor } from '../theme';
import { formatTime12 } from '../utils/date';

interface Props {
  entry: DoseLogEntry;
  medicineName: string;
  dose: string;
  onTaken?: () => void;
  onSkip?: () => void;
}

const STATUS_LABEL: Record<string, string> = {
  taken: 'Taken',
  skipped: 'Skipped',
  missed: 'Missed',
  pending: 'Pending',
};

export default function DoseCard({
  entry,
  medicineName,
  dose,
  onTaken,
  onSkip,
}: Props) {
  const isPending = entry.status === 'pending';
  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <View style={styles.timeBox}>
          <Text style={styles.time}>{formatTime12(entry.time)}</Text>
        </View>
        <View style={styles.info}>
          <Text style={styles.name}>{medicineName}</Text>
          {!!dose && <Text style={styles.dose}>{dose}</Text>}
        </View>
        <View
          style={[
            styles.badge,
            { backgroundColor: statusColor[entry.status] ?? colors.muted },
          ]}
        >
          <Text style={styles.badgeText}>{STATUS_LABEL[entry.status]}</Text>
        </View>
      </View>

      {isPending && (onTaken || onSkip) && (
        <View style={styles.actions}>
          <Pressable
            onPress={onTaken}
            style={({ pressed }) => [
              styles.actionBtn,
              styles.takenBtn,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.actionText}>Mark Taken</Text>
          </Pressable>
          <Pressable
            onPress={onSkip}
            style={({ pressed }) => [
              styles.actionBtn,
              styles.skipBtn,
              pressed && styles.pressed,
            ]}
          >
            <Text style={[styles.actionText, styles.skipText]}>Skip</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  row: { flexDirection: 'row', alignItems: 'center' },
  timeBox: {
    backgroundColor: colors.bg,
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 10,
    minWidth: 78,
    alignItems: 'center',
  },
  time: { fontWeight: '700', color: colors.text, fontSize: 13 },
  info: { flex: 1, paddingHorizontal: 12 },
  name: { fontSize: 16, fontWeight: '700', color: colors.text },
  dose: { fontSize: 13, color: colors.muted, marginTop: 2 },
  badge: { borderRadius: 20, paddingVertical: 4, paddingHorizontal: 10 },
  badgeText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  actions: { flexDirection: 'row', marginTop: 12, gap: 10 },
  actionBtn: {
    flex: 1,
    height: 42,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  takenBtn: { backgroundColor: colors.taken },
  skipBtn: {
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  actionText: { color: '#fff', fontWeight: '700' },
  skipText: { color: colors.muted },
  pressed: { opacity: 0.75 },
});
