import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { generalLimiter } from './middleware/rateLimiter.js';
import apiRouter from './routes/index.js';

const app = express();

// needed behind Render/Railway proxy for accurate rate-limit IPs
app.set('trust proxy', 1);

app.use(helmet());

const allowedOrigins =
  env.corsOrigin === '*'
    ? '*'
    : env.corsOrigin.split(',').map((o) => o.trim());

app.use(
  cors({
    origin: allowedOrigins,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

if (!env.isTest) {
  app.use(morgan(env.isProd ? 'combined' : 'dev'));
}

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use('/api', generalLimiter);

app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Classified Ads API is running',
    data: {
      name: 'classified-ads-api',
      version: '1.0.0',
      health: '/api/health',
      endpoints: {
        auth: '/api/auth',
        users: '/api/users',
        categories: '/api/categories',
        ads: '/api/ads',
        search: '/api/ads/search',
        favorites: '/api/favorites',
      },
    },
  });
});

app.use('/api', apiRouter);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
