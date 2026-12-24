import { Link, useRouter } from 'expo-router';
import { Check, ChevronRight, MapPin } from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  Pressable,
  ScrollView,
  View,
} from 'react-native';
import { formatAttivitaDay } from '@/components/attivita/attivita-day';
import { marketCover } from '@/components/mercatini/market-cover';
import WinterLandscape from '@/components/mercatini/winter-landscape';
import { CheckinSuccessModal } from '@/components/tappe/checkin-success-modal';
import { ThemedText } from '@/components/themed-text';
import { computeBadges, type BadgeStatus } from '@/constants/badges';
import { formatEditionRange } from '@/constants/sapori-chips';
import { Colors, EventDetailColors, type EventKind } from '@/constants/theme';
import type { TappaVerificata } from '@/db/tappe-db';
import { useEsploraCatalog, useSagraEditions } from '@/hooks/use-esplora';
import { useEventProgram } from '@/hooks/use-event-program';
import { useSagreSeguite } from '@/hooks/use-sagre-seguite';
import { useTappe } from '@/hooks/use-tappe';
import { formatDistance } from '@/services/sagra.service';
import { getMasterId, isTrueSagra, type Sagra } from '@/types/sagra';
import {
  getEditionYear,
  getEventPeriodStatus,
  verifyGpsCheckin,
} from '@/utils/checkin-verifier';
import { hasMapCoordinates } from '@/utils/map-utils';
import { marketPlace } from '@/utils/mercatini';
import EventDateRow from './event-date-row';
import EventDetail, { type FollowAction } from './event-detail';
import EventOrganizerContact from './event-organizer-contact';
import { SagraLandscape } from './festa-decorations';
import SagraMap from './sagra-map';

type DetailEvent = Pick<
  Sagra,
  | 'id'
  | 'master_id'
  | 'sagra_master_id'
  | 'nome_sagra'
  | 'tipo'
  | 'category'
  | 'citta'
  | 'provincia'
  | 'indirizzo'
  | 'lat'
  | 'leng'
  | 'data_inizio'
  | 'data_fine'
  | 'ora_inizio'
  | 'descrizione'
  | 'distanza_km'
  | 'ha_attivita'
  | 'locandina'
  | 'stato'
  | 'edizioni'
>;

type Props = {
  event?: DetailEvent;
  kind: EventKind;
  poster?: string;
  fallbackCover?: number;
  distance?: string;
  children?: ReactNode;
};

export default function EventDetails({
  event,
  kind,
  poster,
  fallbackCover,
  distance,
  children,
}: Props) {
  const isMarket = kind === 'mercatino';
  const isRealSagra = Boolean(event && !isMarket && isTrueSagra(event));

  // Se la scheda arriva dalla tab Sagre (senza `edizioni` / `master_id`), li arricchiamo in background.
  const { data: enriched } = useSagraEditions(
    event?.id,
    Boolean(isRealSagra && (!event?.edizioni || event.edizioni.length === 0)),
  );

  const mergedEvent: DetailEvent | undefined = event
    ? {
        ...event,
        master_id: event.master_id ?? enriched?.master_id ?? event.sagra_master_id ?? event.id,
        sagra_master_id: event.sagra_master_id ?? enriched?.sagra_master_id,
        edizioni: event.edizioni?.length ? event.edizioni : enriched?.edizioni,
      }
    : undefined;

  const { isFollowed, toggleFollow } = useSagreSeguite();

  const eventType = mergedEvent?.tipo?.trim() || mergedEvent?.category.trim() || '';
  const descriptionTitle = isMarket
    ? 'Il mercatino'
    : /^event[oi]$/i.test(eventType)
      ? 'L’evento'
      : 'La sagra';
  const color = EventDetailColors[kind];
  const cover = fallbackCover ?? (isMarket && mergedEvent ? marketCover(mergedEvent.id) : undefined);

  const periodStatus = mergedEvent ? getEventPeriodStatus(mergedEvent) : 'confermata';
  const masterId = mergedEvent ? getMasterId(mergedEvent) : null;

  const followAction: FollowAction | undefined =
    mergedEvent && isRealSagra && masterId !== null
      ? {
          active: isFollowed(masterId),
          concluded: periodStatus === 'conclusa',
          onToggle: () => {
            toggleFollow({
              sagra_master_id: masterId,
              sagra_id: mergedEvent.id,
              nome_sagra: mergedEvent.nome_sagra,
              citta: mergedEvent.citta,
              provincia: mergedEvent.provincia,
            });
          },
        }
      : undefined;

  const actions = mergedEvent
    ? {
        destination: hasMapCoordinates(mergedEvent) ? mergedEvent : undefined,
        follow: followAction,
        share: {
          title: mergedEvent.nome_sagra,
          message: [
            `Scopri ${descriptionTitle.toLowerCase()} "${mergedEvent.nome_sagra}"!`,
            isMarket ? marketPlace(mergedEvent) : undefined,
          ]
            .filter(Boolean)
            .join('\n'),
          url: `https://sagramanije.it/sagra/${mergedEvent.id}`,
        },
      }
    : undefined;

  return (
    <EventDetail
      poster={mergedEvent?.locandina ?? poster}
      fallbackCover={cover}
      actionColor={color}
      actions={actions}
    >
      {children ??
        (mergedEvent && (
          <EventDetailsContent
            event={mergedEvent}
            kind={kind}
            distance={distance}
            descriptionTitle={descriptionTitle}
            isRealSagra={isRealSagra}
          />
        ))}
    </EventDetail>
  );
}

