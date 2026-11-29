import { useTabScrollBottomPadding } from '@/components/app-tabs';
import { ContactCard, ContactRow } from '@/components/info/contact-card';
import { FeatureCard } from '@/components/info/feature-card';
import { ReportSagraModal } from '@/components/info/report-sagra-modal';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colors } from '@/constants/theme';
import { ChevronRight, Info, Mail, MapPin, PlusCircle, Star } from 'lucide-react-native';
import { useState } from 'react';
import { Linking, Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const supportEmail = 'sagramanije@gmail.com';

export default function InfoScreen() {
  const [reportVisible, setReportVisible] = useState(false);
  const [emailOpenFailed, setEmailOpenFailed] = useState(false);
  const paddingBottom = useTabScrollBottomPadding();

  const openSupportEmail = async () => {
    const subject = encodeURIComponent('Assistenza Sagramanije');

    try {
      await Linking.openURL(`mailto:${supportEmail}?subject=${subject}`);
      setEmailOpenFailed(false);
    } catch {
      setEmailOpenFailed(true);
    }
  };

  return (
    <ThemedView className="flex-1">
      <SafeAreaView edges={['top']} className="flex-1">
        <ScrollView
          className="px-5 pt-3"
          contentContainerStyle={{ paddingBottom }}
          contentInsetAdjustmentBehavior="automatic"
          showsVerticalScrollIndicator={false}
        >
          <ThemedText type="title" accessibilityRole="header">Assistenza</ThemedText>
          <View className="mt-3 gap-3">
            <Pressable
              accessibilityRole="button"
              onPress={() => setReportVisible(true)}
              className="flex-row items-center gap-4 rounded-3xl border border-primary/25 bg-primary/10 p-5 active:opacity-80"
            >
              <View className="rounded-2xl p-4" style={{ backgroundColor: `${Colors.primary}22` }}>
                <PlusCircle color={Colors.primary} size={26} strokeWidth={1.75} />
              </View>
              <View className="flex-1">
                <ThemedText className="font-title text-lg">Segnala una sagra che manca</ThemedText>
                <ThemedText type="small" themeColor="textSecondary" className="mt-1">
                  Raccontaci quello che sai sull’evento.
                </ThemedText>
              </View>
              <ChevronRight color={Colors.textSecondary} size={22} />
            </Pressable>

            <ContactCard>
              <ContactRow
                icon={Mail}
                label="Email assistenza"
                value={supportEmail}
                onPress={openSupportEmail}
              />
              {emailOpenFailed && (
                <View className="gap-1 py-4">
                  <ThemedText type="small" themeColor="textSecondary" accessibilityRole="alert">
                    Impossibile aprire l’app di posta. Puoi copiare l’indirizzo qui sotto.
                  </ThemedText>
                  <ThemedText type="smallBold" selectable>
                    {supportEmail}
                  </ThemedText>
                </View>
              )}
            </ContactCard>
          </View>

          <ThemedText type="subtitle" accessibilityRole="header" className="mt-8">Chi siamo</ThemedText>
          <ThemedText className="mt-2" themeColor="textSecondary">
            <ThemedText className="font-bold">Sagramanije</ThemedText> nasce dalla voglia di riportare la
            gente nelle piazze. Mappiamo migliaia di sagre e feste di paese in tutta Abruzzo, così puoi
            scoprire porchetta, vino, musica e tradizioni a due passi da casa.
          </ThemedText>

          <View className="mt-6 gap-4">
            <FeatureCard
              icon={MapPin}
              color={Colors.primary}
              title="Tutt l'Abbruzz, in tempo reale"
              description="Date, orari e luoghi aggiornati direttamente dalle pro loco."
            />
            <FeatureCard
              icon={Star}
              color="#3f9d6b"
              title="Il gusto della tradizione"
              description="Scegliamo solo eventi autentici, niente turismo di plastica."
            />
            <FeatureCard
              icon={Info}
              color="#3c87f7"
              title="Sempre gratis"
              description="Cercare e scoprire sagre non costa nulla, per tutti."
            />
          </View>
        </ScrollView>
      </SafeAreaView>

      <ReportSagraModal visible={reportVisible} onClose={() => setReportVisible(false)} />
    </ThemedView>
  );
}
