import { Router } from 'express';
import {
  changePassword,
  getMyAds,
  getMyProfile,
  getPublicProfile,
  getUserAds,
  updateMyProfile,
} from '../controllers/user.controller.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  changePasswordSchema,
  updateProfileSchema,
  userAdsQuerySchema,
  userIdParamSchema,
} from '../validators/user.validator.js';

const router = Router();

// keep /profile and /me before /:id so Express doesn't treat them as user IDs
router.get('/profile', authenticate, getMyProfile);
router.put('/profile', authenticate, validate(updateProfileSchema), updateMyProfile);
router.patch('/profile', authenticate, validate(updateProfileSchema), updateMyProfile);
router.put('/change-password', authenticate, validate(changePasswordSchema), changePassword);
router.get('/me/ads', authenticate, validate(userAdsQuerySchema), getMyAds);

router.get('/:id', validate(userIdParamSchema), getPublicProfile);
router.get(
  '/:id/ads',
  validate({ params: userIdParamSchema.params, query: userAdsQuerySchema.query }),
  getUserAds
);

export default router;
