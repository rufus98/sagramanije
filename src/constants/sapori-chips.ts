import type { Sagra } from '@/types/sagra';

export type ProvinciaSigla = 'TE' | 'AQ' | 'CH' | 'PE';

export type ProvinciaInfo = {
  sigla: ProvinciaSigla;
  nome: string;
  ticket: {
    bg: string;
    stub: string;
    accent: string;
    line: string;
  };
};

export const PROVINCE_ABRUZZO: readonly ProvinciaInfo[] = [
  {
    sigla: 'TE',
    nome: 'Teramo',
    ticket: { bg: '#ffece4', stub: '#ffdcd0', accent: '#ad3a22', line: '#e6b9aa' },
  },
  {
    sigla: 'AQ',
    nome: "L'Aquila",
    ticket: { bg: '#fff4d9', stub: '#fce7b5', accent: '#9a5d0a', line: '#e5c985' },
  },
  {
    sigla: 'CH',
    nome: 'Chieti',
    ticket: { bg: '#f9e8ee', stub: '#f2d2de', accent: '#9b1c48', line: '#e0b3c3' },
  },
  {
    sigla: 'PE',
    nome: 'Pescara',
    ticket: { bg: '#e6f6ed', stub: '#ccecd9', accent: '#176940', line: '#a6d8bc' },
  },
] as const;

export function getProvinciaInfo(sigla: string | null | undefined): ProvinciaInfo {
  const norm = sigla?.trim().toUpperCase();
  return (
    PROVINCE_ABRUZZO.find((p) => p.sigla === norm) ?? PROVINCE_ABRUZZO[0]
  );
}

export type MeseFilterId = 'ALL' | 'LUG' | 'AGO' | 'SET' | 'OTT' | 'NOV' | 'INV';

export const MESI_ESPLORA: readonly { id: MeseFilterId; label: string }[] = [
  { id: 'ALL', label: 'Tutti' },
  { id: 'LUG', label: 'Lug' },
  { id: 'AGO', label: 'Ago' },
  { id: 'SET', label: 'Set' },
  { id: 'OTT', label: 'Ott' },
  { id: 'NOV', label: 'Nov' },
  { id: 'INV', label: 'Inv' },
] as const;

export type SaporeId =
  | 'pasta'
  | 'arrosticini'
  | 'vino'
  | 'castagne'
  | 'terra'
  | 'carni'
  | 'fritti'
  | 'birra'
  | 'tartufo'
  | 'pesce';

export type SaporeChip = {
  id: SaporeId;
  label: string;
  title: string;
  tier1: readonly string[];
  tier2: readonly string[];
};

/**
 * Le 10 chip data-driven ricavate dall'archivio reale delle sagre abruzzesi.
 * - `tier1`: match sul titolo (`nome_sagra`), mostrati per primi.
 * - `tier2`: match sulla descrizione (`descrizione`), mostrati sotto "Anche nel menù".
 */
