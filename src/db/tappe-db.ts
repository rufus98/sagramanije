import * as SQLite from 'expo-sqlite';

export type TappaVerificata = {
  id: number;
  sagra_master_id: number;
  sagra_id: number;
  anno: number;
  nome_sagra: string;
  citta: string | null;
  provincia: string | null;
  data_inizio: string | null;
  data_fine: string | null;
  checked_in_at: string;
  distanza_metri: number;
  numero_progressivo: number;
};

export type NewTappaInput = Omit<TappaVerificata, 'id' | 'numero_progressivo' | 'checked_in_at'> & {
  checked_in_at?: string;
};

export type SagraSeguitaLocal = {
  sagra_master_id: number;
  sagra_id: number;
  nome_sagra: string;
  citta: string | null;
  provincia: string | null;
  creato_il: string;
  stato_sync: 'local' | 'synced' | 'pending_add' | 'pending_remove';
};

export type FollowSagraInput = {
  sagra_master_id: number;
  sagra_id: number;
  nome_sagra: string;
  citta: string | null;
  provincia: string | null;
};

const DB_NAME = 'sagramanije_tappe.db';

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

async function initDb(): Promise<SQLite.SQLiteDatabase> {
  const db = await SQLite.openDatabaseAsync(DB_NAME);
  await db.execAsync(`
    PRAGMA journal_mode = WAL;

    CREATE TABLE IF NOT EXISTS tappe_verificate (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sagra_master_id INTEGER NOT NULL,
      sagra_id INTEGER NOT NULL,
      anno INTEGER NOT NULL,
      nome_sagra TEXT NOT NULL,
      citta TEXT,
      provincia TEXT,
      data_inizio TEXT,
      data_fine TEXT,
      checked_in_at TEXT NOT NULL,
      distanza_metri INTEGER NOT NULL,
      numero_progressivo INTEGER NOT NULL,
      UNIQUE(sagra_master_id, anno)
    );

    CREATE INDEX IF NOT EXISTS idx_tappe_master
      ON tappe_verificate (sagra_master_id);

    CREATE TABLE IF NOT EXISTS sagre_seguite (
      sagra_master_id INTEGER PRIMARY KEY,
      sagra_id INTEGER NOT NULL,
      nome_sagra TEXT NOT NULL,
      citta TEXT,
      provincia TEXT,
      creato_il TEXT NOT NULL,
      stato_sync TEXT NOT NULL DEFAULT 'local'
    );
  `);
  return db;
}

function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = initDb().catch((err) => {
      dbPromise = null;
      throw err;
    });
  }
  return dbPromise;
}

