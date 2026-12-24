import Storage from 'expo-sqlite/kv-store';
import * as z from 'zod';
import { GiornoAttivitaObj, type GiornoAttivita } from '@/types/attivita';
import { getMasterId, isTrueSagra, Sagra, type EdizioneSagra, type StatoSagraEsplora } from '@/types/sagra';

const SITE_URL = (
  process.env.EXPO_PUBLIC_SITE_URL || 'https://sagramanije.it'
).replace(/\/$/, '');

const CATALOG_CACHE_KEY = 'esplora-catalog-cache-v1';

const EsploraCatalogResponse = z.object({
  aggiornato: z.string().optional(),
  sagre: z.array(Sagra),
});

const AttivitaEsploraResponse = z.object({
  giorni: z.array(GiornoAttivitaObj),
});

function computeLocalStatus(sagra: Sagra): StatoSagraEsplora {
  if (!sagra.data_inizio) return 'conclusa';
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const start = new Date(sagra.data_inizio);
  start.setHours(0, 0, 0, 0);
  const end = new Date(sagra.data_fine ?? sagra.data_inizio);
  end.setHours(0, 0, 0, 0);
  if (start <= today && end >= today) return 'in_corso';
  if (start > today) return 'confermata';
  return 'conclusa';
}

function groupArchivioIntoEsplora(rawList: Sagra[]): Sagra[] {
  const onlySagre = rawList.filter((s) => isTrueSagra(s));
  const groups = new Map<number, Sagra[]>();
  for (const s of onlySagre) {
    const masterId = getMasterId(s);
    const list = groups.get(masterId);
    if (list) list.push(s);
    else groups.set(masterId, [s]);
  }

  const out: Sagra[] = [];
  for (const [masterId, group] of groups.entries()) {
    const withStatus = group
      .map((s) => ({ ...s, master_id: masterId, stato: computeLocalStatus(s) }))
      .sort((a, b) => (b.data_inizio?.getTime() ?? 0) - (a.data_inizio?.getTime() ?? 0));

    const rep =
      withStatus.find((s) => s.stato === 'in_corso') ??
      withStatus
        .filter((s) => s.stato === 'confermata')
        .sort((a, b) => (a.data_inizio?.getTime() ?? 0) - (b.data_inizio?.getTime() ?? 0))[0] ??
      withStatus[0];

    const edizioni: EdizioneSagra[] = withStatus.map((s) => ({
      id: s.id,
      anno: s.data_inizio?.getFullYear() ?? s.data_fine?.getFullYear() ?? null,
      data_inizio: s.data_inizio,
      data_fine: s.data_fine,
      ha_attivita: Boolean(s.ha_attivita),
      stato: s.stato,
    }));

    out.push({ ...rep, master_id: masterId, edizioni });
  }

  const weight = { in_corso: 0, confermata: 1, conclusa: 2 } as const;
  return out.sort((a, b) => {
    const wa = weight[a.stato ?? 'conclusa'];
    const wb = weight[b.stato ?? 'conclusa'];
    if (wa !== wb) return wa - wb;
    return a.nome_sagra.localeCompare(b.nome_sagra, 'it');
  });
}

function readCachedCatalog(): Sagra[] | null {
  try {
    const raw = Storage.getItemSync(CATALOG_CACHE_KEY);
    if (!raw) return null;
    const parsed = EsploraCatalogResponse.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data.sagre : null;
  } catch {
    return null;
  }
}

function writeCachedCatalog(rawJson: string): void {
  try {
    Storage.setItemSync(CATALOG_CACHE_KEY, rawJson);
  } catch {
    // Best-effort cache
  }
}

async function getCatalog(signal?: AbortSignal): Promise<Sagra[]> {
  try {
    const response = await fetch(`${SITE_URL}/api/esplora`, {
      signal,
      headers: { Accept: 'application/json' },
    });
    if (response.ok) {
      const rawText = await response.text();
      const parsed = EsploraCatalogResponse.safeParse(JSON.parse(rawText));
      if (!parsed.success) {
        console.error(
          `Esplora — risposta non valida:\n${z.prettifyError(parsed.error)}`,
        );
        throw parsed.error;
      }
      writeCachedCatalog(rawText);
      return parsed.data.sagre;
    }

    // Fallback automatico sull'endpoint /api/archivio già live se /api/esplora non è ancora deployato.
    if (response.status === 404) {
      const fallbackRes = await fetch(`${SITE_URL}/api/archivio`, {
        signal,
        headers: { Accept: 'application/json' },
      });
      if (fallbackRes.ok) {
        const parsedFallback = EsploraCatalogResponse.safeParse(await fallbackRes.json());
        if (parsedFallback.success) {
          return groupArchivioIntoEsplora(parsedFallback.data.sagre);
        }
      }
    }

    throw new Error(`Richiesta archivio Esplora fallita: ${response.status}`);
  } catch (err) {
    // Se offline o sito momentaneamente irraggiungibile, usa l'ultimo catalogo salvato in locale.
    const cached = readCachedCatalog();
    if (cached && cached.length > 0) {
      return cached;
    }
    throw err;
  }
}

async function getById(id: string | number, signal?: AbortSignal): Promise<Sagra> {
  const numId = Number(id);
  const response = await fetch(`${SITE_URL}/api/esplora/sagra/${encodeURIComponent(String(id))}`, {
    signal,
    headers: { Accept: 'application/json' },
  });
  if (response.ok) {
    return Sagra.parse(await response.json());
  }

  // Fallback sull'archivio se l'endpoint /api/esplora/sagra/[id] non è ancora in produzione.
  if (response.status === 404 && Number.isInteger(numId) && numId > 0) {
    const catalog = await getCatalog(signal);
    const match = catalog.find(
      (s) => s.id === numId || s.edizioni?.some((e) => e.id === numId),
    );
    if (match) return match;
  }

  throw new Error(`Richiesta scheda archivio fallita: ${response.status}`);
}

async function getAttivita(
  id: string | number,
  signal?: AbortSignal,
): Promise<GiornoAttivita[]> {
  const response = await fetch(
    `${SITE_URL}/api/esplora/sagra/${encodeURIComponent(String(id))}/attivita`,
    {
      signal,
      headers: { Accept: 'application/json' },
    },
  );
  if (!response.ok) {
    throw new Error(`Richiesta attività archivio fallita: ${response.status}`);
  }
  const parsed = AttivitaEsploraResponse.safeParse(await response.json());
  if (!parsed.success) {
    throw parsed.error;
  }
  return parsed.data.giorni.filter((day) => day.attivita.length > 0);
}

export const esploraService = {
  getCatalog,
  getCachedCatalog: readCachedCatalog,
  getById,
  getAttivita,
};
