import { Router } from 'express';
import { getDatabaseInfo } from '../config/db.js';
import authRoutes from './auth.routes.js';
import userRoutes from './user.routes.js';
import categoryRoutes from './category.routes.js';
import adRoutes from './ad.routes.js';
import favoriteRoutes from './favorite.routes.js';

const router = Router();

router.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Classified Ads API is healthy',
    data: {
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.floor(process.uptime()),
      database: getDatabaseInfo(),
    },
  });
});

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/categories', categoryRoutes);
router.use('/ads', adRoutes);
router.use('/favorites', favoriteRoutes);

export default router;
