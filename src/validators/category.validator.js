import { z } from 'zod';

export const createCategorySchema = {
  body: z.object({
    name: z
      .string({ required_error: 'Category name is required' })
      .trim()
      .min(2, 'Category name must be at least 2 characters')
      .max(60, 'Category name must not exceed 60 characters'),
    description: z
      .string()
      .trim()
      .max(300, 'Description must not exceed 300 characters')
      .optional()
      .default(''),
    icon: z.string().trim().max(50, 'Icon must not exceed 50 characters').optional().default(''),
  }),
};

export const updateCategorySchema = {
  params: z.object({
    id: z.coerce.number().int().positive('Category ID must be a positive integer'),
  }),
  body: z
    .object({
      name: z
        .string()
        .trim()
        .min(2, 'Category name must be at least 2 characters')
        .max(60, 'Category name must not exceed 60 characters')
        .optional(),
      description: z.string().trim().max(300, 'Description must not exceed 300 characters').optional(),
      icon: z.string().trim().max(50, 'Icon must not exceed 50 characters').optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: 'Provide at least one field to update',
    }),
};

export const categoryIdParamSchema = {
  params: z.object({
    id: z.coerce.number().int().positive('Category ID must be a positive integer'),
  }),
};

export const categoryOrSlugParamSchema = {
  params: z.object({
    id: z.string().trim().min(1, 'Category identifier is required'),
  }),
};

export const categoryIdSubParamSchema = {
  params: z.object({
    categoryId: z.coerce.number().int().positive('Category ID must be a positive integer'),
  }),
};

export const createSubcategorySchema = {
  params: z.object({
    categoryId: z.coerce.number().int().positive('Category ID must be a positive integer'),
  }),
  body: z.object({
    name: z
      .string({ required_error: 'Subcategory name is required' })
      .trim()
      .min(2, 'Subcategory name must be at least 2 characters')
      .max(60, 'Subcategory name must not exceed 60 characters'),
    description: z
      .string()
      .trim()
      .max(300, 'Description must not exceed 300 characters')
      .optional()
      .default(''),
  }),
};

export const updateSubcategorySchema = {
  params: z.object({
    categoryId: z.coerce.number().int().positive('Category ID must be a positive integer'),
    subcategoryId: z.coerce.number().int().positive('Subcategory ID must be a positive integer'),
  }),
  body: z
    .object({
      name: z
        .string()
        .trim()
        .min(2, 'Subcategory name must be at least 2 characters')
        .max(60, 'Subcategory name must not exceed 60 characters')
        .optional(),
      description: z.string().trim().max(300, 'Description must not exceed 300 characters').optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: 'Provide at least one field to update',
    }),
};

export const deleteSubcategorySchema = {
  params: z.object({
    categoryId: z.coerce.number().int().positive('Category ID must be a positive integer'),
    subcategoryId: z.coerce.number().int().positive('Subcategory ID must be a positive integer'),
  }),
};
