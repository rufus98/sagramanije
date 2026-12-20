import { Colors } from "@/constants/theme";
import { useSharedTransition } from "@/context/shared-transition";
import { formatDistance } from "@/services/sagra.service";
import { Sagra } from "@/types/sagra";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { Calendar, MapPin } from "lucide-react-native";
import { memo, useState } from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import Animated from "react-native-reanimated";
import DateFormatter from "../date-formatter";
import { ThemedText } from "../themed-text";
import ImagePlaceholder from "./image-placeholder";

const SAGRA_DATE_BLUSH = "#fff0ea";

function SagraCard({ sagra }: { sagra: Sagra }) {
    const router = useRouter()
    const { imageRef, imageStyle, startTransition } = useSharedTransition()
    const [loadedPoster, setLoadedPoster] = useState<string | null>(null)
    const poster = sagra.locandina
    const imageLoaded = !!poster && loadedPoster === poster
    const place = [sagra.citta, sagra.provincia].filter(Boolean).join(", ")

    const onPress = () => {
        if (!poster) {
            router.push(`/sagra/${sagra.id}`)
            return
        }

        startTransition(imageLoaded ? poster : null, () => router.push({
            pathname: "/sagra/[id]",
            params: { id: sagra.id, locandina: poster, distanza: sagra.distanza_km },
        }))
    }

    return (
        <TouchableOpacity
            accessibilityRole="button"
            onPress={onPress}
            activeOpacity={0.9}
            className="overflow-hidden rounded-3xl bg-white"
        >
            <View className="h-36">
                {!imageLoaded && <ImagePlaceholder />}
                {poster &&
                    <Animated.View ref={imageRef} collapsable={false} style={[StyleSheet.absoluteFill, imageStyle]}>
                        <Image
                            source={poster}
                            contentFit="cover"
                            style={StyleSheet.absoluteFill}
                            transition={200}
                            onDisplay={() => setLoadedPoster(poster)}
                        />
                    </Animated.View>
                }
                <View className="flex-row justify-between items-start p-4">
                    <View className="rounded-full px-3 py-2" style={{ backgroundColor: Colors.primary }}>
                        <ThemedText type="smallBold" style={{ color: "#fff" }}>{sagra.category}</ThemedText>
                    </View>
                    {sagra.distanza_km != null && (
                        <View className="rounded-full bg-white px-3 py-2">
                            <ThemedText type="smallBold">{formatDistance(sagra.distanza_km)}</ThemedText>
                        </View>
                    )}
                </View>
            </View>
            <View className="p-5">
                <ThemedText type="subtitle">{sagra.nome_sagra}</ThemedText>
                {!!place && (
                    <View className="mt-1 flex-row items-center gap-1">
                        <MapPin size={14} color="#796c61" />
                        <ThemedText className="flex-1" type="small" themeColor="textSecondary">{place}</ThemedText>
                    </View>
                )}
                <View
                    className="mt-3 self-start flex-row items-center gap-2 rounded-xl px-3 py-1.5"
                    style={{ backgroundColor: SAGRA_DATE_BLUSH }}
                >
                    <Calendar size={16} color={Colors.primary} />
                    <DateFormatter sagra={sagra} />
                </View>
            </View>
        </TouchableOpacity>
    )
}

export default memo(SagraCard)
