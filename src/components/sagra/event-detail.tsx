import type { ReactNode } from 'react';
import { Bell, Check, MapPin } from 'lucide-react-native';
import { TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '@/constants/theme';
import { mapUtils, type MapDestination } from '@/utils/map-utils';
import { ThemedText } from '../themed-text';
import { ThemedView } from '../themed-view';
import BackButton from './back-button';
import SagraHero from './sagra-hero';
import ShareButton, { type EventShare } from './share-button';

export type FollowAction = {
  active: boolean;
  concluded: boolean;
  onToggle: () => void;
};

type EventDetailProps = {
  poster?: string | null;
  fallbackCover?: number;
  actionColor?: string;
  actions?: {
    destination?: MapDestination;
    share: EventShare;
    follow?: FollowAction;
  };
  children: ReactNode;
};

export default function EventDetail({
  poster,
  fallbackCover,
  actionColor,
  actions,
  children,
}: EventDetailProps) {
  const insets = useSafeAreaInsets();
  const destination = actions?.destination;
  const follow = actions?.follow;
  const primaryBg = actionColor ?? Colors.primary;

  return (
    <View className="flex-1">
      <SagraHero source={poster} fallbackCover={fallbackCover} />
      <BackButton />
      <ThemedView className="rounded-3xl -mt-12 flex-1 pt-3">{children}</ThemedView>
      {actions && (
        <ThemedView
          className="px-4 pt-4 flex-row gap-3"
          style={{ paddingBottom: Math.max(insets.bottom, 16) }}
        >
          <ShareButton {...actions.share} />

          {follow?.concluded ? (
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={
                follow.active
                  ? 'Rimuovi avviso prossima edizione'
                  : 'Avvisami per la prossima edizione'
              }
              accessibilityState={{ selected: follow.active }}
              onPress={follow.onToggle}
              style={{
                backgroundColor: follow.active ? '#fff0ea' : primaryBg,
                borderWidth: follow.active ? 1.5 : 0,
                borderColor: follow.active ? primaryBg : 'transparent',
              }}
              className="flex-1 py-4 px-4 rounded-3xl flex-row gap-2.5 items-center justify-center"
            >
              {follow.active ? (
                <Check size={20} color={primaryBg} strokeWidth={2.5} />
              ) : (
                <Bell size={20} color="#fff" />
              )}
              <ThemedText
                className="font-bold font-title text-center"
                style={{ color: follow.active ? primaryBg : '#fff' }}
              >
                {follow.active ? 'Avviso attivo' : 'Avvisami prossima edizione'}
              </ThemedText>
            </TouchableOpacity>
          ) : (
            <>
              {follow && (
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={
                    follow.active ? 'Smetti di seguire la sagra' : 'Segui la sagra'
                  }
                  accessibilityState={{ selected: follow.active }}
                  onPress={follow.onToggle}
                  style={{
                    backgroundColor: follow.active ? Colors.primary : '#ffffff',
                  }}
                  className="p-5 rounded-3xl shadow-xl shadow-black/10 items-center justify-center"
                >
                  <Bell
                    size={22}
                    color={follow.active ? '#ffffff' : '#181412'}
                    fill={follow.active ? '#ffffff' : 'transparent'}
                  />
                </TouchableOpacity>
              )}
              {destination && (
                <TouchableOpacity
                  accessibilityRole="button"
                  onPress={() => mapUtils.openDirections(destination)}
                  style={actionColor ? { backgroundColor: actionColor } : undefined}
                  className={`flex-1 py-4 bg-primary rounded-3xl flex-row gap-3 items-center justify-center ${
                    actionColor ? '' : 'shadow-xl shadow-primary/20'
                  }`}
                >
                  <MapPin color="#fff" />
                  <ThemedText className="font-bold font-title" style={{ color: '#fff' }}>
                    Come arrivare
                  </ThemedText>
                </TouchableOpacity>
              )}
            </>
          )}
        </ThemedView>
      )}
    </View>
  );
}
