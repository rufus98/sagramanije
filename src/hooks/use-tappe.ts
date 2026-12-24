import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';
import { tappeDb, type NewTappaInput, type TappaVerificata } from '@/db/tappe-db';

export const TAPPE_QUERY_KEY = ['tappe', 'verificate'] as const;

export function useTappe() {
  const queryClient = useQueryClient();

  const query = useQuery<TappaVerificata[]>({
    queryKey: TAPPE_QUERY_KEY,
    queryFn: () => tappeDb.listTappe(),
    staleTime: Infinity,
  });

  const addMutation = useMutation({
    mutationFn: (input: NewTappaInput) => tappeDb.insertTappa(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: TAPPE_QUERY_KEY });
    },
  });

  const tappe = query.data ?? [];

  const summary = useMemo(() => {
    const byMaster = new Map<number, TappaVerificata[]>();
    const provinces = new Set<string>();
    const editionKeys = new Set<string>();

    for (const t of tappe) {
      const list = byMaster.get(t.sagra_master_id);
      if (list) list.push(t);
      else byMaster.set(t.sagra_master_id, [t]);

      if (t.provincia) provinces.add(t.provincia.toUpperCase());
      editionKeys.add(`${t.sagra_master_id}:${t.anno}`);
    }

    return {
      byMaster,
      provinces,
      editionKeys,
      uniqueSagreCount: byMaster.size,
      totalCount: tappe.length,
    };
  }, [tappe]);

  return {
    tappe,
    isLoading: query.isLoading,
    ...summary,
    isStampedMaster: (masterId: number) => summary.byMaster.has(masterId),
    isStampedEdition: (masterId: number, anno: number) =>
      summary.editionKeys.has(`${masterId}:${anno}`),
    yearsCountForMaster: (masterId: number) =>
      summary.byMaster.get(masterId)?.length ?? 0,
    registerTappa: addMutation.mutateAsync,
    isRegistering: addMutation.isPending,
  };
}