export const SAPORI_CHIPS: readonly SaporeChip[] = [
  {
    id: 'pasta',
    label: 'Pasta & Polenta',
    title: 'Pasta & Polenta',
    tier1: [
      'pasta', 'gnocch', 'polenta', 'timball', 'lasagn', 'tagliatell',
      'pappardell', 'maccheron', 'spaghett', 'sagne', 'cavatell', 'taccozz',
      'tajarill', 'tagliarill', 'fregnacc', 'cepp', 'cingol', 'cannarozz',
      'ciufflett', 'ndrocchi', 'mmazzafam',
    ],
    tier2: [
      'gnocchi', 'polenta', 'timballo', 'chitarra', 'sagne', 'cavatelli',
      'pappardelle', 'maccheroni', 'pasta fresca', 'pasta fatta', 'tagliolini',
      'trofie', 'fregnacce', 'lasagne',
    ],
  },
  {
    id: 'arrosticini',
    label: 'Arrosticini & Pecora',
    title: 'Arrosticini & Pecora',
    tier1: [
      'arrosticin', 'arrosticc', 'pecora', 'pecore', 'pecure', 'callara',
      'cutture', 'fornacell',
    ],
    tier2: [
      'arrosticini', 'arrosticino', 'pecora alla callara', 'pecora al cotturo',
      'fornacella',
    ],
  },
  {
    id: 'vino',
    label: 'Vino & Cantine',
    title: 'Vino & Cantine',
    tier1: [
      'vino', 'vini', 'divino', 'divini', 'apruvino', 'borgodivino', 'novello',
      'cantin', 'uva', 'bacco', 'bacchanalia', 'calice', 'calici', 'prosit',
      'montonico', 'deguscanno', 'tramando', 'divinoamente',
    ],
    tier2: [
      'montepulciano', 'cerasuolo', 'vino novello', 'vino cotto', 'cantine aperte',
      'montonico', 'calice', 'degustazioni di vino',
    ],
  },
  {
    id: 'castagne',
    label: 'Castagne & S. Martino',
    title: 'Castagne & San Martino',
    tier1: [
      'castagn', 'san martino', 'sant martin', 'martino',
    ],
    tier2: [
      'caldarroste', 'castagne', 'castagnata', 'san martino',
    ],
  },
  {
    id: 'terra',
    label: 'Olio & Terra',
    title: 'Olio & Prodotti Terra',
    tier1: [
      'olio', 'frantoi', 'oliviamo', 'patat', 'ceci', 'zafferan', 'lenticchi',
      'cicerchi', 'fasciul', 'fascil', 'fagiol', 'farro', 'orapi', 'marrocc',
      'peperon', 'cipoll', 'sedano', 'zucca',
    ],
    tier2: [
      'olio nuovo', 'olio extravergine', 'zafferano', 'patata', 'patate',
      'ceci', 'lenticchie', 'fagioli', 'farro', 'peperone dolce', 'cicerchia',
    ],
  },
  {
    id: 'carni',
    label: 'Carni & Porchetta',
    title: 'Carni & Porchetta',
    tier1: [
      'porchett', 'prosciutt', 'bistecc', 'cinghial', 'salsicc', 'ventricin',
      'trippa', 'agnell', 'costin', 'capra', 'tacchin', 'conigli', 'mortadell',
      'spiedin', 'tagliata',
    ],
    tier2: [
      'porchetta', 'ventricina', 'salsicce', 'salsiccia', 'cinghiale',
      'agnello', 'prosciutto', 'braciola', 'costina',
    ],
  },
  {
    id: 'fritti',
    label: 'Pallotte & Fritti',
    title: 'Pallotte, Formaggi & Fritti',
    tier1: [
      'pallott', 'formagg', 'pecorin', 'frittell', 'pizzond', 'pizzont',
      'pizza', 'calzon', 'bruschett', 'scrippell', 'fiaone', 'pipindun',
    ],
    tier2: [
      'pallotte', 'formaggio fritto', 'pizzonte', 'pizzonde', 'frittelle',
      'pecorino', 'pizza fritta', 'scrippelle', 'bruschette',
    ],
  },
  {
    id: 'birra',
    label: 'Birra',
    title: 'Birra',
    tier1: ['birra', 'birre', 'beer', 'birrart', 'oktoberfest', 'malti'],
    tier2: [
      'birra artigianale', 'birre artigianali', 'birrifici', 'birra alla spina',
    ],
  },
  {
    id: 'tartufo',
    label: 'Tartufo & Funghi',
    title: 'Tartufo & Funghi',
    tier1: ['tartuf', 'truffle', 'porcin', 'fungh'],
    tier2: ['tartufo', 'tartufi', 'porcino', 'porcini', 'funghi'],
  },
  {
    id: 'pesce',
    label: 'Pesce',
    title: 'Pesce',
    tier1: [
      'pesce', 'vongol', 'baccal', 'trota', 'trote', 'gamber', 'trigli',
      'anguill', 'ranocchi', 'mare&monti', 'mare e monti',
    ],
    tier2: [
      'pesce fritto', 'vongole', 'baccala', 'trota', 'frittura di pesce',
      'cozze', 'calamari',
    ],
  },
] as const;

