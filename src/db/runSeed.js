import { initDatabase, closeDatabase } from '../config/db.js';
import { seedDatabase } from './seed.js';

async function run() {
  await initDatabase();
  seedDatabase();
  closeDatabase();
}

run().catch((err) => {
  console.error('[SEED ERROR]', err);
  process.exit(1);
});
