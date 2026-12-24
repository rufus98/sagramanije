import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { Bell, Check } from 'lucide-react-native';
import { memo, useCallback, useRef } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { ThemedText } from '@/components/themed-text';
import { formatArchiveShortDate } from '@/constants/sapori-chips';
import { Colors, EventDetailColors } from '@/constants/theme';
import { useSharedTransition } from '@/context/shared-transition';
import { getMasterId, type Sagra } from '@/types/sagra';

export const ARCHIVE_ROW_HEIGHT = 98;
export const ARCHIVE_ROW_GAP = 10;

export function getArchiveRowLayout(
  _data: ArrayLike<unknown> | null | undefined,
  index: number,
) {
  return {
    length: ARCHIVE_ROW_HEIGHT,
    offset: (ARCHIVE_ROW_HEIGHT + ARCHIVE_ROW_GAP) * index,
    index,
  };
}

type Props = {
  sagra: Sagra;
  isFollowed: boolean;
  isStamped: boolean;
  tierHint?: 0 | 1 | 2;
  onToggleFollow: (sagra: Sagra) => void;
};

function SagraArchiveRowInner({
  sagra,
  isFollowed,
  isStamped,
  tierHint = 0,
  onToggleFollow,
}: Props) {
  const router = useRouter();
  const { imageRef, imageStyle, startTransition } = useSharedTransition();
  // Ref invece di state: nessun re-render al caricamento delle immagini durante lo scroll.
  const loadedPosterRef = useRef<string | null>(null);

  const poster = sagra.locandina;
  const isLive = sagra.stato === 'in_corso';
  const shortDate = formatArchiveShortDate(sagra);
  const subParts = [
    sagra.citta,
    shortDate,
    tierHint === 2 ? 'nel menù' : null,
  ].filter(Boolean);

  const openDetail = useCallback(() => {
    if (!poster) {
      router.push({
        pathname: '/sagra/[id]',
        params: { id: String(sagra.id) },
      });
      return;
    }

    const readyPoster = loadedPosterRef.current === poster ? poster : null;
    startTransition(readyPoster, () =>
      router.push({
        pathname: '/sagra/[id]',
        params: { id: String(sagra.id), locandina: poster },
      }),
    );
  }, [router, sagra.id, poster, startTransition]);

  const handleToggleFollow = useCallback(() => {
    onToggleFollow(sagra);
  }, [onToggleFollow, sagra]);

  return (
    <Pressable
      accessibilityRole="button"
      onPress={openDetail}
      style={styles.row}
      className="flex-row items-center gap-3 rounded-2xl bg-white px-2.5 pr-3.5 active:opacity-90"
    >
      {/* Miniatura 3:4 leggera (niente SVG, downscaling nativo e recyclingKey) + transizione condivisa al tap */}
      <View style={styles.thumbContainer}>
        <ThemedText
          className="text-xs font-bold"
          style={{ color: `${EventDetailColors.sagra}bf` }}
        >
          {sagra.provincia?.toUpperCase() || 'AB'}
        </ThemedText>

        {poster && (
          <Animated.View
            ref={imageRef}
            collapsable={false}
            style={[StyleSheet.absoluteFill, imageStyle]}
          >
            <Image
              source={poster}
              recyclingKey={String(sagra.id)}
              contentFit="cover"
              cachePolicy="memory-disk"
              allowDownscaling
              transition={120}
              style={StyleSheet.absoluteFill}
              onDisplay={() => {
                loadedPosterRef.current = poster;
              }}
            />
          </Animated.View>
        )}

        {isStamped ? (
          <View style={styles.stampedBadge}>
            <Check size={11} color="#ffffff" strokeWidth={3} />
          </View>
        ) : isLive ? (
          <View style={styles.liveBadge}>
            <ThemedText
              className="text-[10px] font-bold leading-none"
              style={{ color: '#ffffff' }}
            >
              Oggi
            </ThemedText>
          </View>
        ) : null}
      </View>

      <View className="flex-1 min-w-0">
        <ThemedText
          numberOfLines={2}
          className="text-sm font-bold leading-snug"
          style={{ color: '#181412' }}
        >
          {sagra.nome_sagra}
        </ThemedText>
        <ThemedText
          numberOfLines={1}
          className="mt-1 text-xs"
          style={{
            color: isLive ? '#1f6e45' : Colors.textSecondary,
            fontFamily: isLive
              ? 'PlusJakartaSans-SemiBold'
              : 'PlusJakartaSans-Regular',
          }}
        >
          {subParts.join(' · ')}
        </ThemedText>
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          isFollowed
            ? `Smetti di seguire ${sagra.nome_sagra}`
            : `Segui ${sagra.nome_sagra}`
        }
        accessibilityState={{ selected: isFollowed }}
        hitSlop={8}
        onPress={(e) => {
          e.stopPropagation();
          handleToggleFollow();
        }}
        className="h-9 w-9 items-center justify-center rounded-full active:opacity-80"
        style={{
          backgroundColor: isFollowed ? Colors.primary : '#f6ede3',
        }}
      >
        <Bell
          size={16}
          color={isFollowed ? '#ffffff' : Colors.textSecondary}
          fill={isFollowed ? '#ffffff' : 'transparent'}
        />
      </Pressable>
    </Pressable>
  );
}

export const SagraArchiveRow = memo(SagraArchiveRowInner);

export function buildFollowPayload(sagra: Sagra) {
  return {
    sagra_master_id: getMasterId(sagra),
    sagra_id: sagra.id,
    nome_sagra: sagra.nome_sagra,
    citta: sagra.citta,
    provincia: sagra.provincia,
  };
}

const styles = StyleSheet.create({
  row: {
    height: ARCHIVE_ROW_HEIGHT,
    borderWidth: 1,
    borderColor: '#f2e6da',
  },
  thumbContainer: {
    position: 'relative',
    width: 58,
    height: 78,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#f8ebe3',
    borderWidth: 1,
    borderColor: '#f0dcd0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stampedBadge: {
    position: 'absolute',
    bottom: 4,
    left: 4,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#1f6e45',
    alignItems: 'center',
    justifyContent: 'center',
  },
  liveBadge: {
    position: 'absolute',
    bottom: 4,
    left: 4,
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
    backgroundColor: '#1f6e45',
  },
});
