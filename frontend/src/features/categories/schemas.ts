import { z } from 'zod'

export const categorySchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(100),
  description: z.string().max(255).optional(),
  image: z.custom<File>((value) => value instanceof File).nullable().optional(),
  clear_image: z.boolean().optional(),
})

export type CategoryFormValues = z.infer<typeof categorySchema>
