import app from './app.js';
import { closeDatabase, initDatabase } from './config/db.js';
import { env, validateEnv } from './config/env.js';
import { seedDatabase } from './db/seed.js';

async function start() {
  validateEnv();
  await initDatabase();

  if (env.autoSeed) {
    seedDatabase();
  }

  const server = app.listen(env.port, () => {
    console.log(`Server listening on port ${env.port} (${env.nodeEnv})`);
  });

  const shutdown = (signal) => {
    console.log(`Got ${signal}, shutting down...`);
    server.close(() => {
      closeDatabase();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
