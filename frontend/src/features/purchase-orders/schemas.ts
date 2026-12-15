import { z } from 'zod'

export const purchaseOrderSchema = z
  .object({
    supplier: z.string().min(1, 'Select a supplier'),
    order_date: z.string(),
    expected_date: z.string(),
    notes: z.string(),
    lines: z
      .array(
        z.object({
          product: z.string().min(1, 'Select a product'),
          quantity: z
            .number()
            .int('Quantity must be a whole number')
            .positive('Quantity must be greater than zero'),
          unitCost: z
            .string()
            .refine(
              (value) => value !== '' && Number(value) >= 0,
              'Unit cost cannot be negative',
            ),
        }),
      )
      .min(1, 'At least one line is required'),
  })
  .superRefine((values, context) => {
    const productIds = values.lines
      .map((line) => line.product)
      .filter((product) => product !== '')
    if (new Set(productIds).size !== productIds.length) {
      context.addIssue({
        code: 'custom',
        path: ['lines'],
        message: 'Duplicate products are not allowed',
      })
    }

    if (
      values.order_date &&
      values.expected_date &&
      values.expected_date < values.order_date
    ) {
      context.addIssue({
        code: 'custom',
        path: ['expected_date'],
        message: 'Expected date cannot be before order date',
      })
    }
  })

export type PurchaseOrderFormValues = z.infer<typeof purchaseOrderSchema>
