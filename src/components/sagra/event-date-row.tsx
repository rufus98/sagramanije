import { Calendar } from 'lucide-react-native';
import { View } from 'react-native';
import { formatDateRange } from '@/components/date-formatter';
import { ThemedText } from '@/components/themed-text';
import type { Sagra } from '@/types/sagra';

type Props = {
  event: Pick<Sagra, 'data_inizio' | 'data_fine' | 'ora_inizio'>;
  accentColor: string;
};

export default function EventDateRow({ event, accentColor }: Props) {
  const dates = formatDateRange(event, 'long');
  const startTime = event.ora_inizio?.trim();
  return (
    <View className="mt-5 flex-row items-center gap-3 border-y border-[#eaded4] py-5">
      <View className="min-h-12 flex-1 justify-center">
        <ThemedText type="defaultSemiBold">{dates ?? 'Data non disponibile'}</ThemedText>
        {!!startTime && <ThemedText type="small" themeColor="textSecondary">{startTime}</ThemedText>}
      </View>
      <Calendar size={22} color={accentColor} />
    </View>
  );
}
