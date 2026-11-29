import { useRef, useState } from 'react';
import { useRouter } from 'expo-router';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { Image } from 'expo-image';
import Animated from 'react-native-reanimated';
import { Calendar, MapPin } from 'lucide-react-native';
import DateFormatter from '@/components/date-formatter';
import { ThemedText } from '@/components/themed-text';
import { MarketColors } from '@/constants/theme';
import { useSharedTransition } from '@/context/shared-transition';
import { formatDistance } from '@/services/sagra.service';
import type { Sagra } from '@/types/sagra';
import { marketHref, marketPlace } from '@/utils/mercatini';
import { marketCover } from './market-cover';

type Props = { market: Sagra };

export default function MarketCard({ market }: Props) {
  const distance = market.distanza_km;
  const place = marketPlace(market);
  const router = useRouter();
  const { imageRef, imageStyle, startTransition } = useSharedTransition();
  const displayedUrl = useRef<string | null>(null);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const cover = marketCover(market.id);
  const url = market.locandina !== failedUrl ? market.locandina : null;

  const openDetails = () => {
    const poster = url && url === displayedUrl.current ? url : undefined;
    const href = marketHref(market);
    startTransition(poster ?? cover, () => {
      router.push({ ...href, params: { ...href.params, locandina: poster } });
    });
  };

  return (
    <TouchableOpacity accessibilityRole="button" activeOpacity={0.9}
      onPress={openDetails}
      className="overflow-hidden rounded-3xl bg-white">
      <View className="h-36">
        <Animated.View ref={imageRef} collapsable={false} style={[StyleSheet.absoluteFill, imageStyle]}>
          <Image source={cover} contentFit="cover" style={StyleSheet.absoluteFill} />
          {url && (
            <Image source={url} contentFit="cover" style={StyleSheet.absoluteFill}
              onDisplay={() => { displayedUrl.current = url; }}
              onError={() => setFailedUrl(url)} />
          )}
        </Animated.View>
        <View className="flex-row justify-between items-start p-4">
          <View className="rounded-full px-3 py-2" style={{ backgroundColor: MarketColors.berry }}>
            <ThemedText type="smallBold" style={{ color: '#fff' }}>Mercatino di Natale</ThemedText>
          </View>
          {distance != null && (
            <View className="rounded-full bg-white px-3 py-2"><ThemedText type="smallBold">{formatDistance(distance)}</ThemedText></View>
          )}
        </View>
      </View>
      <View className="p-5">
        <ThemedText type="subtitle">{market.nome_sagra}</ThemedText>
        {!!place && <View className="mt-1 flex-row items-center gap-1">
          <MapPin size={14} color="#796c61" />
          <ThemedText className="flex-1" type="small" themeColor="textSecondary">{place}</ThemedText>
        </View>}
        <View className="mt-3 self-start flex-row items-center gap-2 rounded-xl px-3 py-1.5"
          style={{ backgroundColor: MarketColors.blush }}>
          <Calendar size={16} color={MarketColors.berry} />
          <DateFormatter sagra={market} />
        </View>
      </View>
    </TouchableOpacity>
  );
}
