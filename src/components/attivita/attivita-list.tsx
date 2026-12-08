import { GiornoAttivita } from "@/types/attivita";
import { FlatList } from "react-native";
import AttivitaDay from "./attivita-day";

type Props = { attivita: GiornoAttivita[]; showDescription: boolean; accentColor?: string };

export default function AttivitaList({ attivita, showDescription, accentColor }: Props) {

    return(
        <FlatList
            data={attivita}
            windowSize={8}
            maxToRenderPerBatch={5}
            className="flex-1"
            showsVerticalScrollIndicator={false}
            renderItem={({ item }) => <AttivitaDay attivita={item} showDescription={showDescription} accentColor={accentColor} />}
        />
    )
}
