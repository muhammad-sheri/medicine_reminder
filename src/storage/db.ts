import { doc, getDoc, setDoc } from 'firebase/firestore';
import { DoseLogEntry, FamilyMember, Medicine } from '../models/types';
import { auth, firestore } from '../services/firebase';

/**
 * Firestore-backed storage. Each collection is a single document under
 * `users/{uid}/data/{name}` holding an `items` array. The dataset for a
 * personal medication tracker is small, so whole-document reads/writes are
 * simple and cheap, and keep this a clean async CRUD layer.
 */

type CollectionName = 'medicines' | 'doseLog' | 'family';

function requireUid(): string {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Not signed in.');
  return uid;
}

function collectionDoc(name: CollectionName | 'settings') {
  return doc(firestore, 'users', requireUid(), 'data', name);
}

async function readList<T>(name: CollectionName): Promise<T[]> {
  const snap = await getDoc(collectionDoc(name));
  const items = snap.exists() ? snap.data().items : undefined;
  return Array.isArray(items) ? (items as T[]) : [];
}

async function writeList<T>(name: CollectionName, items: T[]): Promise<void> {
  await setDoc(collectionDoc(name), { items });
}

export function newId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

/* ----------------------------- Medicines ----------------------------- */

export const getMedicines = () => readList<Medicine>('medicines');

export async function upsertMedicine(medicine: Medicine): Promise<void> {
  const list = await getMedicines();
  const idx = list.findIndex((m) => m.id === medicine.id);
  if (idx >= 0) list[idx] = medicine;
  else list.push(medicine);
  await writeList('medicines', list);
}

export async function getMedicine(id: string): Promise<Medicine | undefined> {
  const list = await getMedicines();
  return list.find((m) => m.id === id);
}

export async function deleteMedicine(id: string): Promise<void> {
  const list = await getMedicines();
  await writeList(
    'medicines',
    list.filter((m) => m.id !== id),
  );
}

/* ------------------------------ Dose log ------------------------------ */

export const getDoseLog = () => readList<DoseLogEntry>('doseLog');

export async function upsertDoseLog(entry: DoseLogEntry): Promise<void> {
  const list = await getDoseLog();
  const idx = list.findIndex((d) => d.id === entry.id);
  if (idx >= 0) list[idx] = entry;
  else list.push(entry);
  await writeList('doseLog', list);
}

export async function getDoseLogEntry(
  id: string,
): Promise<DoseLogEntry | undefined> {
  const list = await getDoseLog();
  return list.find((d) => d.id === id);
}

export async function replaceDoseLog(list: DoseLogEntry[]): Promise<void> {
  await writeList('doseLog', list);
}

export async function deleteDoseLogForMedicine(
  medicineId: string,
): Promise<void> {
  const list = await getDoseLog();
  await writeList(
    'doseLog',
    list.filter((d) => d.medicineId !== medicineId),
  );
}

/* ---------------------------- Family members --------------------------- */

export const getFamily = () => readList<FamilyMember>('family');

export async function upsertFamily(member: FamilyMember): Promise<void> {
  const list = await getFamily();
  const idx = list.findIndex((f) => f.id === member.id);
  if (idx >= 0) list[idx] = member;
  else list.push(member);
  await writeList('family', list);
}

export async function deleteFamily(id: string): Promise<void> {
  const list = await getFamily();
  await writeList(
    'family',
    list.filter((f) => f.id !== id),
  );
}

/* ------------------------------ Settings ------------------------------ */

export async function getPatientName(): Promise<string> {
  const snap = await getDoc(collectionDoc('settings'));
  const name = snap.exists() ? snap.data().patientName : undefined;
  return typeof name === 'string' && name.trim() ? name : '';
}

export async function setPatientName(name: string): Promise<void> {
  await setDoc(collectionDoc('settings'), { patientName: name.trim() });
}
