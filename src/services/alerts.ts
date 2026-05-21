import * as SMS from 'expo-sms';
import { Linking } from 'react-native';
import { formatTime12 } from '../utils/date';

/** Strips everything except digits and a leading +. */
function normalizePhone(phone: string): string {
  const trimmed = phone.trim();
  const plus = trimmed.startsWith('+') ? '+' : '';
  return plus + trimmed.replace(/[^\d]/g, '');
}

/**
 * Builds the family alert message, e.g.
 * "Mom missed her 8:00 PM Blood Pressure pill."
 */
export function buildAlertMessage(
  patientName: string,
  medicineName: string,
  dose: string,
  time: string,
): string {
  const who = patientName.trim() || 'Your family member';
  const doseLabel = dose.trim() ? ` (${dose.trim()})` : '';
  return `${who} missed the ${formatTime12(time)} ${medicineName}${doseLabel} dose. Please check in with them.`;
}

/** Opens WhatsApp with a prefilled message. Returns false if WhatsApp is absent. */
export async function openWhatsApp(
  phone: string,
  text: string,
): Promise<boolean> {
  const num = normalizePhone(phone).replace('+', '');
  const appUrl = `whatsapp://send?phone=${num}&text=${encodeURIComponent(text)}`;
  try {
    if (await Linking.canOpenURL(appUrl)) {
      await Linking.openURL(appUrl);
      return true;
    }
  } catch {
    // fall through to web fallback
  }
  const webUrl = `https://wa.me/${num}?text=${encodeURIComponent(text)}`;
  try {
    await Linking.openURL(webUrl);
    return true;
  } catch {
    return false;
  }
}

/** Opens the SMS composer with a prefilled message. */
export async function openSms(phone: string, text: string): Promise<boolean> {
  const num = normalizePhone(phone);
  try {
    if (await SMS.isAvailableAsync()) {
      await SMS.sendSMSAsync([num], text);
      return true;
    }
  } catch {
    // fall through to sms: URL
  }
  try {
    await Linking.openURL(`sms:${num}?body=${encodeURIComponent(text)}`);
    return true;
  } catch {
    return false;
  }
}

/** Sends the alert using the family member's preferred channel. */
export async function sendAlert(
  channel: 'whatsapp' | 'sms',
  phone: string,
  text: string,
): Promise<boolean> {
  return channel === 'whatsapp'
    ? openWhatsApp(phone, text)
    : openSms(phone, text);
}
