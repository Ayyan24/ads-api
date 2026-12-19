import app from '../src/app.js';
import { initDatabase } from '../src/config/db.js';
import { env, validateEnv } from '../src/config/env.js';
import { seedDatabase } from '../src/db/seed.js';

let initPromise = null;

async function ensureReady() {
  if (!initPromise) {
    initPromise = (async () => {
      validateEnv();
      await initDatabase();
      if (env.autoSeed) {
        seedDatabase({ quiet: true });
      }
    })().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  return initPromise;
}

export default async function handler(req, res) {
  await ensureReady();
  return app(req, res);
}
