import mysql, { type Pool, type PoolConnection } from 'mysql2/promise';
import { config } from '../config.js';

let pool: Pool | undefined;

type CallbackConnection = { query(sql: string, cb: (err: Error | null) => void): void };

/** One shared connection pool. The server stays stateless, so many copies can share one MySQL. */
export function db(): Pool {
  if (!pool) {
    pool = mysql.createPool({
      uri: config.databaseUrl,
      connectionLimit: 10,
      dateStrings: false,
      // DECIMAL columns (latitude, longitude, income) arrive as numbers, not strings.
      decimalNumbers: true,
      timezone: 'Z',
      multipleStatements: false,
    });
    // Every connection works in UTC and refuses bad values, whatever the database's own settings say.
    // Without this, a database on a laptop set to local time (XAMPP, for example) stamps server_updated_at
    // hours ahead of the clock that pulls compare against, and a non-strict database quietly turns an
    // unknown status into '' instead of refusing it.
    // mysql2 hands this event the callback-style connection, whatever its promise typings say.
    pool.on('connection', (conn) => {
      (conn as unknown as CallbackConnection).query(
        `SET SESSION time_zone = '+00:00', sql_mode = IF(@@SESSION.sql_mode = '', 'STRICT_ALL_TABLES', CONCAT(@@SESSION.sql_mode, ',STRICT_ALL_TABLES'))`,
        (err: Error | null) => {
          if (err) console.error('Could not set the database session to UTC and strict mode', err);
        },
      );
    });
  }
  return pool;
}

export async function closeDb(): Promise<void> {
  await pool?.end();
  pool = undefined;
}

export async function withTransaction<T>(fn: (conn: PoolConnection) => Promise<T>): Promise<T> {
  const conn = await db().getConnection();
  try {
    await conn.beginTransaction();
    const result = await fn(conn);
    await conn.commit();
    return result;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}
