import { Router } from 'express';
import {
  createAd,
  deleteAd,
  getAdById,
  listAds,
  updateAd,
  updateAdStatus,
} from '../controllers/ad.controller.js';
import { authenticate, optionalAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  adIdParamSchema,
  createAdSchema,
  listAdsQuerySchema,
  updateAdSchema,
  updateAdStatusSchema,
} from '../validators/ad.validator.js';

const router = Router();

router.get('/', optionalAuth, validate(listAdsQuerySchema), listAds);
router.get('/search', optionalAuth, validate(listAdsQuerySchema), listAds);
router.get('/:id', optionalAuth, validate(adIdParamSchema), getAdById);

router.post('/', authenticate, validate(createAdSchema), createAd);
router.put('/:id', authenticate, validate(updateAdSchema), updateAd);
router.patch('/:id/status', authenticate, validate(updateAdStatusSchema), updateAdStatus);
router.delete('/:id', authenticate, validate(adIdParamSchema), deleteAd);

export default router;
