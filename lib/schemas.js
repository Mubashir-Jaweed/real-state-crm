import { z } from 'zod';
import { fail } from '@/lib/api-utils';

export const objectIdString = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid id');

export const createUserSchema = z.object({
  firstName: z.string().trim().min(1, 'First name is required'),
  lastName: z.string().trim().optional().default(''),
  email: z.string().trim().toLowerCase().email('Valid email is required'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  phone: z.string().trim().optional().default(''),
  phoneExt: z.string().trim().optional(),
  designation: z.string().trim().optional(),
  team: z.string().trim().optional(),
  role: objectIdString,
  status: z.enum(['Active', 'Disabled']).optional().default('Active')
});

export const updateUserSchema = z
  .object({
    firstName: z.string().trim().min(1),
    lastName: z.string().trim(),
    email: z.string().trim().toLowerCase().email(),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    phone: z.string().trim(),
    phoneExt: z.string().trim(),
    designation: z.string().trim(),
    team: z.string().trim(),
    role: objectIdString,
    status: z.enum(['Active', 'Disabled'])
  })
  .partial()
  .strict();

export function zodFail(error) {
  const errors = error.issues.map((i) => ({ path: i.path.join('.'), message: i.message }));
  return fail(errors[0]?.message || 'Validation failed.', 400, { errors });
}
