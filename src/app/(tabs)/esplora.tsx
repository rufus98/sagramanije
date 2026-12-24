import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { Bell, ChevronRight, Ticket } from 'lucide-react-native';
import { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTabScrollBottomPadding } from '@/components/app-tabs';
import { EsploraSearchBar } from '@/components/esplora/esplora-search-bar';
import { MonthFilterStrip } from '@/components/esplora/month-filter-strip';
import {
  ARCHIVE_ROW_GAP,
  buildFollowPayload,
  getArchiveRowLayout,
  SagraArchiveRow,
} from '@/components/esplora/sagra-archive-row';
import { SagraLandscape } from '@/components/sagra/festa-decorations';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import ErrorState from '@/components/ui/error-state';
import {
  getMeseCode,
  getSaporeTier,
  matchesEsploraSearch,
  PROVINCE_ABRUZZO,
  SAPORI_CHIPS,
  type MeseFilterId,
} from '@/constants/sapori-chips';
import { Colors, EventDetailColors } from '@/constants/theme';
import { useEsploraCatalog } from '@/hooks/use-esplora';
import { useSagreSeguite } from '@/hooks/use-sagre-seguite';
import { useTappe } from '@/hooks/use-tappe';
import { getMasterId, type Sagra } from '@/types/sagra';

