import { Link } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { formatAttivitaDay } from '@/components/attivita/attivita-day';
import { marketCover } from '@/components/mercatini/market-cover';
import WinterLandscape from '@/components/mercatini/winter-landscape';
import { ThemedText } from '@/components/themed-text';
import { EventDetailColors, type EventKind } from '@/constants/theme';
import { useEventProgram } from '@/hooks/use-event-program';
import { formatDistance } from '@/services/sagra.service';
import type { Sagra } from '@/types/sagra';
import { hasMapCoordinates } from '@/utils/map-utils';
import { marketPlace } from '@/utils/mercatini';
import EventDateRow from './event-date-row';
import EventDetail from './event-detail';
import EventOrganizerContact from './event-organizer-contact';
import { SagraLandscape } from './festa-decorations';
import SagraMap from './sagra-map';

type DetailEvent = Pick<Sagra,
  'id' | 'nome_sagra' | 'tipo' | 'category' | 'citta' | 'provincia' | 'indirizzo' | 'lat' | 'leng' |
  'data_inizio' | 'data_fine' | 'ora_inizio' | 'descrizione' | 'distanza_km' | 'ha_attivita' | 'locandina'
>;

type Props = {
  event?: DetailEvent;
  kind: EventKind;
  poster?: string;
  fallbackCover?: number;
  distance?: string;
  children?: ReactNode;
};

export default function EventDetails({ event, kind, poster, fallbackCover, distance, children }: Props) {
  const isMarket = kind === 'mercatino';
  const eventType = event?.tipo?.trim() || event?.category.trim() || '';
  const descriptionTitle = isMarket ? 'Il mercatino' : /^event[oi]$/i.test(eventType) ? 'L’evento' : 'La sagra';
  const color = EventDetailColors[kind];
  const cover = fallbackCover ?? (isMarket && event ? marketCover(event.id) : undefined);
  const actions = event ? {
    destination: hasMapCoordinates(event) ? event : undefined,
    share: {
      title: event.nome_sagra,
      message: [
        `Scopri ${descriptionTitle.toLowerCase()} "${event.nome_sagra}"!`,
        isMarket ? marketPlace(event) : undefined,
      ].filter(Boolean).join('\n'),
      url: `https://sagramanije.it/sagra/${event.id}`,
    },
  } : undefined;

  return (
    <EventDetail poster={event?.locandina ?? poster} fallbackCover={cover} actionColor={color} actions={actions}>
      {children ?? (event && (
        <EventDetailsContent event={event} kind={kind} distance={distance} descriptionTitle={descriptionTitle} />
      ))}
    </EventDetail>
  );
}

type ContentProps = Pick<Props, 'kind' | 'distance'> & { event: DetailEvent; descriptionTitle: string };

function EventDetailsContent({ event, kind, distance, descriptionTitle }: ContentProps) {
  const isMarket = kind === 'mercatino';
  const color = EventDetailColors[kind];
  const mayHaveProgram = event.ha_attivita !== false;
  const { data: program } = useEventProgram(event.id, mayHaveProgram);
  const firstDay = mayHaveProgram ? program?.[0] : undefined;

  const town = [event.citta, event.provincia].filter(Boolean).join(', ');
  const street = event.indirizzo?.trim();
  const description = event.descrizione?.trim();
  const distanceKm = distance ? Number(distance) : event.distanza_km;
  const distanceLabel = distanceKm != null && Number.isFinite(distanceKm) && distanceKm >= 0
    ? formatDistance(distanceKm)
    : null;

  return (
    <ScrollView contentContainerClassName="px-5 pb-5">
      <View className="flex-row items-center justify-between gap-2">
        <ThemedText type="smallBold" className="flex-1" style={{ color }}>
          {isMarket ? 'Mercatino di Natale' : event.category}
        </ThemedText>
        {!!distanceLabel && <ThemedText type="smallBold">{distanceLabel}</ThemedText>}
      </View>
      <ThemedText type="subtitle" accessibilityRole="header" className="mt-4">{event.nome_sagra}</ThemedText>
      {!!town && <ThemedText type="small" themeColor="textSecondary">{town}</ThemedText>}

      <EventDateRow event={event} accentColor={color} />

      {!!firstDay?.attivita.length && (
        <>
          <ThemedText type="subtitle" accessibilityRole="header" className="mt-5">Programma</ThemedText>
          <View className="mt-2 rounded-3xl bg-white px-4 py-3">
            <ThemedText type="smallBold">{formatAttivitaDay(firstDay.giorno)}</ThemedText>
            {firstDay.attivita.slice(0, 2).map(activity => (
              <View key={activity.id} className="mt-2 flex-row items-start gap-3">
                <ThemedText type="smallBold" className="min-w-12" style={{ color }}>{activity.ora_inizio?.trim() || '—'}</ThemedText>
                <ThemedText type="small" className="flex-1">{activity.titolo}</ThemedText>
              </View>
            ))}
          </View>
          <Link
            href={{ pathname: '/sagra/[id]/attivita', params: { id: String(event.id), nome: event.nome_sagra, tipo: kind } }}
            asChild
          >
            <Pressable className="min-h-12 flex-row items-center self-start gap-1 active:opacity-70">
              <ThemedText type="smallBold" style={{ color }}>Programma completo</ThemedText>
              <ChevronRight size={18} color={color} />
            </Pressable>
          </Link>
        </>
      )}

      {!!description && (
        <>
          <ThemedText type="subtitle" accessibilityRole="header" className="mt-4">{descriptionTitle}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary" className="mt-2">{description}</ThemedText>
        </>
      )}

      <View className="mt-5">
        <View className="mb-3">
          <ThemedText type="subtitle" accessibilityRole="header">Dove</ThemedText>
          {!!street && <ThemedText type="small" themeColor="textSecondary">{street}</ThemedText>}
        </View>
        <SagraMap sagra={event} variant={isMarket ? 'mercatini' : 'sagre'} />
        <EventOrganizerContact key={event.id} event={event} kind={kind} town={town} />
        {isMarket ? <WinterLandscape /> : <SagraLandscape />}
      </View>
    </ScrollView>
  );
}
