import { z } from 'zod';

export const registerSchema = {
  body: z.object({
    name: z
      .string({ required_error: 'Name is required' })
      .trim()
      .min(2, 'Name must be at least 2 characters')
      .max(80, 'Name must not exceed 80 characters'),
    email: z
      .string({ required_error: 'Email is required' })
      .trim()
      .toLowerCase()
      .email('Please provide a valid email address')
      .max(120, 'Email must not exceed 120 characters'),
    password: z
      .string({ required_error: 'Password is required' })
      .min(6, 'Password must be at least 6 characters')
      .max(100, 'Password must not exceed 100 characters'),
    phone: z.string().trim().max(25, 'Phone must not exceed 25 characters').optional().default(''),
    location: z
      .string()
      .trim()
      .max(100, 'Location must not exceed 100 characters')
      .optional()
      .default(''),
    bio: z.string().trim().max(500, 'Bio must not exceed 500 characters').optional().default(''),
  }),
};

export const loginSchema = {
  body: z.object({
    email: z
      .string({ required_error: 'Email is required' })
      .trim()
      .toLowerCase()
      .email('Please provide a valid email address'),
    password: z.string({ required_error: 'Password is required' }).min(1, 'Password is required'),
  }),
};
