import { z } from 'zod';

const optionalUrl = z
  .string()
  .trim()
  .refine(
    (val) => val === '' || /^https?:\/\/.+/i.test(val),
    'Avatar URL must be a valid http(s) URL'
  );

export const updateProfileSchema = {
  body: z
    .object({
      name: z
        .string()
        .trim()
        .min(2, 'Name must be at least 2 characters')
        .max(80, 'Name must not exceed 80 characters')
        .optional(),
      phone: z.string().trim().max(25, 'Phone must not exceed 25 characters').optional(),
      location: z.string().trim().max(100, 'Location must not exceed 100 characters').optional(),
      bio: z.string().trim().max(500, 'Bio must not exceed 500 characters').optional(),
      avatarUrl: optionalUrl.optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: 'Provide at least one field to update',
    }),
};

export const changePasswordSchema = {
  body: z
    .object({
      currentPassword: z
        .string({ required_error: 'Current password is required' })
        .min(1, 'Current password is required'),
      newPassword: z
        .string({ required_error: 'New password is required' })
        .min(6, 'New password must be at least 6 characters')
        .max(100, 'New password must not exceed 100 characters'),
    })
    .refine((data) => data.currentPassword !== data.newPassword, {
      message: 'New password must be different from current password',
      path: ['newPassword'],
    }),
};

export const userIdParamSchema = {
  params: z.object({
    id: z.coerce.number().int().positive('User ID must be a positive integer'),
  }),
};

export const userAdsQuerySchema = {
  query: z.object({
    page: z.coerce.number().int().min(1).optional().default(1),
    limit: z.coerce.number().int().min(1).max(50).optional().default(10),
    status: z.enum(['active', 'sold', 'inactive']).optional(),
  }),
};