export default function EsploraScreen() {
  const router = useRouter();
  const paddingBottom = useTabScrollBottomPadding();
  const { data: sagre = [], isLoading, isError, isFetching, refetch } = useEsploraCatalog();
  const { isFollowed, toggleFollow, count: followedCount } = useSagreSeguite();
  const { tappe, isStampedMaster, provinces: stampedProvinces, totalCount: tagliandiCount } = useTappe();

  const [search, setSearch] = useState('');
  const [monthFilter, setMonthFilter] = useState<MeseFilterId>('ALL');

  const isSearching = search.trim().length > 0;

  const saporeCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const chip of SAPORI_CHIPS) {
      let count = 0;
      for (const s of sagre) {
        if (getSaporeTier(s, chip.id) > 0) count += 1;
      }
      map.set(chip.id, count);
    }
    return map;
  }, [sagre]);

  const provinceStats = useMemo(() => {
    return PROVINCE_ABRUZZO.map((prov) => {
      const list = sagre.filter(
        (s) => s.provincia?.trim().toUpperCase() === prov.sigla,
      );
      const liveToday = list.filter((s) => s.stato === 'in_corso').length;
      const stampedMasters = new Set(
        tappe
          .filter((t) => t.provincia?.trim().toUpperCase() === prov.sigla)
          .map((t) => t.sagra_master_id),
      ).size;
      const pct =
        list.length > 0 && stampedMasters > 0
          ? Math.min(100, Math.max(10, Math.round((stampedMasters / list.length) * 100)))
          : 0;
      const fanPosters = list
        .map((s) => s.locandina)
        .filter((url): url is string => Boolean(url))
        .slice(0, 3);
      return {
        ...prov,
        totale: list.length,
        liveToday,
        stampedMasters,
        pct,
        fanPosters,
      };
    });
  }, [sagre, tappe]);

  const searchResults = useMemo(() => {
    if (!isSearching) return { items: [] as Sagra[], availableMonths: new Set<MeseFilterId>() };
    const matched = sagre.filter((s) => matchesEsploraSearch(s, search));
    const availableMonths = new Set<MeseFilterId>(matched.map((s) => getMeseCode(s)));
    const items =
      monthFilter === 'ALL'
        ? matched
        : matched.filter((s) => getMeseCode(s) === monthFilter);
    return { items, availableMonths };
  }, [isSearching, sagre, search, monthFilter]);

  const handleSearchChange = useCallback((text: string) => {
    setSearch(text);
    if (!text.trim()) setMonthFilter('ALL');
  }, []);

  const handleToggleFollow = useCallback(
    (sagra: Sagra) => {
      toggleFollow(buildFollowPayload(sagra));
    },
    [toggleFollow],
  );

  const renderSearchItem = useCallback(
    ({ item }: { item: Sagra }) => {
      const masterId = getMasterId(item);
      return (
        <SagraArchiveRow
          sagra={item}
          isFollowed={isFollowed(masterId)}
          isStamped={isStampedMaster(masterId)}
          onToggleFollow={handleToggleFollow}
        />
      );
    },
    [isFollowed, isStampedMaster, handleToggleFollow],
  );

  return (
    <ThemedView className="flex-1">
      <SafeAreaView edges={['top']} className="flex-1">
        {/* Header fisso con titolo e barra di ricerca (rimane stabile mentre si cerca) */}
        <View className="px-5 pt-3 pb-2">
          <ThemedText type="title" accessibilityRole="header">
            Esplora
          </ThemedText>

          <View className="mt-3">
            <EsploraSearchBar value={search} onChangeText={handleSearchChange} />
          </View>
        </View>

        {isLoading && sagre.length === 0 ? (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator color={Colors.primary} />
          </View>
        ) : isError && sagre.length === 0 ? (
          <View className="flex-1 px-5 justify-center">
            <ErrorState
              message="Impossibile caricare l'archivio delle sagre."
              actionColor={Colors.primary}
              onRetry={() => refetch()}
              isRetrying={isFetching}
            />
          </View>
        ) : isSearching ? (
          <View className="flex-1">
            <View className="px-5 pt-1.5">
              <MonthFilterStrip
                selected={monthFilter}
                onSelect={setMonthFilter}
                availableMonths={searchResults.availableMonths}
              />
              <ThemedText type="smallBold" className="mt-3.5 mb-2">
                <ThemedText type="smallBold" style={{ color: Colors.primary }}>
                  {searchResults.items.length}
                </ThemedText>{' '}
                {searchResults.items.length === 1 ? 'risultato' : 'risultati'}
              </ThemedText>
            </View>

            <FlatList
              data={searchResults.items}
              keyExtractor={(item) => String(getMasterId(item))}
              getItemLayout={getArchiveRowLayout}
              initialNumToRender={10}
              maxToRenderPerBatch={8}
              windowSize={5}
              updateCellsBatchingPeriod={50}
              removeClippedSubviews={Platform.OS === 'android'}
              contentContainerStyle={{
                paddingHorizontal: 20,
                paddingTop: 4,
                paddingBottom,
                gap: ARCHIVE_ROW_GAP,
              }}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              renderItem={renderSearchItem}
              ListEmptyComponent={
                <View className="rounded-3xl bg-white p-6 items-center">
                  <ThemedText type="small" themeColor="textSecondary">
                    Nessuna sagra trovata per questa ricerca.
                  </ThemedText>
                </View>
              }
            />
          </View>
        ) : (
          <ScrollView
            className="flex-1 px-5"
            contentContainerStyle={{ paddingBottom }}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            refreshControl={
              <RefreshControl
                refreshing={isFetching && !isLoading}
                onRefresh={() => refetch()}
                tintColor={Colors.primary}
              />
            }
          >
            {/* 10 Data-Driven Sapori Chips */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 8, paddingHorizontal: 20 }}
              className="-mx-5 mt-1.5"
            >
              {SAPORI_CHIPS.map((chip) => {
                const count = saporeCounts.get(chip.id) ?? 0;
                return (
                  <Pressable
                    key={chip.id}
                    accessibilityRole="button"
                    onPress={() =>
                      router.push({
                        pathname: '/esplora/sapore/[id]',
                        params: { id: chip.id },
                      })
                    }
                    className="flex-row items-center gap-1.5 rounded-2xl border bg-white px-3.5 py-2 active:opacity-80"
                    style={{ borderColor: '#eadaca' }}
                  >
                    <ThemedText
                      type="smallBold"
                      style={{ color: '#181412' }}
                    >
                      {chip.label}
                    </ThemedText>
                    <ThemedText
                      className="text-xs font-semibold"
                      style={{ color: '#9a8979' }}
                    >
                      {count}
                    </ThemedText>
                  </Pressable>
                );
              })}
            </ScrollView>

            {/* 2x2 Province Cards with 3-poster fan */}
            <View className="mt-4 flex-row flex-wrap justify-between gap-y-3">
              {provinceStats.map((prov) => (
                <Pressable
                  key={prov.sigla}
                  accessibilityRole="button"
                  onPress={() =>
                    router.push({
                      pathname: '/esplora/provincia/[sigla]',
                      params: { sigla: prov.sigla },
                    })
                  }
                  className="w-[48.3%] min-h-[126px] justify-between rounded-3xl bg-white p-4 active:opacity-90"
                >
                  <View className="flex-row items-start justify-between gap-1">
                    <ThemedText
                      className="font-title text-2xl leading-none"
                      style={{ color: EventDetailColors.sagra }}
                    >
                      {prov.sigla}
                    </ThemedText>

                    {prov.fanPosters.length > 0 && (
                      <View className="relative h-[46px] w-[58px]">
                        {prov.fanPosters[2] && (
                          <View
                            className="absolute right-0 top-1 h-[40px] w-[30px] overflow-hidden rounded-lg border-2 border-white"
                            style={{
                              backgroundColor: '#f6ede3',
                              transform: [{ rotate: '10deg' }],
                            }}
                          >
                            <Image
                              source={prov.fanPosters[2]}
                              contentFit="cover"
                              cachePolicy="memory-disk"
                              allowDownscaling
                              style={{ width: '100%', height: '100%' }}
                            />
                          </View>
                        )}
                        {prov.fanPosters[1] && (
                          <View
                            className="absolute right-[12px] top-0.5 h-[40px] w-[30px] overflow-hidden rounded-lg border-2 border-white"
                            style={{
                              backgroundColor: '#f6ede3',
                              transform: [{ rotate: '2deg' }],
                            }}
                          >
                            <Image
                              source={prov.fanPosters[1]}
                              contentFit="cover"
                              cachePolicy="memory-disk"
                              allowDownscaling
                              style={{ width: '100%', height: '100%' }}
                            />
                          </View>
                        )}
                        <View
                          className="absolute right-[24px] top-0 h-[40px] w-[30px] overflow-hidden rounded-lg border-2 border-white"
                          style={{
                            backgroundColor: '#f6ede3',
                            transform: [{ rotate: '-6deg' }],
                          }}
                        >
                          <Image
                            source={prov.fanPosters[0]}
                            contentFit="cover"
                            cachePolicy="memory-disk"
                            allowDownscaling
                            style={{ width: '100%', height: '100%' }}
                          />
                        </View>
                      </View>
                    )}
                  </View>

                  <View className="mt-2.5">
                    <View className="flex-row items-center justify-between gap-1">
                      <ThemedText
                        className="text-sm font-bold"
                        style={{ color: '#181412' }}
                      >
                        {prov.nome}
                      </ThemedText>
                      {prov.liveToday > 0 && (
                        <View
                          className="rounded-full px-1.5 py-0.5"
                          style={{ backgroundColor: '#e8f5ee' }}
                        >
                          <ThemedText
                            className="text-[10px] font-bold"
                            style={{ color: '#1f6e45' }}
                          >
                            {prov.liveToday} oggi
                          </ThemedText>
                        </View>
                      )}
                    </View>
                    <ThemedText
                      className="mt-0.5 text-xs"
                      themeColor="textSecondary"
                    >
                      {prov.totale} sagre
                    </ThemedText>
                    <View
                      className="mt-2 h-1.5 w-full overflow-hidden rounded-full"
                      style={{ backgroundColor: '#f4ece3' }}
                    >
                      <View
                        className="h-full rounded-full"
                        style={{
                          width: `${prov.pct}%`,
                          backgroundColor: Colors.primary,
                        }}
                      />
                    </View>
                  </View>
                </Pressable>
              ))}
            </View>

            {/* 2 Personal Hub Cards */}
            <View className="mt-4 gap-3">
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push('/esplora/seguite')}
                className="flex-row items-center justify-between gap-3 rounded-3xl bg-white p-4 active:opacity-90"
              >
                <View className="flex-row items-center gap-3 flex-1">
                  <View
                    className="h-11 w-11 items-center justify-center rounded-2xl"
                    style={{ backgroundColor: '#fff0ea' }}
                  >
                    <Bell size={20} color={Colors.primary} fill={Colors.primary} />
                  </View>
                  <View className="flex-1">
                    <ThemedText className="text-sm font-bold" style={{ color: '#181412' }}>
                      Sagre seguite
                    </ThemedText>
                    <ThemedText className="mt-0.5 text-xs" themeColor="textSecondary">
                      {followedCount === 1 ? '1 attiva' : `${followedCount} attive`}
                    </ThemedText>
                  </View>
                </View>
                <ChevronRight size={18} color="#8a7a6c" />
              </Pressable>

              <Pressable
                accessibilityRole="button"
                onPress={() => router.push('/esplora/tappe')}
                className="flex-row items-center justify-between gap-3 rounded-3xl bg-white p-4 active:opacity-90"
              >
                <View className="flex-row items-center gap-3 flex-1">
                  <View
                    className="h-11 w-11 items-center justify-center rounded-2xl"
                    style={{ backgroundColor: `${EventDetailColors.sagra}1c` }}
                  >
                    <Ticket size={20} color={EventDetailColors.sagra} />
                  </View>
                  <View className="flex-1">
                    <ThemedText className="text-sm font-bold" style={{ color: '#181412' }}>
                      Le mie tappe
                    </ThemedText>
                    <ThemedText className="mt-0.5 text-xs" themeColor="textSecondary">
                      {tagliandiCount === 1
                        ? '1 tagliando'
                        : `${tagliandiCount} tagliandi`}{' '}
                      · {stampedProvinces.size}/4 province
                    </ThemedText>
                  </View>
                </View>
                <ChevronRight size={18} color="#8a7a6c" />
              </Pressable>
            </View>

            <View className="mt-5 -mx-5">
              <SagraLandscape />
            </View>
          </ScrollView>
        )}
      </SafeAreaView>
    </ThemedView>
  );
}
