import { z } from 'zod'

export const supplierSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(150),
  contact_person: z.string().max(100).optional(),
  phone: z.string().max(30).optional(),
  email: z.union([z.literal(''), z.string().email('Enter a valid email')]).optional(),
  address: z.string().max(255).optional(),
  is_active: z.boolean(),
  image: z.custom<File>((value) => value instanceof File).nullable().optional(),
  clear_image: z.boolean().optional(),
})

export type SupplierFormValues = z.infer<typeof supplierSchema>
