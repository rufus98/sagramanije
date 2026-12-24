import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Alert, Linking, Platform } from 'react-native';
import { tappeDb } from '@/db/tappe-db';
import { getAnonymousDeviceId } from '@/utils/device-identity';

const SITE_URL = (
  process.env.EXPO_PUBLIC_SITE_URL || 'https://sagramanije.it'
).replace(/\/$/, '');

export const ANDROID_CHANNEL_ID = 'aggiornamenti-sagre';

// In Expo SDK 57 le notifiche in foreground sono nascoste di default se non configuriamo l'handler.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

let channelInitialized = false;
let cachedPushToken: string | null = null;
let lastSyncedToken: string | null = null;

function getPlatform(): 'ios' | 'android' | null {
  if (Platform.OS === 'ios') return 'ios';
  if (Platform.OS === 'android') return 'android';
  return null;
}

function getEasProjectId(): string | undefined {
  return (
    Constants.expoConfig?.extra?.eas?.projectId ??
    Constants.easConfig?.projectId
  );
}

/**
 * Su Android 13+ creare il canale PRIMA di chiedere il permesso è necessario
 * affinché il dialog di sistema compaia correttamente.
 */
export async function ensureAndroidNotificationChannel(): Promise<void> {
  if (Platform.OS !== 'android' || channelInitialized) return;
  try {
    await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL_ID, {
      name: 'Aggiornamenti sagre',
      description: 'Avvisi quando vengono annunciate nuove edizioni o programmi delle sagre che segui.',
      importance: Notifications.AndroidImportance.DEFAULT,
      vibrationPattern: [0, 200, 150, 200],
      lightColor: '#ec5a35',
    });
    channelInitialized = true;
  } catch (err) {
    console.warn('[push] Creazione canale Android fallita', err);
  }
}

export type PushTokenOutcome =
  | { status: 'ready'; token: string; platform: 'ios' | 'android' }
  | { status: 'not_granted' | 'denied' | 'blocked' | 'simulator' | 'error' };

export async function requestAndGetPushToken({
  interactive,
}: {
  interactive: boolean;
}): Promise<PushTokenOutcome> {
  const platform = getPlatform();
  if (!platform) return { status: 'simulator' };

  await ensureAndroidNotificationChannel();

  const existing = await Notifications.getPermissionsAsync();
  let granted = existing.granted;

  if (!granted) {
    if (!interactive) {
      return { status: 'not_granted' };
    }

    if (!existing.canAskAgain) {
      Alert.alert(
        'Notifiche disattivate',
        'La sagra è stata salvata nei tuoi preferiti, ma per ricevere gli avvisi sulle prossime edizioni devi abilitare le notifiche dalle Impostazioni.',
        [
          { text: 'Più tardi', style: 'cancel' },
          { text: 'Apri Impostazioni', onPress: () => Linking.openSettings() },
        ],
      );
      return { status: 'blocked' };
    }

    const asked = await Notifications.requestPermissionsAsync();
    granted = asked.granted;
    if (!granted) {
      return { status: 'denied' };
    }
  }

  if (!Device.isDevice) {
    return { status: 'simulator' };
  }

  if (cachedPushToken) {
    return { status: 'ready', token: cachedPushToken, platform };
  }

  const projectId = getEasProjectId();
  if (!projectId) {
    console.warn('[push] extra.eas.projectId mancante in app.json');
    return { status: 'error' };
  }

  try {
    const tokenRes = await Notifications.getExpoPushTokenAsync({ projectId });
    cachedPushToken = tokenRes.data;
    return { status: 'ready', token: tokenRes.data, platform };
  } catch (err) {
    console.warn('[push] getExpoPushTokenAsync fallito', err);
    return { status: 'error' };
  }
}

