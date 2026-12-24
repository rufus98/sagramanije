import { Check } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { getProvinciaInfo } from '@/constants/sapori-chips';
import { Colors } from '@/constants/theme';
import type { TappaVerificata } from '@/db/tappe-db';

const MESI_SHORT = [
  'Gen', 'Feb', 'Mar', 'Apr', 'Mag', 'Giu',
  'Lug', 'Ago', 'Set', 'Ott', 'Nov', 'Dic',
] as const;

function formatTagliandoDate(tappa: TappaVerificata): string {
  const iso = tappa.data_inizio ?? tappa.checked_in_at;
  if (iso && iso.length >= 7) {
    const y = Number(iso.slice(0, 4));
    const m = Number(iso.slice(5, 7));
    if (Number.isFinite(y) && Number.isFinite(m) && m >= 1 && m <= 12) {
      return `${MESI_SHORT[m - 1]} ${y}`;
    }
  }
  return String(tappa.anno);
}

type Props = {
  tappa: TappaVerificata;
  yearsCount?: number;
  holeBg?: string;
  onPress?: () => void;
};

export function TagliandoCard({
  tappa,
  yearsCount = 1,
  holeBg = Colors.background,
  onPress,
}: Props) {
  const { ticket, sigla } = getProvinciaInfo(tappa.provincia);
  const serial = String(tappa.numero_progressivo).padStart(2, '0');
  const dateLabel = formatTagliandoDate(tappa);

  const inner = (
    <View
      className="flex-row overflow-hidden rounded-2xl"
      style={{
        backgroundColor: ticket.bg,
        shadowColor: '#562912',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.09,
        shadowRadius: 12,
        elevation: 3,
      }}
    >
      {/* Left perforated stub */}
      <View
        className="w-[82px] items-center justify-center px-2.5 py-3"
        style={{ backgroundColor: ticket.stub }}
      >
        <ThemedText
          className="text-[11px] font-bold tracking-wider"
          style={{ color: ticket.accent, opacity: 0.8 }}
        >
          N° {serial}
        </ThemedText>
        <ThemedText
          className="font-title text-xl leading-none mt-1"
          style={{ color: ticket.accent }}
        >
          {tappa.provincia?.toUpperCase() || sigla}
        </ThemedText>
        <ThemedText
          className="text-[11px] font-bold mt-1.5"
          style={{ color: ticket.accent, opacity: 0.9 }}
          numberOfLines={1}
        >
          {dateLabel}
        </ThemedText>
      </View>

      {/* Vertical tear line with semicircular punch cutouts */}
      <View
        className="relative"
        style={{
          width: 2,
          borderLeftWidth: 2,
          borderStyle: 'dashed',
          borderColor: ticket.line,
        }}
      >
        <View
          style={{
            position: 'absolute',
            top: -7,
            left: -8,
            width: 14,
            height: 14,
            borderRadius: 7,
            backgroundColor: holeBg,
          }}
        />
        <View
          style={{
            position: 'absolute',
            bottom: -7,
            left: -8,
            width: 14,
            height: 14,
            borderRadius: 7,
            backgroundColor: holeBg,
          }}
        />
      </View>

      {/* Ticket body */}
      <View className="flex-1 min-w-0 justify-center px-3.5 py-3">
        <View className="flex-row items-start justify-between gap-2">
          <ThemedText
            numberOfLines={2}
            className="flex-1 text-sm font-bold leading-snug"
            style={{ color: '#181412' }}
          >
            {tappa.nome_sagra}
          </ThemedText>
          {yearsCount >= 2 && (
            <View
              className="rounded-full px-2 py-0.5"
              style={{ backgroundColor: ticket.accent }}
            >
              <ThemedText className="text-xs font-bold" style={{ color: '#ffffff' }}>
                {yearsCount}×
              </ThemedText>
            </View>
          )}
        </View>

        <View className="mt-1.5 flex-row items-center justify-between gap-2">
          <ThemedText
            numberOfLines={1}
            className="flex-1 text-xs font-semibold"
            style={{ color: '#5e4f44' }}
          >
            {tappa.citta || 'Abruzzo'}
          </ThemedText>
          <View className="flex-row items-center gap-0.5">
            <Check size={12} color={ticket.accent} strokeWidth={2.75} />
            <ThemedText
              className="text-xs font-bold"
              style={{ color: ticket.accent }}
            >
              GPS
            </ThemedText>
          </View>
        </View>
      </View>
    </View>
  );

  if (!onPress) return inner;

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className="active:opacity-90"
    >
      {inner}
    </Pressable>
  );
}