export const tappeDb = {
  async listTappe(): Promise<TappaVerificata[]> {
    const db = await getDb();
    return db.getAllAsync<TappaVerificata>(
      'SELECT * FROM tappe_verificate ORDER BY numero_progressivo DESC, id DESC',
    );
  },

  async hasTappaForEdition(masterId: number, anno: number): Promise<boolean> {
    const db = await getDb();
    const row = await db.getFirstAsync<{ ok: number }>(
      'SELECT 1 AS ok FROM tappe_verificate WHERE sagra_master_id = ? AND anno = ? LIMIT 1',
      [masterId, anno],
    );
    return Boolean(row);
  },

  async insertTappa(input: NewTappaInput): Promise<{ created: boolean; tappa: TappaVerificata }> {
    const db = await getDb();
    const checkedInAt = input.checked_in_at ?? new Date().toISOString();

    let result: { created: boolean; tappa: TappaVerificata } | null = null;
    await db.withExclusiveTransactionAsync(async (txn) => {
      const existing = await txn.getFirstAsync<TappaVerificata>(
        'SELECT * FROM tappe_verificate WHERE sagra_master_id = ? AND anno = ? LIMIT 1',
        [input.sagra_master_id, input.anno],
      );
      if (existing) {
        result = { created: false, tappa: existing };
        return;
      }

      const maxRow = await txn.getFirstAsync<{ max_num: number | null }>(
        'SELECT MAX(numero_progressivo) AS max_num FROM tappe_verificate',
      );
      const nextNum = (maxRow?.max_num ?? 0) + 1;

      const inserted = await txn.runAsync(
        `INSERT INTO tappe_verificate (
          sagra_master_id, sagra_id, anno, nome_sagra, citta, provincia,
          data_inizio, data_fine, checked_in_at, distanza_metri, numero_progressivo
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          input.sagra_master_id,
          input.sagra_id,
          input.anno,
          input.nome_sagra,
          input.citta,
          input.provincia,
          input.data_inizio,
          input.data_fine,
          checkedInAt,
          Math.round(input.distanza_metri),
          nextNum,
        ],
      );

      result = {
        created: true,
        tappa: {
          id: inserted.lastInsertRowId,
          sagra_master_id: input.sagra_master_id,
          sagra_id: input.sagra_id,
          anno: input.anno,
          nome_sagra: input.nome_sagra,
          citta: input.citta,
          provincia: input.provincia,
          data_inizio: input.data_inizio,
          data_fine: input.data_fine,
          checked_in_at: checkedInAt,
          distanza_metri: Math.round(input.distanza_metri),
          numero_progressivo: nextNum,
        },
      };
    });

    if (!result) {
      throw new Error('Impossibile registrare la tappa.');
    }
    return result;
  },

  async listSagreSeguite(): Promise<SagraSeguitaLocal[]> {
    const db = await getDb();
    return db.getAllAsync<SagraSeguitaLocal>(
      "SELECT * FROM sagre_seguite WHERE stato_sync <> 'pending_remove' ORDER BY creato_il DESC",
    );
  },

  async addSagraSeguita(input: FollowSagraInput): Promise<void> {
    const db = await getDb();
    const now = new Date().toISOString();
    await db.runAsync(
      `INSERT INTO sagre_seguite (
        sagra_master_id, sagra_id, nome_sagra, citta, provincia, creato_il, stato_sync
      ) VALUES (?, ?, ?, ?, ?, ?, 'pending_add')
      ON CONFLICT(sagra_master_id) DO UPDATE SET
        sagra_id = excluded.sagra_id,
        nome_sagra = excluded.nome_sagra,
        citta = excluded.citta,
        provincia = excluded.provincia,
        stato_sync = 'pending_add'`,
      [
        input.sagra_master_id,
        input.sagra_id,
        input.nome_sagra,
        input.citta,
        input.provincia,
        now,
      ],
    );
  },

  async removeSagraSeguita(masterId: number): Promise<void> {
    const db = await getDb();
    const existing = await db.getFirstAsync<{ stato_sync: string }>(
      'SELECT stato_sync FROM sagre_seguite WHERE sagra_master_id = ? LIMIT 1',
      [masterId],
    );
    if (!existing) return;
    if (existing.stato_sync === 'synced') {
      await db.runAsync(
        "UPDATE sagre_seguite SET stato_sync = 'pending_remove' WHERE sagra_master_id = ?",
        [masterId],
      );
      return;
    }
    await db.runAsync(
      'DELETE FROM sagre_seguite WHERE sagra_master_id = ?',
      [masterId],
    );
  },

  async hardDeleteSagraSeguita(masterId: number): Promise<void> {
    const db = await getDb();
    await db.runAsync(
      'DELETE FROM sagre_seguite WHERE sagra_master_id = ?',
      [masterId],
    );
  },

  async markSagraSyncStatus(
    masterId: number,
    stato: SagraSeguitaLocal['stato_sync'],
  ): Promise<void> {
    const db = await getDb();
    await db.runAsync(
      'UPDATE sagre_seguite SET stato_sync = ? WHERE sagra_master_id = ?',
      [stato, masterId],
    );
  },

  async listPendingSagreSync(): Promise<SagraSeguitaLocal[]> {
    const db = await getDb();
    return db.getAllAsync<SagraSeguitaLocal>(
      "SELECT * FROM sagre_seguite WHERE stato_sync <> 'synced'",
    );
  },
};
