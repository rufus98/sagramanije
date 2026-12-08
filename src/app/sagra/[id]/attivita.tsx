import AttivitaList from "@/components/attivita/attivita-list";
import BackButton, { BACK_BUTTON_SIZE, useBackButtonOffset } from "@/components/sagra/back-button";
import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import ErrorState from "@/components/ui/error-state";
import { EventDetailColors } from "@/constants/theme";
import { useEventProgram } from "@/hooks/use-event-program";
import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Switch, View } from "react-native";

export default function Attivita() {
    const { top, left } = useBackButtonOffset();
    const { id, nome, tipo } = useLocalSearchParams<{ id: string, nome?: string, tipo?: string }>()
    const kind = tipo === "mercatino" ? "mercatino" : "sagra";
    const accentColor = EventDetailColors[kind];
    const { data: program, isError, refetch, isFetching } = useEventProgram(id);
    const [showDescription, setShowDescription] = useState(true)
    return (
        <ThemedView className="flex-1">
            <BackButton backgroundColor="white" />
            <View
                className="justify-center items-start"
                style={{ marginTop: top, marginLeft: left + BACK_BUTTON_SIZE + 12, minHeight: BACK_BUTTON_SIZE }}
            >
                <ThemedText type="title">Programma</ThemedText>
                <ThemedText type="small" themeColor="textSecondary">{nome}</ThemedText>
            </View>

            {!!program?.length && (
                <View className="flex-row items-center justify-between mx-5 mt-5 px-4 py-3 rounded-2xl bg-white">
                    <ThemedText type="smallBold">Mostra descrizioni</ThemedText>
                    <Switch
                        accessibilityLabel="Mostra descrizioni"
                        trackColor={{ false: "#D1D1D6", true: accentColor }}
                        thumbColor="#FFFFFF"
                        ios_backgroundColor="#D1D1D6"
                        value={showDescription}
                        onValueChange={setShowDescription}
                    />
                </View>
            )}
            <View className="px-5 flex-1 mb-20">
                {program?.length ? (
                    <AttivitaList attivita={program} showDescription={showDescription} accentColor={accentColor} />
                ) : program ? (
                    <View className="flex-1 items-center justify-center">
                        <ThemedText type="small" themeColor="textSecondary">Il programma non è disponibile.</ThemedText>
                    </View>
                ) : isError ? (
                    <ErrorState message="Impossibile caricare il programma." actionColor={accentColor}
                        onRetry={() => refetch()} isRetrying={isFetching} />
                ) : (
                    <View className="flex-1 items-center justify-center">
                        <ActivityIndicator color={accentColor} />
                    </View>
                )}
            </View>
        </ThemedView>
    )
}
