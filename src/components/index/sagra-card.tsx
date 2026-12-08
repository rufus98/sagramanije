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
import { ThemedText } from "../themed-text";
import Separator from "../ui/separator";
import ImagePlaceholder from "./image-placeholder";
import DateFormatter from "../date-formatter";

function SagraCard({ sagra }: { sagra: Sagra }) {
    const router = useRouter()
    const { imageRef, imageStyle, startTransition } = useSharedTransition()
    const [loadedPoster, setLoadedPoster] = useState<string | null>(null)
    const poster = sagra.locandina
    const imageLoaded = !!poster && loadedPoster === poster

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
        <TouchableOpacity onPress={onPress} activeOpacity={0.9} className="rounded-3xl bg-white overflow-hidden">
            <View className="h-36">
                {!imageLoaded && <ImagePlaceholder />}
                {poster &&
                    <Animated.View ref={imageRef} collapsable={false} style={[StyleSheet.absoluteFill, imageStyle]}>
                        <Image
                            source={poster}
                            style={StyleSheet.absoluteFill}
                            transition={200}
                            onDisplay={() => setLoadedPoster(poster)}
                        />
                    </Animated.View>
                }
                <View className="flex-1 p-5 flex flex-row justify-between items-start">
                    <View className="bg-primary rounded-full py-2 px-3">
                        <ThemedText type="smallBold" style={{ color: "white" }}>{sagra.category}</ThemedText>
                    </View>
                    {sagra.distanza_km && <View className="bg-white rounded-full py-2 px-3">
                        <ThemedText type="smallBold">{formatDistance(sagra.distanza_km)}</ThemedText>
                    </View>}
                </View>
            </View>
            <View className="p-5">
                <ThemedText type="subtitle" className="mb-1">{sagra.nome_sagra}</ThemedText>
                <View className="flex flex-row items-center gap-1 mb-2">
                    <MapPin size={12} color={"#8a7a6c"} />
                    <ThemedText className="mt-1" type="small" style={{ color: "#8a7a6c" }}>{sagra.citta}, {sagra.provincia}</ThemedText>
                </View>
                <Separator />
                <View className="flex flex-row justify-between items-center mt-2">
                    <View className="flex flex-row gap-2 items-center">
                        <Calendar color={Colors["primary"]} size={15} />
                        <DateFormatter sagra={sagra} />
                    </View>
                </View>
            </View>
        </TouchableOpacity>
    )
}

export default memo(SagraCard)
