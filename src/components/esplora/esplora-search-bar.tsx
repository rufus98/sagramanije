import { Search, X } from 'lucide-react-native';
import { Pressable, TextInput, View } from 'react-native';
import { Colors } from '@/constants/theme';

type Props = {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
};

export function EsploraSearchBar({
  value,
  onChangeText,
  placeholder = 'Cerca sagre, piatti o città...',
}: Props) {
  return (
    <View
      className="flex-row items-center gap-2.5 px-4 py-3 bg-white rounded-3xl"
      style={{
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.08,
        shadowRadius: 16,
        elevation: 6,
      }}
    >
      <Search color={Colors.textSecondary} size={20} />
      <TextInput
        className="flex-1 text-base"
        placeholder={placeholder}
        placeholderTextColor={Colors.textSecondary}
        style={{ color: '#181412', fontFamily: 'PlusJakartaSans-Regular' }}
        value={value}
        onChangeText={onChangeText}
        selectionColor={Colors.primary}
        returnKeyType="search"
        autoCorrect={false}
      />
      {value.length > 0 && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Cancella ricerca"
          onPress={() => onChangeText('')}
          hitSlop={10}
          className="p-1"
        >
          <X color={Colors.textSecondary} size={18} />
        </Pressable>
      )}
    </View>
  );
}
