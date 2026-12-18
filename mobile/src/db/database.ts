import * as SQLite from 'expo-sqlite';
import { MIGRATIONS } from './schema';

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

async function migrate(db: SQLite.SQLiteDatabase): Promise<void> {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  let version = row?.user_version ?? 0;
  while (version < MIGRATIONS.length) {
    const next = version + 1;
    if (version === 0) {
      // v1 sets journal_mode, which SQLite does not allow inside a transaction.
      await db.execAsync(MIGRATIONS[version]);
      await db.execAsync(`PRAGMA user_version = ${next}`);
    } else {
      // All-or-nothing, so a half-applied ALTER TABLE never leaves the phone stuck.
      await db.withTransactionAsync(async () => {
        await db.execAsync(MIGRATIONS[version]);
        await db.execAsync(`PRAGMA user_version = ${next}`);
      });
    }
    version = next;
  }
}

/** One shared database connection for screens and the sync engine. */
export function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await SQLite.openDatabaseAsync('safevoice.db');
      await migrate(db);
      return db;
    })();
  }
  return dbPromise;
}

/** Wipe local data (used on sign-out of a different user). Keeps the schema. */
export async function clearLocalData(): Promise<void> {
  const db = await getDb();
  await db.execAsync(`
    DELETE FROM outbox; DELETE FROM media; DELETE FROM recordings; DELETE FROM consents; DELETE FROM visit_notes;
    DELETE FROM visits; DELETE FROM family_members; DELETE FROM clients; DELETE FROM staff; DELETE FROM meta;
    DELETE FROM reports; DELETE FROM report_reviews; DELETE FROM donations; DELETE FROM donors; DELETE FROM volunteers;
    DELETE FROM events; DELETE FROM event_staff; DELETE FROM event_volunteers;
  `);
}
