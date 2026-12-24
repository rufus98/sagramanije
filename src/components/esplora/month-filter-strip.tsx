import { Pressable, ScrollView } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { MESI_ESPLORA, type MeseFilterId } from '@/constants/sapori-chips';
import { Colors } from '@/constants/theme';

type Props = {
  selected: MeseFilterId;
  onSelect: (mese: MeseFilterId) => void;
  availableMonths?: Set<MeseFilterId>;
};

export function MonthFilterStrip({ selected, onSelect, availableMonths }: Props) {
  const items = MESI_ESPLORA.filter(
    (m) => m.id === 'ALL' || !availableMonths || availableMonths.has(m.id),
  );

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ gap: 8, paddingHorizontal: 20 }}
      className="-mx-5"
    >
      {items.map((mese) => {
        const active = selected === mese.id;
        return (
          <Pressable
            key={mese.id}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() => onSelect(mese.id)}
            className="rounded-2xl border px-4 py-2 active:opacity-80"
            style={{
              backgroundColor: active ? Colors.primary : '#ffffff',
              borderColor: active ? Colors.primary : '#eadaca',
            }}
          >
            <ThemedText
              type="smallBold"
              style={{ color: active ? '#ffffff' : Colors.textSecondary }}
            >
              {mese.label}
            </ThemedText>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
