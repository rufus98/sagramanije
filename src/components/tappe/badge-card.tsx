import {
  Award,
  Check,
  Flame,
  Map as MapIcon,
  MountainSnow,
  Waves,
  Wine,
} from 'lucide-react-native';
import { View } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import type { BadgeId, BadgeStatus } from '@/constants/badges';
import { PROVINCE_ABRUZZO } from '@/constants/sapori-chips';
import { Colors } from '@/constants/theme';

function BadgeGlyph({ id, color, size = 24 }: { id: BadgeId; color: string; size?: number }) {
  switch (id) {
    case 'abruzzo':
      return <MapIcon size={size} color={color} strokeWidth={2} />;
    case 'fornacella':
      return <Flame size={size} color={color} strokeWidth={2} />;
    case 'appennino':
      return <MountainSnow size={size} color={color} strokeWidth={2} />;
    case 'fedelissimo':
      return <Award size={size} color={color} strokeWidth={2} />;
    case 'sanmartino':
      return <Wine size={size} color={color} strokeWidth={2} />;
    case 'costa':
      return <Waves size={size} color={color} strokeWidth={2} />;
  }
}

type Props = {
  badge: BadgeStatus;
};

export function BadgeCard({ badge }: Props) {
  const pct =
    badge.target > 0
      ? Math.min(100, Math.round((badge.current / badge.target) * 100))
      : 0;

  return (
    <View
      className="w-[48.3%] overflow-hidden rounded-3xl bg-white"
      style={{
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: badge.unlocked ? 0.07 : 0.03,
        shadowRadius: 10,
        elevation: badge.unlocked ? 3 : 1,
      }}
    >
      {/* Top accent strip when unlocked */}
      <View
        className="h-1 w-full"
        style={{
          backgroundColor: badge.unlocked ? badge.color : '#efe6dc',
        }}
      />

      <View className="p-4 flex-1 justify-between">
        <View>
          <View
            className="h-12 w-12 items-center justify-center rounded-2xl"
            style={
              badge.unlocked
                ? {
                    backgroundColor: `${badge.color}1c`,
                    borderWidth: 1,
                    borderColor: `${badge.color}30`,
                  }
                : {
                    backgroundColor: '#f5eee6',
                    borderWidth: 1,
                    borderColor: '#eadccf',
                  }
            }
          >
            <BadgeGlyph
              id={badge.id}
              color={badge.unlocked ? badge.color : '#9a8979'}
            />
          </View>

          <ThemedText
            className="mt-3 text-sm font-bold leading-snug"
            style={{ color: badge.unlocked ? '#181412' : '#5e4f44' }}
          >
            {badge.title}
          </ThemedText>

          <ThemedText
            className="mt-0.5 text-xs leading-snug"
            themeColor="textSecondary"
          >
            {badge.goal}
          </ThemedText>

          {badge.id === 'abruzzo' && (
            <View className="mt-2.5 flex-row flex-wrap gap-1">
              {PROVINCE_ABRUZZO.map((p) => {
                const hit = badge.provincesFound?.has(p.sigla) ?? false;
                return (
                  <View
                    key={p.sigla}
                    className="rounded-md px-1.5 py-0.5"
                    style={{
                      backgroundColor: hit ? badge.pillBg : '#f5eee6',
                    }}
                  >
                    <ThemedText
                      className="text-[10px] font-bold"
                      style={{ color: hit ? badge.pillFg : '#9a8979' }}
                    >
                      {p.sigla}
                    </ThemedText>
                  </View>
                );
              })}
            </View>
          )}
        </View>

        <View className="mt-3.5">
          {badge.unlocked ? (
            <View
              className="self-start flex-row items-center gap-1 rounded-full px-2.5 py-1"
              style={{ backgroundColor: badge.pillBg }}
            >
              <Check size={12} color={badge.pillFg} strokeWidth={2.75} />
              <ThemedText
                className="text-xs font-bold"
                style={{ color: badge.pillFg }}
              >
                Sbloccato
              </ThemedText>
            </View>
          ) : (
            <View>
              <View className="flex-row items-center justify-between mb-1">
                <ThemedText
                  className="text-[11px] font-semibold"
                  style={{ color: Colors.textSecondary }}
                >
                  Progresso
                </ThemedText>
                <ThemedText
                  className="text-[11px] font-bold"
                  style={{ color: '#5e4f44' }}
                >
                  {badge.current}/{badge.target}
                </ThemedText>
              </View>
              <View
                className="h-1.5 w-full overflow-hidden rounded-full"
                style={{ backgroundColor: '#f4ece3' }}
              >
                <View
                  className="h-full rounded-full"
                  style={{
                    width: `${pct}%`,
                    backgroundColor: badge.color,
                  }}
                />
              </View>
            </View>
          )}
        </View>
      </View>
    </View>
  );
}
