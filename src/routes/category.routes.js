import { Router } from 'express';
import {
  createCategory,
  createSubcategory,
  deleteCategory,
  deleteSubcategory,
  getCategory,
  listCategories,
  listSubcategories,
  updateCategory,
  updateSubcategory,
} from '../controllers/category.controller.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  categoryIdParamSchema,
  categoryIdSubParamSchema,
  categoryOrSlugParamSchema,
  createCategorySchema,
  createSubcategorySchema,
  deleteSubcategorySchema,
  updateCategorySchema,
  updateSubcategorySchema,
} from '../validators/category.validator.js';

const router = Router();

router.get('/', listCategories);
router.get('/:id', validate(categoryOrSlugParamSchema), getCategory);
router.post('/', authenticate, authorize('admin'), validate(createCategorySchema), createCategory);
router.put('/:id', authenticate, authorize('admin'), validate(updateCategorySchema), updateCategory);
router.delete(
  '/:id',
  authenticate,
  authorize('admin'),
  validate(categoryIdParamSchema),
  deleteCategory
);

router.get('/:categoryId/subcategories', validate(categoryIdSubParamSchema), listSubcategories);
router.post(
  '/:categoryId/subcategories',
  authenticate,
  authorize('admin'),
  validate(createSubcategorySchema),
  createSubcategory
);
router.put(
  '/:categoryId/subcategories/:subcategoryId',
  authenticate,
  authorize('admin'),
  validate(updateSubcategorySchema),
  updateSubcategory
);
router.delete(
  '/:categoryId/subcategories/:subcategoryId',
  authenticate,
  authorize('admin'),
  validate(deleteSubcategorySchema),
  deleteSubcategory
);

export default router;
