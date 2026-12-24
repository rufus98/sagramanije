import { useRouter } from 'expo-router';
import { Award, CheckCircle2, X } from 'lucide-react-native';
import { Modal, Pressable, View } from 'react-native';
import { TagliandoCard } from '@/components/tappe/tagliando-card';
import { ThemedText } from '@/components/themed-text';
import type { BadgeStatus } from '@/constants/badges';
import { Colors, EventDetailColors } from '@/constants/theme';
import type { TappaVerificata } from '@/db/tappe-db';

type Props = {
  visible: boolean;
  tappa: TappaVerificata | null;
  yearsCount: number;
  newlyUnlockedBadges: BadgeStatus[];
  onClose: () => void;
};

export function CheckinSuccessModal({
  visible,
  tappa,
  yearsCount,
  newlyUnlockedBadges,
  onClose,
}: Props) {
  const router = useRouter();

  if (!tappa) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View className="flex-1 items-center justify-center bg-black/55 px-5">
        <View className="w-full max-w-[380px] rounded-3xl bg-white p-6">
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center gap-2">
              <CheckCircle2 size={22} color="#1f6e45" />
              <ThemedText className="font-title text-xl" style={{ color: '#181412' }}>
                Tappa registrata!
              </ThemedText>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Chiudi"
              onPress={onClose}
              hitSlop={10}
              className="rounded-full p-1.5"
              style={{ backgroundColor: '#f6ede3' }}
            >
              <X size={18} color="#6b5d52" />
            </Pressable>
          </View>

          <ThemedText type="small" themeColor="textSecondary" className="mt-1.5">
            Presenza verificata con GPS a {tappa.distanza_metri} m dalla sagra.
          </ThemedText>

          <View className="mt-4">
            <TagliandoCard
              tappa={tappa}
              yearsCount={yearsCount}
              holeBg="#ffffff"
            />
          </View>

          {newlyUnlockedBadges.length > 0 && (
            <View
              className="mt-4 flex-row items-center gap-3 rounded-2xl p-3.5"
              style={{ backgroundColor: '#fff7ee', borderWidth: 1, borderColor: '#eadaca' }}
            >
              <View
                className="h-10 w-10 items-center justify-center rounded-2xl"
                style={{ backgroundColor: `${newlyUnlockedBadges[0].color}20` }}
              >
                <Award size={20} color={newlyUnlockedBadges[0].color} />
              </View>
              <View className="flex-1">
                <ThemedText className="text-xs font-bold uppercase tracking-wider" style={{ color: EventDetailColors.sagra }}>
                  Nuovo badge sbloccato
                </ThemedText>
                <ThemedText className="text-sm font-bold" style={{ color: '#181412' }}>
                  {newlyUnlockedBadges.map((b) => b.title).join(', ')}
                </ThemedText>
              </View>
            </View>
          )}

          <View className="mt-5 flex-row gap-2.5">
            <Pressable
              accessibilityRole="button"
              onPress={onClose}
              className="flex-1 items-center justify-center rounded-2xl py-3.5 active:opacity-85"
              style={{ backgroundColor: '#f6ede3' }}
            >
              <ThemedText type="smallBold" style={{ color: '#181412' }}>
                Chiudi
              </ThemedText>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                onClose();
                router.push('/esplora/tappe');
              }}
              className="flex-1 items-center justify-center rounded-2xl py-3.5 active:opacity-85"
              style={{ backgroundColor: Colors.primary }}
            >
              <ThemedText type="smallBold" style={{ color: '#ffffff' }}>
                Le mie tappe
              </ThemedText>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}
