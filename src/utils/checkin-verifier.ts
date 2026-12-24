import * as Location from 'expo-location';
import { isTrueSagra, type Sagra } from '@/types/sagra';
import { hasMapCoordinates } from '@/utils/map-utils';

export const CHECKIN_MAX_DISTANCE_METERS = 1000;
const CHECKIN_GRACE_HOURS = 3;

export type EventPeriodStatus = 'in_corso' | 'confermata' | 'conclusa';

/** Distanza geodetica in metri tramite formula di Haversine (funziona anche offline). */
export function haversineDistanceMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6_371_000;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function getEventPeriodStatus(
  event: Pick<Sagra, 'data_inizio' | 'data_fine'>,
  now: Date = new Date(),
): EventPeriodStatus {
  const start = event.data_inizio;
  if (!start) return 'conclusa';

  const startBoundary = new Date(
    start.getFullYear(),
    start.getMonth(),
    start.getDate(),
    0,
    0,
    0,
    0,
  );

  const endRef = event.data_fine ?? start;
  // Margine fino alle 03:00 del giorno successivo per chi partecipa a cena tarda.
  const endBoundary = new Date(
    endRef.getFullYear(),
    endRef.getMonth(),
    endRef.getDate() + 1,
    CHECKIN_GRACE_HOURS,
    0,
    0,
    0,
  );

  if (now >= startBoundary && now <= endBoundary) return 'in_corso';
  if (now < startBoundary) return 'confermata';
  return 'conclusa';
}

export function getEditionYear(
  event: Pick<Sagra, 'data_inizio' | 'data_fine'>,
): number {
  return (
    event.data_inizio?.getFullYear() ??
    event.data_fine?.getFullYear() ??
    new Date().getFullYear()
  );
}

export type CheckinVerifyResult =
  | { ok: true; distanceMeters: number }
  | { ok: false; reason: 'not_sagra' | 'not_active' | 'no_coordinates' | 'permission_denied' | 'permission_blocked' | 'gps_disabled' | 'gps_unavailable' }
  | { ok: false; reason: 'too_far'; distanceMeters: number };

async function readCurrentPositionOfflineSafe(): Promise<Location.LocationObject | null> {
  // Prova prima un fix fresco con timeout ragionevole (il GNSS funziona anche senza rete);
  // se l'hardware è lento ripiega sull'ultima posizione nota recente (< 3 min).
  try {
    const freshPromise = Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
      mayShowUserSettingsDialog: true,
    });
    const timeoutPromise = new Promise<null>((resolve) =>
      setTimeout(() => resolve(null), 10_000),
    );
    const fresh = await Promise.race([freshPromise, timeoutPromise]);
    if (fresh) return fresh;
  } catch {
    // Fallback sotto
  }

  try {
    return await Location.getLastKnownPositionAsync({
      maxAge: 180_000,
      requiredAccuracy: 250,
    });
  } catch {
    return null;
  }
}

export async function verifyGpsCheckin(
  event: Pick<Sagra, 'category' | 'tipo' | 'data_inizio' | 'data_fine' | 'lat' | 'leng'>,
): Promise<CheckinVerifyResult> {
  if (!isTrueSagra(event)) {
    return { ok: false, reason: 'not_sagra' };
  }
  if (getEventPeriodStatus(event) !== 'in_corso') {
    return { ok: false, reason: 'not_active' };
  }
  if (!hasMapCoordinates(event)) {
    return { ok: false, reason: 'no_coordinates' };
  }

  // Controlla prima i permessi senza richiedere di nuovo se già concessi (best practice SDK 57).
  let perm = await Location.getForegroundPermissionsAsync();
  if (!perm.granted) {
    if (!perm.canAskAgain) {
      return { ok: false, reason: 'permission_blocked' };
    }
    perm = await Location.requestForegroundPermissionsAsync();
    if (!perm.granted) {
      return { ok: false, reason: 'permission_denied' };
    }
  }

  const servicesOn = await Location.hasServicesEnabledAsync();
  if (!servicesOn) {
    return { ok: false, reason: 'gps_disabled' };
  }

  const pos = await readCurrentPositionOfflineSafe();
  if (!pos) {
    return { ok: false, reason: 'gps_unavailable' };
  }

  const distanceMeters = Math.round(
    haversineDistanceMeters(
      pos.coords.latitude,
      pos.coords.longitude,
      event.lat,
      event.leng,
    ),
  );

  if (distanceMeters <= CHECKIN_MAX_DISTANCE_METERS) {
    return { ok: true, distanceMeters };
  }
  return { ok: false, reason: 'too_far', distanceMeters };
}
