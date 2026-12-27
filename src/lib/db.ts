import { Pool } from 'pg';

const globalForPool = globalThis as unknown as { bistroPool?: Pool };

export function db(): Pool {
  if (globalForPool.bistroPool) return globalForPool.bistroPool;

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error('DATABASE_URL is not set');

  const pool = new Pool({
    connectionString,
    max: 5,
    idleTimeoutMillis: 5_000,
    connectionTimeoutMillis: 8_000,
    query_timeout: 8_000,
  });
  // Without this, a dropped idle connection would crash the server.
  pool.on('error', (error) => console.error('database_idle_error', error.message));
  globalForPool.bistroPool = pool;
  return pool;
}
