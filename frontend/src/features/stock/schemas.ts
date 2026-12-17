import { z } from 'zod'
import type { Product } from '@/types/product'

export const issueStockSchema = z
  .object({
    reason_code: z.enum(
      [
        'SALE',
        'DAMAGED_LOST',
        'RETURN_TO_SUPPLIER',
        'INTERNAL_USE',
      ],
      { error: 'Select a reason' },
    ),
    lines: z.array(
      z.object({
        product: z.custom<Product>(
          (value): value is Product =>
            typeof value === 'object'
            && value !== null
            && typeof (value as Product).id === 'number',
          'Select a product',
        ),
        quantity: z
          .number()
          .int('Quantity must be a whole number')
          .positive('Quantity must be greater than zero'),
      }),
    ).min(1, 'At least one line is required'),
  })
  .superRefine((values, context) => {
    const productIds = values.lines.map((line) => line.product.id)
    if (new Set(productIds).size !== productIds.length) {
      context.addIssue({
        code: 'custom',
        path: ['lines'],
        message: 'Duplicate products are not allowed',
      })
    }
  })

export type IssueStockFormValues = z.infer<typeof issueStockSchema>
