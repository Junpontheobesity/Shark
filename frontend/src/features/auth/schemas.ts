import { z } from 'zod'

export const loginSchema = z.object({
  username: z
    .string()
    .trim()
    .min(1, 'Username is required.')
    .max(150, 'Username must be 150 characters or fewer.'),
  password: z.string().min(1, 'Password is required.'),
})

export type LoginFormValues = z.infer<typeof loginSchema>

export const changePasswordSchema = z
  .object({
    old_password: z.string().min(1, 'Current password is required.'),
    new_password: z
      .string()
      .min(10, 'New password must be at least 10 characters.'),
    confirm_password: z.string().min(1, 'Confirm your new password.'),
  })
  .refine((values) => values.new_password === values.confirm_password, {
    path: ['confirm_password'],
    message: 'Passwords do not match.',
  })
  .refine((values) => values.new_password !== values.old_password, {
    path: ['new_password'],
    message: 'New password must differ from current password.',
  })

export type ChangePasswordFormValues = z.infer<typeof changePasswordSchema>
