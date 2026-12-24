import { Share2, X } from 'lucide-react-native';
import { Modal, Pressable, Share, View } from 'react-native';
import { TagliandoCard } from '@/components/tappe/tagliando-card';
import { ThemedText } from '@/components/themed-text';
import { PROVINCE_ABRUZZO } from '@/constants/sapori-chips';
import { Colors, EventDetailColors } from '@/constants/theme';
import type { TappaVerificata } from '@/db/tappe-db';

type Props = {
  visible: boolean;
  tappe: TappaVerificata[];
  provinces: Set<string>;
  unlockedBadgesCount: number;
  yearsCountForMaster: (masterId: number) => number;
  onClose: () => void;
};

export function StoryPreviewModal({
  visible,
  tappe,
  provinces,
  unlockedBadgesCount,
  yearsCountForMaster,
  onClose,
}: Props) {
  const recentTappe = tappe.slice(0, 2);

  const handleShareText = async () => {
    const names = tappe
      .slice(0, 3)
      .map((t) => `• ${t.nome_sagra}${t.citta ? ` (${t.citta})` : ''}`)
      .join('\n');
    const message = [
      `Le mie tappe su Sagramanije!`,
      `${tappe.length} ${tappe.length === 1 ? 'sagra verificata' : 'sagre verificate'} · ${provinces.size}/4 province abruzzesi · ${unlockedBadgesCount} badge sbloccati`,
      names ? `\nUltime tappe:\n${names}` : '',
      '\nhttps://sagramanije.it',
    ]
      .filter(Boolean)
      .join('\n');

    try {
      await Share.share({ message });
    } catch {
      // Utente ha annullato
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View className="flex-1 items-center justify-center bg-black/70 px-5">
        <View className="w-full max-w-[340px]">
          <View className="flex-row items-center justify-between mb-3">
            <ThemedText className="font-title text-lg" style={{ color: '#ffffff' }}>
              Anteprima Story
            </ThemedText>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Chiudi anteprima"
              onPress={onClose}
              className="h-9 w-9 items-center justify-center rounded-full bg-white/20"
            >
              <X size={18} color="#ffffff" />
            </Pressable>
          </View>

          {/* 9:16-inspired vertical Story card */}
          <View
            className="rounded-3xl p-5 justify-between"
            style={{
              backgroundColor: Colors.background,
              minHeight: 460,
            }}
          >
            <View>
              <View className="flex-row items-center justify-between">
                <ThemedText
                  className="font-title text-lg"
                  style={{ color: Colors.primary }}
                >
                  sagramanije
                </ThemedText>
                <View
                  className="rounded-full px-2.5 py-1"
                  style={{ backgroundColor: '#fff0ea' }}
                >
                  <ThemedText
                    className="text-xs font-bold"
                    style={{ color: EventDetailColors.sagra }}
                  >
                    Abruzzo
                  </ThemedText>
                </View>
              </View>

              <ThemedText
                className="font-title text-3xl leading-tight mt-4"
                style={{ color: '#181412' }}
              >
                Le mie tappe
              </ThemedText>

              {/* Stats row */}
              <View className="mt-4 flex-row gap-2">
                <View className="flex-1 rounded-2xl bg-white p-3 items-center">
                  <ThemedText
                    className="font-title text-2xl"
                    style={{ color: Colors.primary }}
                  >
                    {tappe.length}
                  </ThemedText>
                  <ThemedText className="text-[11px] font-semibold" themeColor="textSecondary">
                    Tagliandi
                  </ThemedText>
                </View>
                <View className="flex-1 rounded-2xl bg-white p-3 items-center">
                  <ThemedText
                    className="font-title text-2xl"
                    style={{ color: EventDetailColors.sagra }}
                  >
                    {provinces.size}/4
                  </ThemedText>
                  <ThemedText className="text-[11px] font-semibold" themeColor="textSecondary">
                    Province
                  </ThemedText>
                </View>
                <View className="flex-1 rounded-2xl bg-white p-3 items-center">
                  <ThemedText
                    className="font-title text-2xl"
                    style={{ color: '#176940' }}
                  >
                    {unlockedBadgesCount}
                  </ThemedText>
                  <ThemedText className="text-[11px] font-semibold" themeColor="textSecondary">
                    Badge
                  </ThemedText>
                </View>
              </View>

              {/* Province badges */}
              <View className="mt-3 flex-row gap-1.5">
                {PROVINCE_ABRUZZO.map((p) => {
                  const hit = provinces.has(p.sigla);
                  return (
                    <View
                      key={p.sigla}
                      className="flex-1 items-center rounded-xl py-1.5"
                      style={{
                        backgroundColor: hit ? p.ticket.stub : '#efe6dc',
                      }}
                    >
                      <ThemedText
                        className="text-xs font-bold"
                        style={{ color: hit ? p.ticket.accent : '#9a8979' }}
                      >
                        {p.sigla}
                      </ThemedText>
                    </View>
                  );
                })}
              </View>

              {/* Recent tickets */}
              {recentTappe.length > 0 && (
                <View className="mt-4 gap-2.5">
                  {recentTappe.map((t) => (
                    <TagliandoCard
                      key={t.id}
                      tappa={t}
                      yearsCount={yearsCountForMaster(t.sagra_master_id)}
                      holeBg={Colors.background}
                    />
                  ))}
                </View>
              )}
            </View>

            <ThemedText
              className="mt-5 text-center text-xs font-semibold"
              style={{ color: '#8a7a6c' }}
            >
              sagramanije.it · Sagre verificate con GPS
            </ThemedText>
          </View>

          <Pressable
            accessibilityRole="button"
            onPress={handleShareText}
            className="mt-4 flex-row items-center justify-center gap-2 rounded-3xl py-4 active:opacity-90"
            style={{ backgroundColor: Colors.primary }}
          >
            <Share2 size={18} color="#ffffff" />
            <ThemedText className="font-title font-bold" style={{ color: '#ffffff' }}>
              Condividi riepilogo
            </ThemedText>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}