export function normalizeEsploraText(value: string | null | undefined): string {
  if (!value) return '';
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['’`]/g, ' ')
    .replace(/[^a-z0-9&]+/g, ' ')
    .trim();
}

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const regexCache = new Map<string, RegExp>();

function matchesTerm(normalizedText: string, rawTerm: string): boolean {
  if (!normalizedText) return false;
  const term = normalizeEsploraText(rawTerm);
  if (!term) return false;
  let re = regexCache.get(term);
  if (!re) {
    // Word-boundary prefix match: evita falsi positivi come "vino" in "divino" no ("divino" è esplicito) o "uva" in "nuova".
    re = new RegExp(`(?:^|\\s)${escapeRegex(term)}`, 'i');
    regexCache.set(term, re);
  }
  return re.test(normalizedText);
}

export function getSaporeChip(id: string): SaporeChip | undefined {
  return SAPORI_CHIPS.find((c) => c.id === id);
}

/**
 * Ritorna:
 * - `1` se la sagra matcha nel titolo (`nome_sagra`)
 * - `2` se matcha solo nella descrizione (`Anche nel menù`)
 * - `0` altrimenti
 */
export function getSaporeTier(
  sagra: Pick<Sagra, 'nome_sagra' | 'descrizione'>,
  saporeId: SaporeId,
): 0 | 1 | 2 {
  const chip = getSaporeChip(saporeId);
  if (!chip) return 0;

  const title = normalizeEsploraText(sagra.nome_sagra);
  for (const term of chip.tier1) {
    if (matchesTerm(title, term)) return 1;
  }

  const desc = normalizeEsploraText(sagra.descrizione);
  if (!desc) return 0;
  for (const term of chip.tier2) {
    if (matchesTerm(desc, term)) return 2;
  }
  return 0;
}

export function getMeseCode(sagra: Pick<Sagra, 'data_inizio' | 'data_fine'>): MeseFilterId {
  const ref = sagra.data_inizio ?? sagra.data_fine;
  if (!ref) return 'INV';
  const month = ref.getMonth() + 1;
  switch (month) {
    case 7:
      return 'LUG';
    case 8:
      return 'AGO';
    case 9:
      return 'SET';
    case 10:
      return 'OTT';
    case 11:
      return 'NOV';
    default:
      return 'INV';
  }
}

export function matchesEsploraSearch(
  sagra: Pick<Sagra, 'nome_sagra' | 'citta' | 'provincia' | 'descrizione'>,
  query: string,
): boolean {
  const tokens = normalizeEsploraText(query).split(/\s+/).filter(Boolean);
  if (!tokens.length) return true;
  const haystack = normalizeEsploraText(
    `${sagra.nome_sagra} ${sagra.citta ?? ''} ${sagra.provincia ?? ''} ${sagra.descrizione ?? ''}`,
  );
  return tokens.every((t) => haystack.includes(t));
}

const MESI_SHORT = [
  'Gen', 'Feb', 'Mar', 'Apr', 'Mag', 'Giu',
  'Lug', 'Ago', 'Set', 'Ott', 'Nov', 'Dic',
] as const;

export function formatArchiveShortDate(
  sagra: Pick<Sagra, 'data_inizio' | 'data_fine' | 'stato'>,
): string {
  const start = sagra.data_inizio;
  const end = sagra.data_fine;
  if (!start) return 'Ultima ed.';
  const y1 = start.getFullYear();
  const m1 = start.getMonth();
  const d1 = start.getDate();

  if (sagra.stato === 'in_corso') {
    return 'In corso oggi';
  }
  if (sagra.stato === 'confermata') {
    if (end && end.getTime() !== start.getTime()) {
      if (end.getMonth() === m1 && end.getFullYear() === y1) {
        return `${d1}–${end.getDate()} ${MESI_SHORT[m1]} ${y1}`;
      }
      return `${d1} ${MESI_SHORT[m1]} – ${end.getDate()} ${MESI_SHORT[end.getMonth()]} ${end.getFullYear()}`;
    }
    return `${d1} ${MESI_SHORT[m1]} ${y1}`;
  }
  return `Ultima: ${MESI_SHORT[m1]} ${y1}`;
}

export function formatEditionRange(
  inizio: Date | null,
  fine: Date | null,
): string {
  if (!inizio) return 'Date non indicate';
  const d1 = inizio.getDate();
  const m1 = MESI_SHORT[inizio.getMonth()];
  if (!fine || fine.getTime() === inizio.getTime()) {
    return `${d1} ${m1}`;
  }
  const d2 = fine.getDate();
  const m2 = MESI_SHORT[fine.getMonth()];
  if (inizio.getMonth() === fine.getMonth()) {
    return `${d1} – ${d2} ${m1}`;
  }
  return `${d1} ${m1} – ${d2} ${m2}`;
}
