import { z } from 'zod'

export const productSchema = z.object({
  sku: z.string().trim().min(1, 'SKU is required').max(50),
  name: z.string().trim().min(1, 'Name is required').max(200),
  category: z.string().min(1, 'Select a category'),
  description: z.string().max(1000).optional(),
  unit_cost: z
    .string()
    .trim()
    .refine((value) => value !== '' && Number.isFinite(Number(value)), {
      message: 'Unit cost is required',
    })
    .refine((value) => Number(value) >= 0, {
      message: 'Unit cost must be non-negative',
    }),
  selling_price: z
    .string()
    .trim()
    .refine((value) => value !== '' && Number.isFinite(Number(value)), {
      message: 'Selling price is required',
    })
    .refine((value) => Number(value) >= 0, {
      message: 'Selling price must be non-negative',
    }),
  reorder_level: z
    .number()
    .int()
    .nonnegative('Reorder level must be non-negative'),
  tracks_serial: z.boolean(),
  is_active: z.boolean(),
  image: z.custom<File>((value) => value instanceof File).nullable().optional(),
  clear_image: z.boolean().optional(),
})

export type ProductFormValues = z.infer<typeof productSchema>
