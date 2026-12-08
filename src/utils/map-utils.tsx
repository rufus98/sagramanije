import type { Sagra } from "@/types/sagra";
import { Linking, Platform } from "react-native";

type EventCoordinates = Pick<Sagra, "lat" | "leng">;
type MapCoordinates = { lat: number; leng: number };
export type MapDestination = MapCoordinates & Pick<Sagra, "nome_sagra">;

export function hasMapCoordinates(event: EventCoordinates): event is MapCoordinates {
    const { lat, leng } = event;
    return lat !== null && leng !== null &&
        Math.abs(lat) <= 90 && Math.abs(leng) <= 180 && (lat !== 0 || leng !== 0);
}

// apre l'app mappe nativa con le indicazioni verso la sagra
function openDirections(sagra: MapDestination) {
    const { lat, leng } = sagra;
    const label = encodeURIComponent(sagra.nome_sagra);
    const url = Platform.select({
        ios: `http://maps.apple.com/?daddr=${lat},${leng}&q=${label}`,
        android: `google.navigation:q=${lat},${leng}`,
    })!;
    // fallback web se l'app nativa non è disponibile
    Linking.openURL(url).catch(() =>
        Linking.openURL(
            `https://www.google.com/maps/dir/?api=1&destination=${lat},${leng}`
        )
    );
}

export const mapUtils = {openDirections}
