import { Router } from 'express';
import {
  addFavorite,
  checkFavorite,
  getFavorites,
  removeFavorite,
} from '../controllers/favorite.controller.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  favoriteAdParamSchema,
  listFavoritesQuerySchema,
} from '../validators/favorite.validator.js';

const router = Router();

router.use(authenticate);

router.get('/', validate(listFavoritesQuerySchema), getFavorites);
router.get('/:adId/check', validate(favoriteAdParamSchema), checkFavorite);
router.post('/:adId', validate(favoriteAdParamSchema), addFavorite);
router.delete('/:adId', validate(favoriteAdParamSchema), removeFavorite);

export default router;
