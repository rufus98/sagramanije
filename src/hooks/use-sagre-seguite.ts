import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useMemo, useRef } from 'react';
import {
  tappeDb,
  type FollowSagraInput,
  type SagraSeguitaLocal,
} from '@/db/tappe-db';
import {
  syncFollowSagraPush,
  syncUnfollowSagraPush,
} from '@/services/notifications.service';

export const SAGRE_SEGUITE_QUERY_KEY = ['sagre', 'seguite'] as const;

export function useSagreSeguite() {
  const queryClient = useQueryClient();

  const query = useQuery<SagraSeguitaLocal[]>({
    queryKey: SAGRE_SEGUITE_QUERY_KEY,
    queryFn: () => tappeDb.listSagreSeguite(),
    staleTime: Infinity,
  });

  const followMutation = useMutation({
    mutationFn: async (input: FollowSagraInput) => {
      await tappeDb.addSagraSeguita(input);
      // Richiesta permesso contestuale + sincronizzazione con Neon in background non bloccante per la UI.
      void syncFollowSagraPush(input.sagra_master_id);
    },
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey: SAGRE_SEGUITE_QUERY_KEY });
      const prev = queryClient.getQueryData<SagraSeguitaLocal[]>(SAGRE_SEGUITE_QUERY_KEY) ?? [];
      const exists = prev.some((item) => item.sagra_master_id === input.sagra_master_id);
      if (!exists) {
        queryClient.setQueryData<SagraSeguitaLocal[]>(SAGRE_SEGUITE_QUERY_KEY, [
          {
            ...input,
            creato_il: new Date().toISOString(),
            stato_sync: 'local',
          },
          ...prev,
        ]);
      }
      return { prev };
    },
    onError: (_err, _input, ctx) => {
      if (ctx?.prev) {
        queryClient.setQueryData(SAGRE_SEGUITE_QUERY_KEY, ctx.prev);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: SAGRE_SEGUITE_QUERY_KEY });
    },
  });

  const unfollowMutation = useMutation({
    mutationFn: async (masterId: number) => {
      await tappeDb.removeSagraSeguita(masterId);
      void syncUnfollowSagraPush(masterId);
    },
    onMutate: async (masterId) => {
      await queryClient.cancelQueries({ queryKey: SAGRE_SEGUITE_QUERY_KEY });
      const prev = queryClient.getQueryData<SagraSeguitaLocal[]>(SAGRE_SEGUITE_QUERY_KEY) ?? [];
      queryClient.setQueryData<SagraSeguitaLocal[]>(
        SAGRE_SEGUITE_QUERY_KEY,
        prev.filter((item) => item.sagra_master_id !== masterId),
      );
      return { prev };
    },
    onError: (_err, _masterId, ctx) => {
      if (ctx?.prev) {
        queryClient.setQueryData(SAGRE_SEGUITE_QUERY_KEY, ctx.prev);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: SAGRE_SEGUITE_QUERY_KEY });
    },
  });

  const seguite = query.data ?? [];

  const followedIds = useMemo(
    () => new Set(seguite.map((item) => item.sagra_master_id)),
    [seguite],
  );
  const followedIdsRef = useRef(followedIds);
  followedIdsRef.current = followedIds;

  const isFollowed = useCallback(
    (masterId: number) => followedIds.has(masterId),
    [followedIds],
  );

  // Riferimento stabile tra render così React.memo sulle righe di lista non viene mai invalidato.
  const followMutateRef = useRef(followMutation.mutateAsync);
  followMutateRef.current = followMutation.mutateAsync;
  const unfollowMutateRef = useRef(unfollowMutation.mutateAsync);
  unfollowMutateRef.current = unfollowMutation.mutateAsync;

  const toggleFollow = useCallback(
    async (input: FollowSagraInput): Promise<boolean> => {
      if (followedIdsRef.current.has(input.sagra_master_id)) {
        await unfollowMutateRef.current(input.sagra_master_id);
        return false;
      }
      await followMutateRef.current(input);
      return true;
    },
    [],
  );

  return {
    seguite,
    followedIds,
    count: seguite.length,
    isLoading: query.isLoading,
    isFollowed,
    toggleFollow,
  };
}
