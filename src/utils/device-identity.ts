import * as SecureStore from 'expo-secure-store';

const DEVICE_ID_KEY = 'sagramanije_device_id';

let cachedDeviceId: string | null = null;

function generateUuidV4(): string {
  if (typeof globalThis.crypto?.randomUUID === 'function') {
    return globalThis.crypto.randomUUID();
  }

  const bytes = new Uint8Array(16);
  if (typeof globalThis.crypto?.getRandomValues === 'function') {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < 16; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;

  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

/**
 * Restituisce un identificativo UUID anonimo persistito in Keychain (iOS) / Keystore (Android).
 * Non contiene alcun dato personale e permette di gestire le notifiche senza login.
 */
export async function getAnonymousDeviceId(): Promise<string> {
  if (cachedDeviceId) return cachedDeviceId;

  try {
    const stored = await SecureStore.getItemAsync(DEVICE_ID_KEY);
    if (stored) {
      cachedDeviceId = stored;
      return stored;
    }
  } catch {
    // Continua creando un nuovo ID se lo storage sicuro fallisce temporaneamente.
  }

  const created = generateUuidV4();
  cachedDeviceId = created;
  try {
    await SecureStore.setItemAsync(DEVICE_ID_KEY, created, {
      keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK,
    });
  } catch {
    // Best-effort persistence
  }
  return created;
}
