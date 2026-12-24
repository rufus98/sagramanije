import { useLocalSearchParams } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { FlatList, Platform, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { EsploraSearchBar } from '@/components/esplora/esplora-search-bar';
import { MonthFilterStrip } from '@/components/esplora/month-filter-strip';
import {
  ARCHIVE_ROW_GAP,
  buildFollowPayload,
  getArchiveRowLayout,
  SagraArchiveRow,
} from '@/components/esplora/sagra-archive-row';
import BackButton, {
  BACK_BUTTON_SIZE,
  useBackButtonOffset,
} from '@/components/sagra/back-button';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import {
  getMeseCode,
  getProvinciaInfo,
  matchesEsploraSearch,
  type MeseFilterId,
} from '@/constants/sapori-chips';
import { useEsploraCatalog } from '@/hooks/use-esplora';
import { useSagreSeguite } from '@/hooks/use-sagre-seguite';
import { useTappe } from '@/hooks/use-tappe';
import { getMasterId, type Sagra } from '@/types/sagra';

export default function ProvinciaScreen() {
  const { sigla } = useLocalSearchParams<{ sigla: string }>();
  const { top, left } = useBackButtonOffset();
  const insets = useSafeAreaInsets();
  const prov = getProvinciaInfo(sigla);

  const { data: sagre = [] } = useEsploraCatalog();
  const { isFollowed, toggleFollow } = useSagreSeguite();
  const { isStampedMaster } = useTappe();

  const [search, setSearch] = useState('');
  const [monthFilter, setMonthFilter] = useState<MeseFilterId>('ALL');

  const baseList = useMemo(
    () =>
      sagre.filter(
        (s) => s.provincia?.trim().toUpperCase() === prov.sigla,
      ),
    [sagre, prov.sigla],
  );

  const availableMonths = useMemo(
    () => new Set<MeseFilterId>(baseList.map((s) => getMeseCode(s))),
    [baseList],
  );

  const items = useMemo(
    () =>
      baseList.filter((s) => {
        if (monthFilter !== 'ALL' && getMeseCode(s) !== monthFilter) return false;
        return matchesEsploraSearch(s, search);
      }),
    [baseList, monthFilter, search],
  );

  const handleToggleFollow = useCallback(
    (sagra: Sagra) => {
      toggleFollow(buildFollowPayload(sagra));
    },
    [toggleFollow],
  );

  const renderItem = useCallback(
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
      <BackButton backgroundColor="#ffffff" />

      <View
        className="justify-center items-start pr-5"
        style={{
          marginTop: top,
          marginLeft: left + BACK_BUTTON_SIZE + 12,
          minHeight: BACK_BUTTON_SIZE,
        }}
      >
        <ThemedText type="title" accessibilityRole="header">
          {prov.nome}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {items.length} {items.length === 1 ? 'sagra' : 'sagre'}
        </ThemedText>
      </View>

      <View className="px-5 mt-4 gap-3">
        <EsploraSearchBar
          value={search}
          onChangeText={setSearch}
          placeholder={`Cerca in provincia di ${prov.nome}...`}
        />
        <MonthFilterStrip
          selected={monthFilter}
          onSelect={setMonthFilter}
          availableMonths={availableMonths}
        />
      </View>

      <FlatList
        data={items}
        keyExtractor={(item) => String(getMasterId(item))}
        getItemLayout={getArchiveRowLayout}
        initialNumToRender={10}
        maxToRenderPerBatch={8}
        windowSize={5}
        updateCellsBatchingPeriod={50}
        removeClippedSubviews={Platform.OS === 'android'}
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 14,
          paddingBottom: Math.max(insets.bottom, 24),
          gap: ARCHIVE_ROW_GAP,
        }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        renderItem={renderItem}
        ListEmptyComponent={
          <View className="rounded-3xl bg-white p-6 items-center">
            <ThemedText type="small" themeColor="textSecondary">
              Nessuna sagra in questo filtro.
            </ThemedText>
          </View>
        }
      />
    </ThemedView>
  );
}
