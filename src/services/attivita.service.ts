import { GiornoAttivita, GiornoAttivitaObj } from "@/types/attivita";
import z from "zod";
import { apiFetch } from "./api";
import { esploraService } from "./esplora.service";
import { sagraService } from "./sagra.service";

export const AttivitaGiorni = z.object({
    giorni: z.array(GiornoAttivitaObj)
})

const getAttivitaBySagraId = async (idOrSlug: number | string, signal?: AbortSignal): Promise<GiornoAttivita[]> => {
    let id = idOrSlug
    if (typeof idOrSlug === "string" && !/^\d+$/.test(idOrSlug)) {
        id = await sagraService.resolveSlugToId(idOrSlug, signal)
    }

    try {
        const response = await apiFetch(`/sagre/${id}/attivita`, { signal })
        if (response.ok) {
            const data = await response.json()
            const parsed = AttivitaGiorni.safeParse(data)
            if (parsed.success) {
                const days = parsed.data.giorni.filter(day => day.attivita.length > 0)
                if (days.length > 0) return days
            }
        }
    } catch (error) {
        if (signal?.aborted) throw error
    }

    // Fallback sull'archivio di sagramanije.it (utile per edizioni passate).
    return esploraService.getAttivita(id, signal)
}

export const attivitaService = {
    getAttivitaBySagraId
}