type ContentProps = Pick<Props, 'kind' | 'distance'> & {
  event: DetailEvent;
  descriptionTitle: string;
  isRealSagra: boolean;
};

function EventDetailsContent({
  event,
  kind,
  distance,
  descriptionTitle,
  isRealSagra,
}: ContentProps) {
  const router = useRouter();
  const isMarket = kind === 'mercatino';
  const color = EventDetailColors[kind];
  const mayHaveProgram = event.ha_attivita !== false;
  const { data: program } = useEventProgram(event.id, mayHaveProgram);
  const firstDay = mayHaveProgram ? program?.[0] : undefined;

  const { data: catalog = [] } = useEsploraCatalog();
  const {
    tappe,
    isStampedEdition,
    yearsCountForMaster,
    registerTappa,
  } = useTappe();

  const [checkingIn, setCheckingIn] = useState(false);
  const [modalTappa, setModalTappa] = useState<TappaVerificata | null>(null);
  const [unlockedBadges, setUnlockedBadges] = useState<BadgeStatus[]>([]);

  const masterId = getMasterId(event);
  const periodStatus = getEventPeriodStatus(event);
  const editionYear = getEditionYear(event);
  const stampedThisEdition = isStampedEdition(masterId, editionYear);
  const canCheckInNow = isRealSagra && periodStatus === 'in_corso' && !stampedThisEdition;

  const town = [event.citta, event.provincia].filter(Boolean).join(', ');
  const street = event.indirizzo?.trim();
  const description = event.descrizione?.trim();
  const distanceKm = distance ? Number(distance) : event.distanza_km;
  const distanceLabel =
    distanceKm != null && Number.isFinite(distanceKm) && distanceKm >= 0
      ? formatDistance(distanceKm)
      : null;

  const edizioni = event.edizioni?.length
    ? event.edizioni
    : isRealSagra && event.data_inizio
      ? [
          {
            id: event.id,
            anno: editionYear,
            data_inizio: event.data_inizio,
            data_fine: event.data_fine,
            ha_attivita: Boolean(event.ha_attivita),
            stato: periodStatus,
          },
        ]
      : [];

  const handleSonoQui = async () => {
    if (checkingIn) return;
    setCheckingIn(true);
    try {
      const check = await verifyGpsCheckin(event);
      if (!check.ok) {
        switch (check.reason) {
          case 'too_far': {
            const distText =
              check.distanceMeters >= 1000
                ? `${(check.distanceMeters / 1000).toFixed(1).replace('.', ',')} km`
                : `${check.distanceMeters} m`;
            Alert.alert(
              'Sei ancora lontano',
              `Ti trovi a circa ${distText} dalla sagra. Puoi registrare la tappa quando sei entro 1 km.`,
            );
            break;
          }
          case 'permission_blocked':
            Alert.alert(
              'Posizione disattivata',
              'Per verificare che sei davvero alla sagra serve il consenso alla posizione. Puoi abilitarlo dalle Impostazioni.',
              [
                { text: 'Annulla', style: 'cancel' },
                { text: 'Apri Impostazioni', onPress: () => Linking.openSettings() },
              ],
            );
            break;
          case 'permission_denied':
            Alert.alert(
              'Posizione non consentita',
              'Senza accesso al GPS non è possibile verificare la presenza alla sagra.',
            );
            break;
          case 'gps_disabled':
            Alert.alert(
              'GPS spento',
              'Attiva i servizi di localizzazione sul telefono e riprova.',
            );
            break;
          case 'no_coordinates':
            Alert.alert(
              'Coordinate non disponibili',
              'Questa sagra non ha ancora coordinate precise per la verifica GPS.',
            );
            break;
          default:
            Alert.alert(
              'Posizione non rilevata',
              'Non siamo riusciti a rilevare il segnale GPS. Riprova tra qualche secondo all’aperto.',
            );
            break;
        }
        return;
      }

      const prevBadges = computeBadges(tappe, catalog);
      const prevUnlocked = new Set(prevBadges.filter((b) => b.unlocked).map((b) => b.id));

      const { tappa } = await registerTappa({
        sagra_master_id: masterId,
        sagra_id: event.id,
        anno: editionYear,
        nome_sagra: event.nome_sagra,
        citta: event.citta,
        provincia: event.provincia,
        data_inizio: event.data_inizio
          ? `${event.data_inizio.getFullYear()}-${String(event.data_inizio.getMonth() + 1).padStart(2, '0')}-${String(event.data_inizio.getDate()).padStart(2, '0')}`
          : null,
        data_fine: event.data_fine
          ? `${event.data_fine.getFullYear()}-${String(event.data_fine.getMonth() + 1).padStart(2, '0')}-${String(event.data_fine.getDate()).padStart(2, '0')}`
          : null,
        distanza_metri: check.distanceMeters,
      });

      const nextBadges = computeBadges([tappa, ...tappe], catalog);
      const justUnlocked = nextBadges.filter(
        (b) => b.unlocked && !prevUnlocked.has(b.id),
      );
      setUnlockedBadges(justUnlocked);
      setModalTappa(tappa);
    } finally {
      setCheckingIn(false);
    }
  };

  return (
    <>
      <ScrollView contentContainerClassName="px-5 pb-5">
        {/* Top metadata row: Category + distance/ultima ed. on left, discreet Sono qui / Ci sono stato pill on right */}
        <View className="flex-row items-center justify-between gap-2">
          <View className="flex-row items-center gap-2 flex-1 flex-wrap">
            <ThemedText type="smallBold" style={{ color }}>
              {isMarket ? 'Mercatino di Natale' : event.category}
            </ThemedText>
            {!!distanceLabel && (
              <ThemedText type="smallBold" themeColor="textSecondary">
                · {distanceLabel}
              </ThemedText>
            )}
            {isRealSagra && periodStatus === 'conclusa' && (
              <View
                className="rounded-full px-2.5 py-0.5"
                style={{ backgroundColor: '#f4ece3' }}
              >
                <ThemedText className="text-xs font-bold" style={{ color: '#6b5d52' }}>
                  Ultima ed. · {editionYear}
                </ThemedText>
              </View>
            )}
          </View>

          {isRealSagra && stampedThisEdition ? (
            <View
              className="flex-row items-center gap-1 rounded-full px-3 py-1.5"
              style={{ backgroundColor: '#e8f5ee' }}
            >
              <Check size={14} color="#1f6e45" strokeWidth={2.75} />
              <ThemedText className="text-xs font-bold" style={{ color: '#1f6e45' }}>
                Ci sono stato
              </ThemedText>
            </View>
          ) : canCheckInNow ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Verifica presenza GPS Sono qui"
              disabled={checkingIn}
              onPress={handleSonoQui}
              className="flex-row items-center gap-1.5 rounded-full px-3 py-1.5 active:opacity-85"
              style={{ backgroundColor: Colors.primary }}
            >
              {checkingIn ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <MapPin size={13} color="#ffffff" />
              )}
              <ThemedText className="text-xs font-bold" style={{ color: '#ffffff' }}>
                {checkingIn ? 'Verifico...' : 'Sono qui'}
              </ThemedText>
            </Pressable>
          ) : null}
        </View>

        <ThemedText type="subtitle" accessibilityRole="header" className="mt-4">
          {event.nome_sagra}
        </ThemedText>
        {!!town && (
          <ThemedText type="small" themeColor="textSecondary">
            {town}
          </ThemedText>
        )}

        <EventDateRow event={event} accentColor={color} />

        {!!firstDay?.attivita.length && (
          <>
            <ThemedText type="subtitle" accessibilityRole="header" className="mt-5">
              Programma
            </ThemedText>
            <View className="mt-2 rounded-3xl bg-white px-4 py-3">
              <ThemedText type="smallBold">{formatAttivitaDay(firstDay.giorno)}</ThemedText>
              {firstDay.attivita.slice(0, 2).map((activity) => (
                <View key={activity.id} className="mt-2 flex-row items-start gap-3">
                  <ThemedText type="smallBold" className="min-w-12" style={{ color }}>
                    {activity.ora_inizio?.trim() || '—'}
                  </ThemedText>
                  <ThemedText type="small" className="flex-1">
                    {activity.titolo}
                  </ThemedText>
                </View>
              ))}
            </View>
            <Link
              href={{
                pathname: '/sagra/[id]/attivita',
                params: { id: String(event.id), nome: event.nome_sagra, tipo: kind },
              }}
              asChild
            >
              <Pressable className="min-h-12 flex-row items-center self-start gap-1 active:opacity-70">
                <ThemedText type="smallBold" style={{ color }}>
                  Programma completo
                </ThemedText>
                <ChevronRight size={18} color={color} />
              </Pressable>
            </Link>
          </>
        )}

        {!!description && (
          <>
            <ThemedText type="subtitle" accessibilityRole="header" className="mt-4">
              {descriptionTitle}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary" className="mt-2">
              {description}
            </ThemedText>
          </>
        )}

        {/* Storico Edizioni */}
        {isRealSagra && edizioni.length > 0 && (
          <View className="mt-5">
            <ThemedText type="subtitle" accessibilityRole="header">
              Edizioni
            </ThemedText>
            <View className="mt-2.5 gap-2">
              {edizioni.map((ed, idx) => {
                const isCurrent = ed.id === event.id;
                const edYear = ed.anno ?? ed.data_inizio?.getFullYear() ?? editionYear;
                const edStamped = isStampedEdition(masterId, edYear);
                const statusBadge =
                  ed.stato === 'in_corso'
                    ? { label: 'In corso', bg: '#e8f5ee', fg: '#1f6e45' }
                    : ed.stato === 'confermata'
                      ? { label: 'Confermata', bg: '#fff0ea', fg: Colors.primary }
                      : idx === 0
                        ? { label: 'Ultima', bg: '#f4ece3', fg: '#6b5d52' }
                        : null;

                return (
                  <Pressable
                    key={ed.id}
                    accessibilityRole="button"
                    disabled={isCurrent}
                    onPress={() => {
                      if (!isCurrent) {
                        router.replace({
                          pathname: '/sagra/[id]',
                          params: { id: String(ed.id) },
                        });
                      }
                    }}
                    className="flex-row items-center justify-between gap-2 rounded-2xl bg-white px-4 py-3"
                    style={{
                      borderWidth: isCurrent ? 1.5 : 0,
                      borderColor: isCurrent ? `${color}35` : 'transparent',
                    }}
                  >
                    <View className="flex-row items-center gap-3 flex-1 min-w-0">
                      <ThemedText
                        className="font-title text-base"
                        style={{ color: isCurrent ? color : '#181412' }}
                      >
                        {edYear}
                      </ThemedText>
                      <ThemedText
                        type="small"
                        themeColor="textSecondary"
                        numberOfLines={1}
                        className="flex-1"
                      >
                        {formatEditionRange(ed.data_inizio, ed.data_fine)}
                      </ThemedText>
                    </View>

                    <View className="flex-row items-center gap-1.5">
                      {edStamped && (
                        <View
                          className="flex-row items-center gap-1 rounded-full px-2.5 py-0.5"
                          style={{ backgroundColor: '#e8f5ee' }}
                        >
                          <Check size={12} color="#1f6e45" strokeWidth={2.75} />
                          <ThemedText className="text-xs font-bold" style={{ color: '#1f6e45' }}>
                            Ci sono stato
                          </ThemedText>
                        </View>
                      )}
                      {statusBadge && (
                        <View
                          className="rounded-full px-2.5 py-0.5"
                          style={{ backgroundColor: statusBadge.bg }}
                        >
                          <ThemedText
                            className="text-xs font-bold"
                            style={{ color: statusBadge.fg }}
                          >
                            {statusBadge.label}
                          </ThemedText>
                        </View>
                      )}
                      {!isCurrent && <ChevronRight size={16} color="#9a8979" />}
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </View>
        )}

        <View className="mt-5">
          <View className="mb-3">
            <ThemedText type="subtitle" accessibilityRole="header">
              Dove
            </ThemedText>
            {!!street && (
              <ThemedText type="small" themeColor="textSecondary">
                {street}
              </ThemedText>
            )}
          </View>
          <SagraMap sagra={event} variant={isMarket ? 'mercatini' : 'sagre'} />
          <EventOrganizerContact key={event.id} event={event} kind={kind} town={town} />
          {isMarket ? <WinterLandscape /> : <SagraLandscape />}
        </View>
      </ScrollView>

      <CheckinSuccessModal
        visible={Boolean(modalTappa)}
        tappa={modalTappa}
        yearsCount={yearsCountForMaster(masterId)}
        newlyUnlockedBadges={unlockedBadges}
        onClose={() => setModalTappa(null)}
      />
    </>
  );
}
