import { useQuery } from '@tanstack/react-query';
import { esploraService } from '@/services/esplora.service';
import type { Sagra } from '@/types/sagra';

export const ESPLORA_CATALOG_QUERY_KEY = ['esplora', 'catalog'] as const;

export function useEsploraCatalog() {
  return useQuery<Sagra[]>({
    queryKey: ESPLORA_CATALOG_QUERY_KEY,
    queryFn: ({ signal }) => esploraService.getCatalog(signal),
    initialData: () => esploraService.getCachedCatalog() ?? undefined,
    initialDataUpdatedAt: 0,
    staleTime: 1000 * 60 * 15,
    gcTime: 1000 * 60 * 60 * 24,
    retry: 1,
  });
}

export function useSagraEditions(
  sagraId: number | undefined,
  enabled = true,
) {
  return useQuery<Sagra | null>({
    queryKey: ['esplora', 'sagra-meta', sagraId],
    queryFn: async ({ signal }) => {
      if (!sagraId) return null;
      try {
        return await esploraService.getById(sagraId, signal);
      } catch {
        return null;
      }
    },
    enabled: Boolean(sagraId) && enabled,
    staleTime: 1000 * 60 * 15,
    retry: false,
  });
}
