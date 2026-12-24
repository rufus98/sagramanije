import { getSaporeTier } from '@/constants/sapori-chips';
import type { TappaVerificata } from '@/db/tappe-db';
import { getMasterId, type Sagra } from '@/types/sagra';

export type BadgeId =
  | 'abruzzo'
  | 'fornacella'
  | 'appennino'
  | 'fedelissimo'
  | 'sanmartino'
  | 'costa';

export type BadgeStatus = {
  id: BadgeId;
  title: string;
  goal: string;
  unlocked: boolean;
  current: number;
  target: number;
  color: string;
  pillBg: string;
  pillFg: string;
  provincesFound?: Set<string>;
};

export function computeBadges(
  tappe: TappaVerificata[],
  catalog: Sagra[] = [],
): BadgeStatus[] {
  const catalogByMaster = new Map<number, Sagra>();
  for (const s of catalog) {
    catalogByMaster.set(getMasterId(s), s);
  }

  const uniqueMasters = new Map<
    number,
    {
      nome_sagra: string;
      descrizione: string | null;
      provincia: string | null;
      anni: Set<number>;
      mesi: Set<number>;
    }
  >();

  const provincesFound = new Set<string>();

  for (const t of tappe) {
    const prov = t.provincia?.trim().toUpperCase() || null;
    if (prov && ['TE', 'AQ', 'PE', 'CH'].includes(prov)) {
      provincesFound.add(prov);
    }

    const fromCat = catalogByMaster.get(t.sagra_master_id);
    let entry = uniqueMasters.get(t.sagra_master_id);
    if (!entry) {
      entry = {
        nome_sagra: fromCat?.nome_sagra ?? t.nome_sagra,
        descrizione: fromCat?.descrizione ?? null,
        provincia: prov ?? fromCat?.provincia?.trim().toUpperCase() ?? null,
        anni: new Set<number>(),
        mesi: new Set<number>(),
      };
      uniqueMasters.set(t.sagra_master_id, entry);
    }
    entry.anni.add(t.anno);
    const refMonthStr = t.data_inizio?.slice(5, 7);
    if (refMonthStr && /^\d{2}$/.test(refMonthStr)) {
      entry.mesi.add(Number(refMonthStr));
    }
  }

  let arrosticiniCount = 0;
  let aqCount = 0;
  let hasVeteran = false;
  let sanMartinoCount = 0;
  let pesceCount = 0;

  for (const m of uniqueMasters.values()) {
    if (m.anni.size >= 2) hasVeteran = true;
    if (m.provincia === 'AQ') aqCount += 1;

    const sagraLike = { nome_sagra: m.nome_sagra, descrizione: m.descrizione };
    if (getSaporeTier(sagraLike, 'arrosticini') > 0) arrosticiniCount += 1;
    if (
      getSaporeTier(sagraLike, 'vino') > 0 ||
      getSaporeTier(sagraLike, 'castagne') > 0 ||
      m.mesi.has(10) ||
      m.mesi.has(11)
    ) {
      sanMartinoCount += 1;
    }
    if (getSaporeTier(sagraLike, 'pesce') > 0) pesceCount += 1;
  }

  return [
    {
      id: 'abruzzo',
      title: "Giro d'Abruzzo",
      goal: '1 tappa per provincia',
      unlocked: provincesFound.size >= 4,
      current: provincesFound.size,
      target: 4,
      color: '#10b981',
      pillBg: '#dcfce7',
      pillFg: '#065f46',
      provincesFound,
    },
    {
      id: 'fornacella',
      title: 'Re della Fornacella',
      goal: '1 sagra di arrosticini',
      unlocked: arrosticiniCount >= 1,
      current: Math.min(1, arrosticiniCount),
      target: 1,
      color: '#ec5a35',
      pillBg: '#ffedd5',
      pillFg: '#9a2514',
    },
    {
      id: 'appennino',
      title: "Lupo d'Appennino",
      goal: "2 tappe in prov. dell'Aquila",
      unlocked: aqCount >= 2,
      current: Math.min(2, aqCount),
      target: 2,
      color: '#4f46e5',
      pillBg: '#e0e7ff',
      pillFg: '#312e81',
    },
    {
      id: 'fedelissimo',
      title: 'Fedelissimo',
      goal: 'Stessa sagra, 2 anni',
      unlocked: hasVeteran,
      current: hasVeteran ? 1 : 0,
      target: 1,
      color: '#d97706',
      pillBg: '#fef3c7',
      pillFg: '#92400e',
    },
    {
      id: 'sanmartino',
      title: 'San Martino',
      goal: '2 sagre castagne o vino',
      unlocked: sanMartinoCount >= 2,
      current: Math.min(2, sanMartinoCount),
      target: 2,
      color: '#be123c',
      pillBg: '#ffe4e6',
      pillFg: '#9f1239',
    },
    {
      id: 'costa',
      title: 'Costa & Mare',
      goal: '2 sagre di pesce',
      unlocked: pesceCount >= 2,
      current: Math.min(2, pesceCount),
      target: 2,
      color: '#0284c7',
      pillBg: '#e0f2fe',
      pillFg: '#075985',
    },
  ];
}
