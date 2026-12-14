import mysql, { type Pool, type PoolConnection } from 'mysql2/promise';
import { config } from '../config.js';

let pool: Pool | undefined;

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
