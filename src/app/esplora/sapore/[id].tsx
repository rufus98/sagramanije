import { useLocalSearchParams } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { FlatList, Platform, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { EsploraSearchBar } from '@/components/esplora/esplora-search-bar';
import { MonthFilterStrip } from '@/components/esplora/month-filter-strip';
import {
  ARCHIVE_ROW_GAP,
  buildFollowPayload,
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
  getSaporeChip,
  getSaporeTier,
  matchesEsploraSearch,
  type MeseFilterId,
} from '@/constants/sapori-chips';
import { useEsploraCatalog } from '@/hooks/use-esplora';
import { useSagreSeguite } from '@/hooks/use-sagre-seguite';
import { useTappe } from '@/hooks/use-tappe';
import { getMasterId, type Sagra } from '@/types/sagra';

type SaporeListRow =
  | { kind: 'row'; key: string; sagra: Sagra; tier: 1 | 2 }
  | { kind: 'divider'; key: string; count: number };

export default function SaporeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { top, left } = useBackButtonOffset();
  const insets = useSafeAreaInsets();
  const chip = getSaporeChip(id ?? '');

  const { data: sagre = [] } = useEsploraCatalog();
  const { isFollowed, toggleFollow } = useSagreSeguite();
  const { isStampedMaster } = useTappe();

  const [search, setSearch] = useState('');
  const [monthFilter, setMonthFilter] = useState<MeseFilterId>('ALL');

  const taggedList = useMemo(() => {
    if (!chip) return [] as { sagra: Sagra; tier: 1 | 2 }[];
    const rows: { sagra: Sagra; tier: 1 | 2 }[] = [];
    for (const sagra of sagre) {
      const tier = getSaporeTier(sagra, chip.id);
      if (tier === 1 || tier === 2) {
        rows.push({ sagra, tier });
      }
    }
    rows.sort((a, b) => {
      if (a.tier !== b.tier) return a.tier - b.tier;
      return a.sagra.nome_sagra.localeCompare(b.sagra.nome_sagra, 'it');
    });
    return rows;
  }, [sagre, chip]);

  const availableMonths = useMemo(
    () => new Set<MeseFilterId>(taggedList.map((r) => getMeseCode(r.sagra))),
    [taggedList],
  );

  const { listData, total } = useMemo(() => {
    const filtered = taggedList.filter(({ sagra }) => {
      if (monthFilter !== 'ALL' && getMeseCode(sagra) !== monthFilter) return false;
      return matchesEsploraSearch(sagra, search);
    });
    const t1 = filtered.filter((r) => r.tier === 1);
    const t2 = filtered.filter((r) => r.tier === 2);

    const rows: SaporeListRow[] = t1.map(({ sagra }) => ({
      kind: 'row',
      key: `r-${getMasterId(sagra)}`,
      sagra,
      tier: 1,
    }));
    if (t2.length > 0) {
      rows.push({ kind: 'divider', key: 'tier2-divider', count: t2.length });
      for (const { sagra } of t2) {
        rows.push({
          kind: 'row',
          key: `r-${getMasterId(sagra)}`,
          sagra,
          tier: 2,
        });
      }
    }
    return { listData: rows, total: filtered.length };
  }, [taggedList, monthFilter, search]);

  const handleToggleFollow = useCallback(
    (sagra: Sagra) => {
      toggleFollow(buildFollowPayload(sagra));
    },
    [toggleFollow],
  );

  const renderItem = useCallback(
    ({ item }: { item: SaporeListRow }) => {
      if (item.kind === 'divider') {
        return (
          <ThemedText
            className="pt-3 pb-1 text-xs font-bold uppercase tracking-wider"
            style={{ color: '#8a7a6c' }}
          >
            Anche nel menù ({item.count})
          </ThemedText>
        );
      }
      const masterId = getMasterId(item.sagra);
      return (
        <SagraArchiveRow
          sagra={item.sagra}
          tierHint={item.tier}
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
        <ThemedText type="title" accessibilityRole="header" numberOfLines={2}>
          {chip?.title ?? 'Sapori'}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {total} {total === 1 ? 'sagra' : 'sagre'}
        </ThemedText>
      </View>

      <View className="px-5 mt-4 gap-3">
        <EsploraSearchBar
          value={search}
          onChangeText={setSearch}
          placeholder="Cerca sagre o città..."
        />
        <MonthFilterStrip
          selected={monthFilter}
          onSelect={setMonthFilter}
          availableMonths={availableMonths}
        />
      </View>

      <FlatList
        data={listData}
        keyExtractor={(item) => item.key}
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