async function syncDeviceTokenRemote(
  deviceId: string,
  token: string,
  platform: 'ios' | 'android',
): Promise<boolean> {
  if (lastSyncedToken === token) return true;
  try {
    const res = await fetch(`${SITE_URL}/api/notifiche/dispositivo`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        device_id: deviceId,
        expo_push_token: token,
        platform,
      }),
    });
    if (res.ok) {
      lastSyncedToken = token;
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

async function subscribeRemote(
  deviceId: string,
  sagraMasterId: number,
  token: string,
  platform: 'ios' | 'android',
): Promise<boolean> {
  try {
    const res = await fetch(`${SITE_URL}/api/notifiche/iscrizioni`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        device_id: deviceId,
        sagra_master_id: sagraMasterId,
        expo_push_token: token,
        platform,
      }),
    });
    if (res.ok) {
      lastSyncedToken = token;
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

async function unsubscribeRemote(
  deviceId: string,
  sagraMasterId: number,
): Promise<boolean> {
  try {
    const res = await fetch(`${SITE_URL}/api/notifiche/iscrizioni`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        device_id: deviceId,
        sagra_master_id: sagraMasterId,
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

/** Chiamata al tap su 🔔 per seguire una sagra: chiede permesso contestuale e sincronizza. */
export async function syncFollowSagraPush(sagraMasterId: number): Promise<void> {
  const tokenRes = await requestAndGetPushToken({ interactive: true });
  if (tokenRes.status !== 'ready') return;

  const deviceId = await getAnonymousDeviceId();
  const ok = await subscribeRemote(
    deviceId,
    sagraMasterId,
    tokenRes.token,
    tokenRes.platform,
  );
  if (ok) {
    await tappeDb.markSagraSyncStatus(sagraMasterId, 'synced');
    // Approfitta del permesso appena concesso per sincronizzare eventuali sagre salvate prima.
    void syncPendingPushQueue();
  }
}

/** Chiamata al tap su 🔔 per smettere di seguire una sagra. */
export async function syncUnfollowSagraPush(sagraMasterId: number): Promise<void> {
  const deviceId = await getAnonymousDeviceId();
  const ok = await unsubscribeRemote(deviceId, sagraMasterId);
  if (ok) {
    await tappeDb.hardDeleteSagraSeguita(sagraMasterId);
  }
}

/**
 * Sync silenzioso (MAI mostra popup permessi): aggiorna il token se cambiato
 * e smaltisce eventuali iscrizioni/disiscrizioni fatte offline o prima di abilitare le push.
 */
export async function syncPendingPushQueue(): Promise<void> {
  const pending = await tappeDb.listPendingSagreSync();
  const activeFollowed = await tappeDb.listSagreSeguite();

  if (pending.length === 0 && activeFollowed.length === 0) return;

  const deviceId = await getAnonymousDeviceId();

  // Gestisci prima eventuali disiscrizioni pendenti (non richiedono il token push)
  for (const row of pending) {
    if (row.stato_sync === 'pending_remove') {
      const ok = await unsubscribeRemote(deviceId, row.sagra_master_id);
      if (ok) await tappeDb.hardDeleteSagraSeguita(row.sagra_master_id);
    }
  }

  const toAdd = pending.filter(
    (r) => r.stato_sync === 'local' || r.stato_sync === 'pending_add',
  );
  if (toAdd.length === 0 && activeFollowed.length === 0) return;

  const tokenRes = await requestAndGetPushToken({ interactive: false });
  if (tokenRes.status !== 'ready') return;

  if (activeFollowed.length > 0) {
    await syncDeviceTokenRemote(deviceId, tokenRes.token, tokenRes.platform);
  }

  for (const row of toAdd) {
    const ok = await subscribeRemote(
      deviceId,
      row.sagra_master_id,
      tokenRes.token,
      tokenRes.platform,
    );
    if (ok) {
      await tappeDb.markSagraSyncStatus(row.sagra_master_id, 'synced');
    }
  }
}

/** Estrae `sagraId` dal payload data di una notifica ricevuta. */
export function extractSagraIdFromNotification(
  response: Notifications.NotificationResponse | null | undefined,
): number | null {
  if (!response) return null;
  const data = response.notification.request.content.data as
    | Record<string, unknown>
    | undefined;
  const raw = data?.sagraId;
  const parsed = Number(raw);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}
