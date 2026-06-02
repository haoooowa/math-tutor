import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { getEnv } from './env.js';
import * as schema from '../db/schema/index.js';

let _db: ReturnType<typeof drizzle<typeof schema>>;
let _client: ReturnType<typeof postgres>;

export function getDb() {
  if (_db) return _db;
  const env = getEnv();
  _client = postgres(env.DATABASE_URL, {
    max: env.NODE_ENV === 'production' ? 20 : 5,
    idle_timeout: 30,
  });
  _db = drizzle(_client, { schema });
  return _db;
}

export async function closeDb() {
  if (_client) {
    await _client.end();
    _client = undefined!;
    _db = undefined!;
  }
}
