export type Frequency = 'daily' | 'weekly';

export type DoseStatus = 'pending' | 'taken' | 'skipped' | 'missed';

export type AlertChannel = 'whatsapp' | 'sms';

export interface Medicine {
  id: string;
  name: string;
  dose: string;
  /** Times of day in 24h "HH:mm" format. */
  times: string[];
  frequency: Frequency;
  /** Days of week (0=Sun .. 6=Sat). Used only when frequency is "weekly". */
  daysOfWeek: number[];
  createdAt: number;
}

export interface DoseLogEntry {
  id: string;
  medicineId: string;
  /** "YYYY-MM-DD" */
  date: string;
  /** "HH:mm" */
  time: string;
  status: DoseStatus;
  markedAt: number | null;
}

export interface FamilyMember {
  id: string;
  name: string;
  phone: string;
  channel: AlertChannel;
}

/** Maps a dose log entry id to its scheduled notification ids. */
export interface NotifRef {
  reminderId: string | null;
  missedId: string | null;
}

export type NotifMap = Record<string, NotifRef>;
