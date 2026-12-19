import dotenv from 'dotenv';
import path from 'node:path';

dotenv.config();

const nodeEnv = process.env.NODE_ENV || 'development';
const isVercel = Boolean(process.env.VERCEL);

export const env = {
  nodeEnv,
  isProd: nodeEnv === 'production',
  isTest: nodeEnv === 'test',
  isVercel,
  port: Number(process.env.PORT) || 5000,
  jwtSecret: process.env.JWT_SECRET || 'dev-only-secret-change-in-production-classifieds-api',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  dbPath:
    process.env.DB_PATH === ':memory:'
      ? ':memory:'
      : process.env.DB_PATH
        ? path.resolve(process.cwd(), process.env.DB_PATH)
        : isVercel
          ? '/tmp/classifieds.db'
          : path.resolve(process.cwd(), './data/classifieds.db'),
  corsOrigin: process.env.CORS_ORIGIN || '*',
  rateLimitWindowMs: Number(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  rateLimitMax: Number(process.env.RATE_LIMIT_MAX) || 200,
  authRateLimitMax: Number(process.env.AUTH_RATE_LIMIT_MAX) || 30,
  autoSeed: process.env.AUTO_SEED !== 'false',
  seed: {
    adminName: process.env.ADMIN_NAME || 'Admin User',
    adminEmail: process.env.ADMIN_EMAIL || 'admin@classifieds.dev',
    adminPassword: process.env.ADMIN_PASSWORD || 'Admin@12345',
    demoUserName: process.env.DEMO_USER_NAME || 'Ayesha Khan',
    demoUserEmail: process.env.DEMO_USER_EMAIL || 'demo@classifieds.dev',
    demoUserPassword: process.env.DEMO_USER_PASSWORD || 'Demo@12345',
  },
};

export function validateEnv() {
  if (env.isProd && (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 24)) {
    console.warn(
      '[WARN] JWT_SECRET is missing or shorter than 24 characters in production. Set a strong JWT_SECRET environment variable!'
    );
  }
}
