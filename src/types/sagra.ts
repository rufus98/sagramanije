import * as z from "zod";

const MESI: Record<string, number> = {
    gennaio: 0, febbraio: 1, marzo: 2, aprile: 3, maggio: 4, giugno: 5,
    luglio: 6, agosto: 7, settembre: 8, ottobre: 9, novembre: 10, dicembre: 11,
};

// Il dataset ha date in formati misti: ISO ("2026-07-08"),
// testo italiano ("24 Aprile 2026") e alcuni null.
// Ritorna sempre mezzanotte locale, così il giorno non slitta di fuso.
function parseData(value: unknown): Date | null {
    if (typeof value !== "string") return null;
    const s = value.trim();

    const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
    if (iso) {
        return new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]));
    }

    const it = /^(\d{1,2})\s+([A-Za-zàèéìòù]+)\s+(\d{4})$/.exec(s);
    if (it) {
        const mese = MESI[it[2].toLowerCase()];
        if (mese !== undefined) {
            return new Date(Number(it[3]), mese, Number(it[1]));
        }
    }

    return null;
}

const dataSchema = z.preprocess(parseData, z.date().nullable());

// Il dataset arriva da HTML: i testi contengono entità (&rsquo;, &amp;, &#8217;).
const ENTITA: Record<string, string> = {
    rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“",
    amp: "&", quot: '"', apos: "'", lt: "<", gt: ">",
    nbsp: " ", hellip: "…", ndash: "–", mdash: "—",
    agrave: "à", egrave: "è", eacute: "é", igrave: "ì", ograve: "ò", ugrave: "ù",
};

// Il ";" è opzionale: alcuni valori sono troncati (es. "Sant&rsquo").
function decodeEntita(s: string): string {
    return s.replace(/&(#x?[0-9a-f]+|[a-z]+);?/gi, (match, corpo: string) => {
        if (corpo[0] === "#") {
            const code = corpo[1].toLowerCase() === "x"
                ? parseInt(corpo.slice(2), 16)
                : parseInt(corpo.slice(1), 10);
            return Number.isFinite(code) ? String.fromCodePoint(code) : match;
        }
        return ENTITA[corpo.toLowerCase()] ?? match;
    });
}

const testo = z.string().transform(decodeEntita);

export const StatoSagraEsplora = z.enum(["in_corso", "confermata", "conclusa"]);
export type StatoSagraEsplora = z.infer<typeof StatoSagraEsplora>;

export const EdizioneSagra = z.object({
    id: z.number(),
    anno: z.number().nullable(),
    data_inizio: dataSchema,
    data_fine: dataSchema,
    ha_attivita: z.boolean().optional().default(false),
    stato: StatoSagraEsplora.nullish(),
});
export type EdizioneSagra = z.infer<typeof EdizioneSagra>;

export const Sagra = z.object({
    id: z.number(),
    master_id: z.number().int().positive().nullish(),
    sagra_master_id: z.number().int().positive().nullish(),
    nome_sagra: testo,
    data_inizio: dataSchema,
    data_fine: dataSchema,
    citta: testo.nullable(),
    indirizzo: testo.nullish(),
    tipo: testo.nullish(),
    provincia: testo.nullable(),
    lat: z.number().nullable(),
    leng: z.number().nullable(),
    locandina: z.url().nullable().catch(null),
    link_pagina_ufficiale: z.url().nullable().catch(null),
    category: testo,
    descrizione: testo.nullable(),
    ora_inizio: z.string().nullable(),
    distanza_km: z.number().nullable().nullish(),
    ha_attivita: z.boolean().nullable().optional().default(null),
    stato: StatoSagraEsplora.nullish(),
    edizioni: z.array(EdizioneSagra).nullish(),
});

export type Sagra = z.infer<typeof Sagra>;

export function getMasterId(sagra: Pick<Sagra, "id" | "master_id" | "sagra_master_id">): number {
    return sagra.master_id ?? sagra.sagra_master_id ?? sagra.id;
}

export function isTrueSagra(sagra: Pick<Sagra, "category" | "tipo">): boolean {
    const tipo = sagra.tipo?.trim().toLowerCase();
    if (tipo) return tipo === "sagra";
    return sagra.category.trim().toLowerCase() === "sagra";
}
