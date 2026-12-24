import { useRouter } from 'expo-router';
import { Bell } from 'lucide-react-native';
import { useCallback, useMemo } from 'react';
import { FlatList, Platform, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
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
import { Colors } from '@/constants/theme';
import { useEsploraCatalog } from '@/hooks/use-esplora';
import { useSagreSeguite } from '@/hooks/use-sagre-seguite';
import { useTappe } from '@/hooks/use-tappe';
import { getMasterId, type Sagra } from '@/types/sagra';

export default function SagreSeguiteScreen() {
  const router = useRouter();
  const { top, left } = useBackButtonOffset();
  const insets = useSafeAreaInsets();
  const { data: sagre = [] } = useEsploraCatalog();
  const { seguite, isFollowed, toggleFollow } = useSagreSeguite();
  const { isStampedMaster } = useTappe();

  const items = useMemo(() => {
    const byMaster = new Map<number, Sagra>();
    for (const s of sagre) {
      byMaster.set(getMasterId(s), s);
    }

    const resolved: Sagra[] = [];
    for (const local of seguite) {
      const fromCatalog = byMaster.get(local.sagra_master_id);
      if (fromCatalog) {
        resolved.push(fromCatalog);
      } else {
        resolved.push({
          id: local.sagra_id,
          master_id: local.sagra_master_id,
          sagra_master_id: local.sagra_master_id,
          nome_sagra: local.nome_sagra,
          data_inizio: null,
          data_fine: null,
          citta: local.citta,
          provincia: local.provincia,
          lat: null,
          leng: null,
          locandina: null,
          link_pagina_ufficiale: null,
          category: 'Sagra',
          descrizione: null,
          ora_inizio: null,
          ha_attivita: null,
          stato: 'conclusa',
        });
      }
    }

    const peso = { in_corso: 0, confermata: 1, conclusa: 2 } as const;
    resolved.sort((a, b) => {
      const pa = peso[a.stato ?? 'conclusa'];
      const pb = peso[b.stato ?? 'conclusa'];
      if (pa !== pb) return pa - pb;
      return a.nome_sagra.localeCompare(b.nome_sagra, 'it');
    });
    return resolved;
  }, [sagre, seguite]);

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
          Sagre seguite
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {items.length === 1 ? '1 sagra salvata' : `${items.length} sagre salvate`}
        </ThemedText>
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
          paddingTop: 18,
          paddingBottom: Math.max(insets.bottom, 24),
          gap: ARCHIVE_ROW_GAP,
        }}
        showsVerticalScrollIndicator={false}
        renderItem={renderItem}
        ListEmptyComponent={
          <View className="rounded-3xl bg-white p-6 items-center">
            <View
              className="h-14 w-14 items-center justify-center rounded-2xl mb-3"
              style={{ backgroundColor: '#fff0ea' }}
            >
              <Bell size={26} color={Colors.primary} />
            </View>
            <ThemedText type="defaultSemiBold" className="text-center">
              Nessuna sagra seguita
            </ThemedText>
            <ThemedText
              type="small"
              themeColor="textSecondary"
              className="mt-1.5 text-center"
            >
              Tocca la campanella sulle tue sagre preferite per tenerle d’occhio
              e ricevere gli aggiornamenti sulle prossime edizioni.
            </ThemedText>
            <Pressable
              accessibilityRole="button"
              onPress={() => router.back()}
              className="mt-5 rounded-2xl px-5 py-3 active:opacity-85"
              style={{ backgroundColor: Colors.primary }}
            >
              <ThemedText type="smallBold" style={{ color: '#ffffff' }}>
                Esplora le sagre
              </ThemedText>
            </Pressable>
          </View>
        }
      />
    </ThemedView>
  );
}
