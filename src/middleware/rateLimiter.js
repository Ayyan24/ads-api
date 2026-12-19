import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';

export const generalLimiter = rateLimit({
  windowMs: env.rateLimitWindowMs,
  max: env.isTest ? 10000 : env.rateLimitMax,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many requests, please try again later.',
    error: { code: 'RATE_LIMITED' },
  },
});

export const authLimiter = rateLimit({
  windowMs: env.rateLimitWindowMs,
  max: env.isTest ? 10000 : env.authRateLimitMax,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many authentication attempts, please try again later.',
    error: { code: 'AUTH_RATE_LIMITED' },
  },
});
