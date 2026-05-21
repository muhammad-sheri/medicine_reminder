import { DoseLogEntry, Medicine } from '../models/types';
import {
  getDoseLog,
  getMedicines,
  replaceDoseLog,
  upsertDoseLog,
} from '../storage/db';
import { addDays, dateStr, dateTimeFrom } from '../utils/date';
import { cancelDose, MISSED_DELAY_MINUTES, scheduleDose } from './notifications';

/** How many days ahead dose entries are generated for. */
export const LOOKAHEAD_DAYS = 14;

/** Deterministic id so the same dose is never duplicated. */
export function doseId(medicineId: string, date: string, time: string): string {
  return `${medicineId}_${date}_${time}`;
}

function appliesOn(medicine: Medicine, d: Date): boolean {
  if (medicine.frequency === 'daily') return true;
  return medicine.daysOfWeek.includes(d.getDay());
}

/**
 * Ensures dose log entries exist for every medicine across the lookahead
 * window, marks overdue pending entries as missed, and (re)schedules
 * notifications for upcoming doses.
 */
export async function syncDoseLog(): Promise<void> {
  const medicines = await getMedicines();
  const log = await getDoseLog();
  const byId = new Map(log.map((e) => [e.id, e]));
  const medById = new Map(medicines.map((m) => [m.id, m]));

  // Generate missing entries for the lookahead window.
  for (let offset = 0; offset < LOOKAHEAD_DAYS; offset++) {
    const day = addDays(new Date(), offset);
    const ds = dateStr(day);
    for (const med of medicines) {
      if (!appliesOn(med, day)) continue;
      for (const time of med.times) {
        const id = doseId(med.id, ds, time);
        if (!byId.has(id)) {
          const entry: DoseLogEntry = {
            id,
            medicineId: med.id,
            date: ds,
            time,
            status: 'pending',
            markedAt: null,
          };
          byId.set(id, entry);
        }
      }
    }
  }

  // Mark overdue pending entries as missed.
  const now = Date.now();
  for (const entry of byId.values()) {
    if (entry.status !== 'pending') continue;
    const due = dateTimeFrom(entry.date, entry.time).getTime();
    if (now > due + MISSED_DELAY_MINUTES * 60000) {
      entry.status = 'missed';
    }
  }

  const all = Array.from(byId.values());
  await replaceDoseLog(all);

  // (Re)schedule notifications for upcoming, still-pending doses.
  for (const entry of all) {
    if (entry.status !== 'pending') continue;
    const med = medById.get(entry.medicineId);
    if (!med) continue;
    const due = dateTimeFrom(entry.date, entry.time).getTime();
    if (now < due + MISSED_DELAY_MINUTES * 60000) {
      await scheduleDose(entry, med);
    }
  }
}

/** Drops future pending entries for a medicine and cancels their alarms. */
export async function clearFutureDoses(medicineId: string): Promise<void> {
  const log = await getDoseLog();
  const today = dateStr();
  const keep: DoseLogEntry[] = [];
  for (const entry of log) {
    const isFuturePending =
      entry.medicineId === medicineId &&
      entry.status === 'pending' &&
      entry.date >= today;
    if (isFuturePending) {
      await cancelDose(entry.id);
    } else {
      keep.push(entry);
    }
  }
  await replaceDoseLog(keep);
}

/** Updates a dose status and persists it. */
export async function setDoseStatus(
  entry: DoseLogEntry,
  status: DoseLogEntry['status'],
): Promise<void> {
  await upsertDoseLog({ ...entry, status, markedAt: Date.now() });
}
