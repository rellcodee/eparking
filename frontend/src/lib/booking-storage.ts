import { apiFetch } from '@/lib/api';
import type { ActiveBooking } from '@/types/api';

export function getBookingStorageKey(userId: string) {
  return `eparking_active_booking_${userId}`;
}

export function saveActiveBookingCode(userId: string, kodeBooking: string) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(getBookingStorageKey(userId), kodeBooking);
}

export function clearActiveBookingCode(userId: string) {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(getBookingStorageKey(userId));
}

export async function fetchAndValidateActiveBooking(
  userId: string,
): Promise<ActiveBooking | null> {
  if (typeof window === 'undefined') return null;
  const savedCode = localStorage.getItem(getBookingStorageKey(userId));
  if (!savedCode) return null;

  try {
    return await apiFetch<ActiveBooking>(`/booking/${savedCode}`);
  } catch {
    localStorage.removeItem(getBookingStorageKey(userId));
    return null;
  }
}

