import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Button from '../../src/components/Button';
import { useAuth } from '../../src/context/AuthContext';
import { AlertChannel, FamilyMember } from '../../src/models/types';
import { signOut } from '../../src/services/auth';
import {
  deleteFamily,
  getFamily,
  getPatientName,
  newId,
  setPatientName,
  upsertFamily,
} from '../../src/storage/db';
import { colors, spacing } from '../../src/theme';

export default function FamilyScreen() {
  const { user } = useAuth();
  const [members, setMembers] = useState<FamilyMember[]>([]);
  const [patientName, setName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [fName, setFName] = useState('');
  const [fPhone, setFPhone] = useState('');
  const [fChannel, setFChannel] = useState<AlertChannel>('whatsapp');
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [fam, pn] = await Promise.all([getFamily(), getPatientName()]);
      setMembers(fam);
      setName(pn);
    } catch {
      // offline
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  function resetForm() {
    setEditingId(null);
    setFName('');
    setFPhone('');
    setFChannel('whatsapp');
    setError(null);
  }

  async function saveMember() {
    setError(null);
    if (!fName.trim() || !fPhone.trim()) {
      setError('Enter a name and phone number.');
      return;
    }
    const member: FamilyMember = {
      id: editingId ?? newId(),
      name: fName.trim(),
      phone: fPhone.trim(),
      channel: fChannel,
    };
    await upsertFamily(member);
    resetForm();
    load();
  }

  function startEdit(m: FamilyMember) {
    setEditingId(m.id);
    setFName(m.name);
    setFPhone(m.phone);
    setFChannel(m.channel);
  }

  function confirmDelete(m: FamilyMember) {
    Alert.alert('Remove contact', `Remove ${m.name}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          await deleteFamily(m.id);
          if (editingId === m.id) resetForm();
          load();
        },
      },
    ]);
  }

  async function savePatientName() {
    await setPatientName(patientName);
    Alert.alert('Saved', 'Patient name updated.');
  }

  return (
    <SafeAreaView style={styles.screen} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.account}>
          <View style={styles.flex}>
            <Text style={styles.accountLabel}>Signed in as</Text>
            <Text style={styles.accountEmail}>{user?.email ?? '—'}</Text>
          </View>
          <Pressable onPress={() => signOut()} style={styles.signOut}>
            <Ionicons name="log-out-outline" size={18} color={colors.danger} />
            <Text style={styles.signOutText}>Sign out</Text>
          </Pressable>
        </View>

        <Text style={styles.heading}>Patient name</Text>
        <Text style={styles.hint}>
          Used in alerts, e.g. "{patientName.trim() || 'Mom'} missed her 8:00 PM
          dose".
        </Text>
        <View style={styles.row}>
          <TextInput
            style={[styles.input, styles.flex]}
            value={patientName}
            onChangeText={setName}
            placeholder="e.g. Mom"
          />
          <Button title="Save" onPress={savePatientName} style={{ width: 90 }} />
        </View>

        <Text style={styles.heading}>Family contacts ({members.length})</Text>
        <Text style={styles.hint}>
          These people get a message when a dose is missed. No signup needed for
          them.
        </Text>
        {members.length === 0 && (
          <Text style={styles.empty}>No contacts added yet.</Text>
        )}
        {members.map((m) => (
          <View key={m.id} style={styles.memberRow}>
            <View style={styles.flex}>
              <Text style={styles.memberName}>{m.name}</Text>
              <Text style={styles.memberMeta}>
                {m.phone} · {m.channel === 'whatsapp' ? 'WhatsApp' : 'SMS'}
              </Text>
            </View>
            <Pressable
              hitSlop={8}
              onPress={() => startEdit(m)}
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

        <View style={styles.formCard}>
          <Text style={styles.formTitle}>
            {editingId ? 'Edit contact' : 'Add a contact'}
          </Text>
          <TextInput
            style={styles.input}
            value={fName}
            onChangeText={setFName}
            placeholder="Name (e.g. Daughter)"
          />
          <TextInput
            style={[styles.input, { marginTop: spacing.sm }]}
            value={fPhone}
            onChangeText={setFPhone}
            placeholder="Phone (e.g. +1 555 123 4567)"
            keyboardType="phone-pad"
          />
          <View style={styles.segment}>
            {(['whatsapp', 'sms'] as AlertChannel[]).map((c) => (
              <Pressable
                key={c}
                style={[styles.segItem, fChannel === c && styles.segItemActive]}
                onPress={() => setFChannel(c)}
              >
                <Text
                  style={[
                    styles.segText,
                    fChannel === c && styles.segTextActive,
                  ]}
                >
                  {c === 'whatsapp' ? 'WhatsApp' : 'SMS'}
                </Text>
              </Pressable>
            ))}
          </View>
          {!!error && <Text style={styles.error}>{error}</Text>}
          <View style={styles.row}>
            <Button
              title={editingId ? 'Save Contact' : 'Add Contact'}
              onPress={saveMember}
              style={styles.flex}
            />
            {editingId && (
              <Button
                title="Cancel"
                variant="subtle"
                onPress={resetForm}
                style={{ width: 100 }}
              />
            )}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, paddingBottom: 48 },
  flex: { flex: 1 },
  account: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  accountLabel: { fontSize: 12, color: colors.muted, fontWeight: '700' },
  accountEmail: { fontSize: 15, color: colors.text, fontWeight: '700' },
  signOut: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  signOutText: { color: colors.danger, fontWeight: '700' },
  heading: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.text,
    marginTop: spacing.xl,
  },
  hint: {
    fontSize: 13,
    color: colors.muted,
    marginTop: 2,
    marginBottom: spacing.md,
  },
  row: { flexDirection: 'row', gap: spacing.sm, alignItems: 'center' },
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
  empty: { color: colors.muted, fontStyle: 'italic', marginBottom: spacing.sm },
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
  iconBtn: { padding: spacing.sm },
  formCard: {
    backgroundColor: colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    marginTop: spacing.md,
  },
  formTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.text,
    marginBottom: spacing.md,
  },
  segment: {
    flexDirection: 'row',
    backgroundColor: colors.border,
    borderRadius: 12,
    padding: 3,
    marginTop: spacing.sm,
    marginBottom: spacing.md,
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
  error: { color: colors.danger, marginBottom: spacing.sm, fontSize: 14 },
});
