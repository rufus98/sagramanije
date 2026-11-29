import { Redirect, useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { ActivityIndicator, View } from 'react-native';
import { marketCover } from '@/components/mercatini/market-cover';
import EventDetails from '@/components/sagra/event-details';
import ErrorState from '@/components/ui/error-state';
import { EventDetailColors } from '@/constants/theme';
import { isMarket } from '@/utils/mercatini';
import { useMarketSeason } from '@/context/market-season';
import { sagraService } from '@/services/sagra.service';

export default function MercatinoPage() {
  const { id, distanza, locandina } = useLocalSearchParams<{ id: string; distanza?: string; locandina?: string }>();
  const { inSeason } = useMarketSeason();
  const validId = /^\d+$/.test(id);
  const detail = useQuery({
    queryKey: ['sagra', id],
    enabled: inSeason && validId,
    retry: false,
    queryFn: ({ signal }) => sagraService.getById(id, signal),
  });

  if (!inSeason) return <Redirect href="/" />;
  if (!validId || (detail.data && !isMarket(detail.data))) return <Redirect href="/mercatini" />;
  return (
    <EventDetails event={detail.data} kind="mercatino" poster={locandina} distance={distanza} fallbackCover={marketCover(detail.data?.id ?? Number(id))}>
      {detail.data ? undefined : detail.isError ? (
        <ErrorState message="Impossibile caricare questo mercatino." actionColor={EventDetailColors.mercatino}
          onRetry={() => detail.refetch()} isRetrying={detail.isFetching} />
      ) : (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color={EventDetailColors.mercatino} />
        </View>
      )}
    </EventDetails>
  );
}
