import { useRouter } from 'expo-router';
import { MapPin, Share2, Ticket } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import BackButton, {
  BACK_BUTTON_SIZE,
  useBackButtonOffset,
} from '@/components/sagra/back-button';
import { BadgeCard } from '@/components/tappe/badge-card';
import { StoryPreviewModal } from '@/components/tappe/story-preview-modal';
import { TagliandoCard } from '@/components/tappe/tagliando-card';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { computeBadges } from '@/constants/badges';
import { Colors, EventDetailColors } from '@/constants/theme';
import { useEsploraCatalog } from '@/hooks/use-esplora';
import { useTappe } from '@/hooks/use-tappe';

type Segment = 'tagliandi' | 'badge';

export default function LeMieTappeScreen() {
  const router = useRouter();
  const { top, left } = useBackButtonOffset();
  const insets = useSafeAreaInsets();

  const { data: catalog = [] } = useEsploraCatalog();
  const { tappe, provinces, yearsCountForMaster } = useTappe();

  const [segment, setSegment] = useState<Segment>('tagliandi');
  const [storyVisible, setStoryVisible] = useState(false);

  const badges = useMemo(() => computeBadges(tappe, catalog), [tappe, catalog]);
  const unlockedBadgesCount = useMemo(
    () => badges.filter((b) => b.unlocked).length,
    [badges],
  );

  return (
    <ThemedView className="flex-1">
      <BackButton backgroundColor="#ffffff" />

      {/* Header row with Share Story trigger */}
      <View
        className="flex-row items-center justify-between pr-5"
        style={{
          marginTop: top,
          marginLeft: left + BACK_BUTTON_SIZE + 12,
          minHeight: BACK_BUTTON_SIZE,
        }}
      >
        <View className="flex-1">
          <ThemedText type="title" accessibilityRole="header">
            Le mie tappe
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {tappe.length === 1 ? '1 tagliando' : `${tappe.length} tagliandi`} ·{' '}
            {provinces.size}/4 province
          </ThemedText>
        </View>

        {tappe.length > 0 && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Condividi le mie tappe"
            onPress={() => setStoryVisible(true)}
            className="h-11 w-11 items-center justify-center rounded-2xl bg-white active:opacity-80"
          >
            <Share2 size={18} color="#181412" />
          </Pressable>
        )}
      </View>

      {/* Compact stats summary */}
      <View className="mx-5 mt-4 flex-row gap-2.5">
        <View className="flex-1 rounded-2xl bg-white px-3.5 py-3 items-center">
          <ThemedText
            className="font-title text-xl"
            style={{ color: Colors.primary }}
          >
            {tappe.length}
          </ThemedText>
          <ThemedText className="text-xs font-semibold" themeColor="textSecondary">
            Tagliandi
          </ThemedText>
        </View>
        <View className="flex-1 rounded-2xl bg-white px-3.5 py-3 items-center">
          <ThemedText
            className="font-title text-xl"
            style={{ color: EventDetailColors.sagra }}
          >
            {provinces.size}/4
          </ThemedText>
          <ThemedText className="text-xs font-semibold" themeColor="textSecondary">
            Province
          </ThemedText>
        </View>
        <View className="flex-1 rounded-2xl bg-white px-3.5 py-3 items-center">
          <ThemedText
            className="font-title text-xl"
            style={{ color: '#176940' }}
          >
            {unlockedBadgesCount}/{badges.length}
          </ThemedText>
          <ThemedText className="text-xs font-semibold" themeColor="textSecondary">
            Badge
          </ThemedText>
        </View>
      </View>

      {/* Segmented control: Tagliandi | Badge */}
      <View
        className="mx-5 mt-4 flex-row rounded-2xl p-1"
        style={{ backgroundColor: '#efe6dc' }}
      >
        {(
          [
            { id: 'tagliandi', label: 'Tagliandi' },
            { id: 'badge', label: 'Badge' },
          ] as const
        ).map((tab) => {
          const active = segment === tab.id;
          return (
            <Pressable
              key={tab.id}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              onPress={() => setSegment(tab.id)}
              className="flex-1 items-center justify-center rounded-xl py-2.5"
              style={{
                backgroundColor: active ? '#ffffff' : 'transparent',
              }}
            >
              <ThemedText
                type="smallBold"
                style={{ color: active ? '#181412' : '#6b5d52' }}
              >
                {tab.label}
              </ThemedText>
            </Pressable>
          );
        })}
      </View>

      <ScrollView
        className="flex-1 px-5"
        contentContainerStyle={{
          paddingTop: 16,
          paddingBottom: Math.max(insets.bottom, 28),
        }}
        showsVerticalScrollIndicator={false}
      >
        {segment === 'tagliandi' ? (
          tappe.length === 0 ? (
            <View className="rounded-3xl bg-white p-6 items-center">
              <View
                className="h-14 w-14 items-center justify-center rounded-2xl mb-3"
                style={{ backgroundColor: '#fff0ea' }}
              >
                <Ticket size={26} color={EventDetailColors.sagra} />
              </View>
              <ThemedText type="defaultSemiBold" className="text-center">
                Ancora nessun tagliando
              </ThemedText>
              <ThemedText
                type="small"
                themeColor="textSecondary"
                className="mt-1.5 text-center"
              >
                Quando sei a una sagra in corso (entro 1 km), apri la sua scheda e
                tocca{' '}
                <ThemedText type="smallBold" style={{ color: Colors.primary }}>
                  Sono qui
                </ThemedText>{' '}
                per collezionare il tagliando — funziona anche senza campo!
              </ThemedText>
              <View
                className="mt-4 flex-row items-center gap-1.5 rounded-full px-3.5 py-2"
                style={{ backgroundColor: '#fff7ee' }}
              >
                <MapPin size={14} color={EventDetailColors.sagra} />
                <ThemedText
                  className="text-xs font-bold"
                  style={{ color: EventDetailColors.sagra }}
                >
                  Solo presenze verificate con GPS
                </ThemedText>
              </View>
            </View>
          ) : (
            <View className="gap-3">
              {tappe.map((tappa) => (
                <TagliandoCard
                  key={tappa.id}
                  tappa={tappa}
                  yearsCount={yearsCountForMaster(tappa.sagra_master_id)}
                  onPress={() =>
                    router.push({
                      pathname: '/sagra/[id]',
                      params: { id: String(tappa.sagra_id) },
                    })
                  }
                />
              ))}
            </View>
          )
        ) : (
          <View className="flex-row flex-wrap justify-between gap-y-3">
            {badges.map((badge) => (
              <BadgeCard key={badge.id} badge={badge} />
            ))}
          </View>
        )}
      </ScrollView>

      <StoryPreviewModal
        visible={storyVisible}
        tappe={tappe}
        provinces={provinces}
        unlockedBadgesCount={unlockedBadgesCount}
        yearsCountForMaster={yearsCountForMaster}
        onClose={() => setStoryVisible(false)}
      />
    </ThemedView>
  );
}
