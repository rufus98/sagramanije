import * as Notifications from 'expo-notifications';
import { Stack, useRouter } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import * as SystemUI from 'expo-system-ui';
import { useEffect, useRef } from 'react';
import { AppState, StatusBar, View } from 'react-native';

import { MarketSeasonProvider } from '@/context/market-season';
import { SharedTransitionProvider } from '@/context/shared-transition';
import { useHasSeenOnboarding } from '@/hooks/use-onboarding';
import {
  extractSagraIdFromNotification,
  syncPendingPushQueue,
} from '@/services/notifications.service';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { KeyboardProvider } from 'react-native-keyboard-controller';

// senza questo lo splash nativo sparisce appena si attacca la RootView, cioè
// prima che il JS abbia disegnato: sotto resta il vuoto (nero) finché il
// bundle non e' pronto. Lo teniamo su fino al primo layout dell'albero.
SplashScreen.preventAutoHideAsync();
SplashScreen.setOptions({ fade: true, duration: 300 });

const queryClient = new QueryClient();

SystemUI.setBackgroundColorAsync('#fff7ee');

function PushNotificationsCoordinator({ enabled }: { enabled: boolean }) {
  const router = useRouter();
  const handledIdRef = useRef<string | null>(null);
  const lastResponse = Notifications.useLastNotificationResponse();

  // Gestisce l'apertura da cold start toccando una notifica push.
  useEffect(() => {
    if (!enabled || !lastResponse) return;
    if (lastResponse.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) {
      return;
    }
    const reqId = lastResponse.notification.request.identifier;
    if (handledIdRef.current === reqId) return;

    const sagraId = extractSagraIdFromNotification(lastResponse);
    if (sagraId) {
      handledIdRef.current = reqId;
      router.push({
        pathname: '/sagra/[id]',
        params: { id: String(sagraId) },
      });
    }
  }, [enabled, lastResponse, router]);

  // Gestisce il tap su notifica mentre l'app è in foreground o background.
  useEffect(() => {
    if (!enabled) return;
    const subscription = Notifications.addNotificationResponseReceivedListener(
      (response) => {
        if (response.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) {
          return;
        }
        const reqId = response.notification.request.identifier;
        if (handledIdRef.current === reqId) return;
        const sagraId = extractSagraIdFromNotification(response);
        if (sagraId) {
          handledIdRef.current = reqId;
          router.push({
            pathname: '/sagra/[id]',
            params: { id: String(sagraId) },
          });
        }
      },
    );
    return () => subscription.remove();
  }, [enabled, router]);

  // Sync silenzioso del token e della coda iscrizioni all'avvio e al ritorno in foreground.
  useEffect(() => {
    if (!enabled) return;
    void syncPendingPushQueue();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        void syncPendingPushQueue();
      }
    });
    return () => sub.remove();
  }, [enabled]);

  return null;
}

export default function RootLayout() {
  // al primo avvio le rotte dell'app sono spente: expo-router ripiega
  // sull'onboarding, e quando il flag diventa true riporta alla home
  // svuotando la history (niente back verso il carosello)
  const hasSeenOnboarding = useHasSeenOnboarding();

  return (
    <QueryClientProvider client={queryClient}>
      <KeyboardProvider>
        <StatusBar barStyle={'dark-content'} />
        <MarketSeasonProvider>
          <SharedTransitionProvider>
            <PushNotificationsCoordinator enabled={hasSeenOnboarding} />
            <View style={{ flex: 1 }} onLayout={() => SplashScreen.hideAsync()}>
              <Stack screenOptions={{ headerShown: false }}>
                <Stack.Protected guard={hasSeenOnboarding}>
                  <Stack.Screen name="index" />
                  <Stack.Screen name="(tabs)" />
                  <Stack.Screen name="mercatino/[id]" options={{ animation: 'fade' }} />
                  <Stack.Screen name="sagra/[id]" options={{ animation: 'fade' }} />
                  <Stack.Screen name="sagra/[id]/attivita" options={{ animation: 'fade' }} />
                  <Stack.Screen name="esplora/provincia/[sigla]" />
                  <Stack.Screen name="esplora/sapore/[id]" />
                  <Stack.Screen name="esplora/seguite" />
                  <Stack.Screen name="esplora/tappe" />
                </Stack.Protected>
                <Stack.Protected guard={!hasSeenOnboarding}>
                  <Stack.Screen name="onboarding" />
                </Stack.Protected>
              </Stack>
            </View>
          </SharedTransitionProvider>
        </MarketSeasonProvider>
      </KeyboardProvider>
    </QueryClientProvider>
  );
}
