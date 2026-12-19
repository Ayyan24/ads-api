import { z } from 'zod';

const imageUrlSchema = z
  .string()
  .trim()
  .url('Each image must be a valid URL')
  .refine((url) => /^https?:\/\//i.test(url), 'Image URL must use http or https');

export const adIdParamSchema = {
  params: z.object({
    id: z.coerce.number().int().positive('Ad ID must be a positive integer'),
  }),
};

export const createAdSchema = {
  body: z.object({
    title: z
      .string({ required_error: 'Title is required' })
      .trim()
      .min(3, 'Title must be at least 3 characters')
      .max(120, 'Title must not exceed 120 characters'),
    description: z
      .string({ required_error: 'Description is required' })
      .trim()
      .min(10, 'Description must be at least 10 characters')
      .max(3000, 'Description must not exceed 3000 characters'),
    price: z.coerce
      .number({ required_error: 'Price is required', invalid_type_error: 'Price must be a number' })
      .min(0, 'Price must be a non-negative number')
      .max(1000000000, 'Price exceeds maximum allowed value'),
    currency: z
      .string()
      .trim()
      .toUpperCase()
      .min(3, 'Currency code must be 3 letters')
      .max(5, 'Currency code must not exceed 5 characters')
      .optional()
      .default('PKR'),
    condition: z.enum(['new', 'like_new', 'used', 'refurbished']).optional().default('used'),
    location: z
      .string({ required_error: 'Location is required' })
      .trim()
      .min(2, 'Location must be at least 2 characters')
      .max(100, 'Location must not exceed 100 characters'),
    contactPhone: z
      .string()
      .trim()
      .max(25, 'Contact phone must not exceed 25 characters')
      .optional()
      .default(''),
    images: z
      .array(imageUrlSchema)
      .max(8, 'Maximum 8 images are allowed per ad')
      .optional()
      .default([]),
    categoryId: z.coerce
      .number({ required_error: 'Category ID is required' })
      .int()
      .positive('Category ID must be a positive integer'),
    subcategoryId: z.coerce
      .number()
      .int()
      .positive('Subcategory ID must be a positive integer')
      .nullable()
      .optional()
      .default(null),
  }),
};

export const updateAdSchema = {
  params: adIdParamSchema.params,
  body: z
    .object({
      title: z
        .string()
        .trim()
        .min(3, 'Title must be at least 3 characters')
        .max(120, 'Title must not exceed 120 characters')
        .optional(),
      description: z
        .string()
        .trim()
        .min(10, 'Description must be at least 10 characters')
        .max(3000, 'Description must not exceed 3000 characters')
        .optional(),
      price: z.coerce
        .number({ invalid_type_error: 'Price must be a number' })
        .min(0, 'Price must be a non-negative number')
        .max(1000000000, 'Price exceeds maximum allowed value')
        .optional(),
      currency: z.string().trim().toUpperCase().min(3).max(5).optional(),
      condition: z.enum(['new', 'like_new', 'used', 'refurbished']).optional(),
      location: z
        .string()
        .trim()
        .min(2, 'Location must be at least 2 characters')
        .max(100, 'Location must not exceed 100 characters')
        .optional(),
      contactPhone: z.string().trim().max(25).optional(),
      images: z.array(imageUrlSchema).max(8, 'Maximum 8 images are allowed per ad').optional(),
      categoryId: z.coerce.number().int().positive().optional(),
      subcategoryId: z.coerce.number().int().positive().nullable().optional(),
      status: z.enum(['active', 'sold', 'inactive']).optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: 'Provide at least one field to update',
    }),
};

export const updateAdStatusSchema = {
  params: adIdParamSchema.params,
  body: z.object({
    status: z.enum(['active', 'sold', 'inactive'], {
      required_error: 'Status is required',
      invalid_type_error: 'Status must be one of: active, sold, inactive',
    }),
  }),
};

export const listAdsQuerySchema = {
  query: z
    .object({
      q: z.string().trim().max(120).optional(),
      category: z.string().trim().max(80).optional(),
      subcategory: z.string().trim().max(100).optional(),
      minPrice: z.coerce.number().min(0, 'minPrice must be >= 0').optional(),
      maxPrice: z.coerce.number().min(0, 'maxPrice must be >= 0').optional(),
      location: z.string().trim().max(100).optional(),
      condition: z.enum(['new', 'like_new', 'used', 'refurbished']).optional(),
      status: z.enum(['active', 'sold', 'inactive']).optional().default('active'),
      sort: z
        .enum(['newest', 'oldest', 'price_asc', 'price_desc', 'popular'])
        .optional()
        .default('newest'),
      page: z.coerce.number().int().min(1).optional().default(1),
      limit: z.coerce.number().int().min(1).max(50).optional().default(10),
    })
    .refine(
      (q) => q.minPrice === undefined || q.maxPrice === undefined || q.minPrice <= q.maxPrice,
      {
        message: 'minPrice cannot be greater than maxPrice',
        path: ['minPrice'],
      }
    ),
};
