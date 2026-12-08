import EventDetails from "@/components/sagra/event-details";
import ErrorState from "@/components/ui/error-state";
import { EventDetailColors } from "@/constants/theme";
import { sagraService } from "@/services/sagra.service";
import { isMarket } from "@/utils/mercatini";
import { useQuery } from "@tanstack/react-query";
import { useLocalSearchParams } from "expo-router";
import { ActivityIndicator, View } from "react-native";

export default function SagraPage() {
    const { id, locandina, distanza } = useLocalSearchParams<{ id: string; locandina?: string; distanza?: string }>()
    const { data, isError, isFetching, refetch } = useQuery({
        queryKey: ["sagra", id],
        queryFn: ({ signal }) => sagraService.getById(id, signal),
        retry: false,
    })

    return (
        <EventDetails event={data} kind={data && isMarket(data) ? "mercatino" : "sagra"} poster={locandina} distance={distanza}>
            {isError ? (
                <ErrorState actionColor={EventDetailColors.sagra} onRetry={() => refetch()} isRetrying={isFetching} />
            ) : !data ? (
                <View className="flex-1 items-center justify-center">
                    <ActivityIndicator color={EventDetailColors.sagra} />
                </View>
            ) : undefined}
        </EventDetails>
    )
}
