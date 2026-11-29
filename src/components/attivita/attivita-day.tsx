import { GiornoAttivita } from "@/types/attivita";
import { View } from "react-native";
import { ThemedText } from "../themed-text";
import AttivitaRow from "./attivita-row";

export function formatAttivitaDay(day: Date) {
    const label = day.toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long" });
    return label.charAt(0).toUpperCase() + label.slice(1);
}

type Props = { attivita: GiornoAttivita; showDescription: boolean; accentColor?: string };

export default function AttivitaDay({ attivita, showDescription, accentColor }: Props) {
    return (
        <View className="mt-5">
            <ThemedText type="subtitle">{formatAttivitaDay(attivita.giorno)}</ThemedText>
            <View className="mt-5 bg-white rounded-3xl">
                {attivita.attivita.map((item, index) => (
                    <AttivitaRow attivita={item} key={index} showDescription={showDescription} accentColor={accentColor} />
                ))}
            </View>
        </View>
    )
}
