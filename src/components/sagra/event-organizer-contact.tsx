import { ChevronRight, X } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { Linking, Modal, Pressable, TextInput, View } from 'react-native';
import { KeyboardAwareScrollView, KeyboardStickyView } from 'react-native-keyboard-controller';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { EventDetailColors, type EventKind } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const supportEmail = 'sagramanije@gmail.com';

type Props = {
  event: { id: number | string; nome_sagra: string };
  kind: EventKind;
  town: string;
};

export default function EventOrganizerContact({ event, kind, town }: Props) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [visible, setVisible] = useState(false);
  const [update, setUpdate] = useState('');
  const [link, setLink] = useState('');
  const [emailStatus, setEmailStatus] = useState<'idle' | 'opening' | 'error'>('idle');
  const pendingDraft = useRef<symbol | null>(null);
  const color = EventDetailColors[kind];
  const isOpeningEmail = emailStatus === 'opening';
  const canOpenEmail = update.trim().length > 0 && !isOpeningEmail;

  const close = () => {
    pendingDraft.current = null;
    setVisible(false);
    setUpdate('');
    setLink('');
    setEmailStatus('idle');
  };

  const openDraft = async () => {
    if (!canOpenEmail || pendingDraft.current) return;

    const name = event.nome_sagra.replace(/[\r\n]+/g, ' ').trim();
    const eventType = kind === 'mercatino' ? 'Mercatino' : 'Sagra';
    const body = [
      [name, town, `${eventType} · ID ${event.id}`].filter(Boolean).join('\n'),
      update.trim(),
      link.trim(),
    ].filter(Boolean).join('\n\n').replace(/\r\n|\r|\n/g, '\r\n');

    const request = Symbol();
    pendingDraft.current = request;
    setEmailStatus('opening');
    let result: 'idle' | 'error' = 'idle';

    try {
      const subject = encodeURIComponent(`Aggiornamento evento · ${name}`);
      await Linking.openURL(`mailto:${supportEmail}?subject=${subject}&body=${encodeURIComponent(body)}`);
    } catch {
      result = 'error';
    }

    if (pendingDraft.current === request) {
      pendingDraft.current = null;
      setEmailStatus(result);
    }
  };

  return (
    <>
      <View className="mt-4 rounded-3xl border bg-white px-4 pt-4" style={{ borderColor: `${color}33` }}>
        <ThemedText type="subtitle" accessibilityRole="header">Sei l’organizzatore?</ThemedText>
        <ThemedText type="small" themeColor="textSecondary" className="mt-1">
          Mandaci il programma, la locandina o una correzione per tenere aggiornata la scheda.
        </ThemedText>
        <Pressable
          accessibilityRole="button"
          onPress={() => setVisible(true)}
          className="min-h-12 flex-row items-center self-start gap-1 active:opacity-70"
        >
          <ThemedText type="smallBold" style={{ color }}>Proponi un aggiornamento</ThemedText>
          <ChevronRight size={18} color={color} />
        </Pressable>
      </View>

      <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={close}>
        <ThemedView className="flex-1">
          <SafeAreaView className="flex-1" edges={['top', 'bottom']}>
            <View className="flex-row items-center gap-3 px-5 pb-4 pt-2">
              <ThemedText type="subtitle" accessibilityRole="header" className="flex-1">
                Proponi un aggiornamento
              </ThemedText>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Chiudi"
                onPress={close}
                className="h-12 w-12 items-center justify-center rounded-full bg-white active:opacity-70"
              >
                <X color={theme.text} size={22} />
              </Pressable>
            </View>

            <KeyboardAwareScrollView
              className="flex-1"
              contentContainerClassName="gap-5 px-5 pb-8"
              keyboardShouldPersistTaps="handled"
              bottomOffset={50}
            >
              <View>
                <ThemedText type="smallBold" style={{ color }}>{event.nome_sagra}</ThemedText>
                {!!town && <ThemedText type="small" themeColor="textSecondary">{town}</ThemedText>}
              </View>

              <View>
                <ThemedText type="smallBold" className="mb-2">Cosa vuoi aggiornare?</ThemedText>
                <TextInput
                  accessibilityLabel="Cosa vuoi aggiornare?"
                  className="min-h-28 rounded-3xl bg-white px-4 py-3 font-jakarta-medium text-base"
                  style={{ color: theme.text }}
                  placeholder="Scrivi le novità o le correzioni"
                  placeholderTextColor={theme.textSecondary}
                  value={update}
                  onChangeText={setUpdate}
                  multiline
                  textAlignVertical="top"
                />
              </View>

              <View>
                <ThemedText type="smallBold" className="mb-2">Link (facoltativo)</ThemedText>
                <TextInput
                  accessibilityLabel="Link facoltativo"
                  className="min-h-12 rounded-3xl bg-white px-4 py-3 font-jakarta-medium text-base"
                  style={{ color: theme.text }}
                  placeholder="Link al programma o alla pagina ufficiale"
                  placeholderTextColor={theme.textSecondary}
                  value={link}
                  onChangeText={setLink}
                  keyboardType="url"
                  autoCapitalize="none"
                  autoCorrect={false}
                />
              </View>
            </KeyboardAwareScrollView>

            <KeyboardStickyView offset={{ closed: 0, opened: insets.bottom }}>
              <View className="gap-2 px-5 pb-3 pt-2">
                {emailStatus === 'error' && (
                  <View>
                    <ThemedText type="small" accessibilityRole="alert">
                      Impossibile aprire l’app di posta. Puoi scriverci a questo indirizzo.
                    </ThemedText>
                    <ThemedText type="smallBold" selectable>{supportEmail}</ThemedText>
                  </View>
                )}
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ disabled: !canOpenEmail, busy: isOpeningEmail }}
                  disabled={!canOpenEmail}
                  onPress={openDraft}
                  className="min-h-12 items-center justify-center rounded-3xl px-4 py-3 active:opacity-80"
                  style={{ backgroundColor: canOpenEmail ? color : theme.backgroundSelected }}
                >
                  <ThemedText type="smallBold" style={{ color: canOpenEmail ? '#fff' : theme.textSecondary }}>
                    {isOpeningEmail ? 'Apertura della bozza…' : 'Apri bozza email'}
                  </ThemedText>
                </Pressable>
              </View>
            </KeyboardStickyView>
          </SafeAreaView>
        </ThemedView>
      </Modal>
    </>
  );
}
