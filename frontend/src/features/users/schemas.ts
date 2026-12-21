import { z } from 'zod'

export const createUserSchema = z
  .object({
    username: z
      .string()
      .trim()
      .min(1, 'Username is required')
      .max(150, 'Username must be 150 characters or fewer'),
    full_name: z
      .string()
      .trim()
      .min(1, 'Full name is required')
      .max(150, 'Full name must be 150 characters or fewer'),
    email: z
      .union([z.literal(''), z.string().email('Enter a valid email')])
      .optional(),
    password: z
      .string()
      .min(10, 'Password must be at least 10 characters'),
    confirmPassword: z.string().min(1, 'Confirm password is required'),
    role: z.enum(['ADMIN', 'STOREKEEPER']),
    is_active: z.boolean(),
  })
  .refine((values) => values.password === values.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  })

export type CreateUserFormValues = z.infer<typeof createUserSchema>

export const updateUserSchema = z.object({
  full_name: z
    .string()
    .trim()
    .min(1, 'Full name is required')
    .max(150, 'Full name must be 150 characters or fewer'),
  email: z
    .union([z.literal(''), z.string().email('Enter a valid email')])
    .optional(),
  role: z.enum(['ADMIN', 'STOREKEEPER']),
})

export type UpdateUserFormValues = z.infer<typeof updateUserSchema>
