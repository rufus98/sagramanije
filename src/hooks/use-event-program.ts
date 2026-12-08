import { useQuery } from '@tanstack/react-query';
import { attivitaService } from '@/services/attivita.service';

export function useEventProgram(id: number | string, enabled = true) {
  const eventId = String(id);
  return useQuery({
    queryKey: ['programma', eventId],
    queryFn: ({ signal }) => attivitaService.getAttivitaBySagraId(eventId, signal),
    enabled,
    staleTime: 60_000,
    retry: false,
  });
}
