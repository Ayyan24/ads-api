import { z } from 'zod';

export const favoriteAdParamSchema = {
  params: z.object({
    adId: z.coerce.number().int().positive('Ad ID must be a positive integer'),
  }),
};

export const listFavoritesQuerySchema = {
  query: z.object({
    page: z.coerce.number().int().min(1).optional().default(1),
    limit: z.coerce.number().int().min(1).max(50).optional().default(10),
  }),
};
