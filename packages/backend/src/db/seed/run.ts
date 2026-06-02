import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from '../schema/index.js';
import { seedKnowledgePoints } from './knowledge-points.js';

async function main() {
  const databaseUrl = process.env.DATABASE_URL || 'postgres://postgres:postgres@localhost:5432/math_tutor';
  const client = postgres(databaseUrl);
  const db = drizzle(client, { schema });

  console.log('🌱 Seeding database...');

  await seedKnowledgePoints(db);
  // More seed functions will be added in later phases

  await client.end();
  console.log('✅ Seeding complete!');
}

main().catch((err) => {
  console.error('❌ Seed failed:', err);
  process.exit(1);
});
