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

export function createReceiveSchema(
  outstandingQuantities: number[],
  serializedLines: Array<boolean | undefined>,
) {
  return z
    .object({
      lines: z.array(
        z.object({
          quantity: z.string(),
          serials: z.array(z.string()).optional(),
        }),
      ),
    })
    .superRefine((values, context) => {
      let positiveQuantityCount = 0

      values.lines.forEach((line, index) => {
        if (line.quantity.trim() === '') return

        const quantity = Number(line.quantity)
        if (!Number.isInteger(quantity) || quantity < 0) {
          context.addIssue({
            code: 'custom',
            path: ['lines', index, 'quantity'],
            message: 'Quantity must be a whole number of zero or more',
          })
          return
        }

        const outstanding = outstandingQuantities[index] ?? 0
        if (quantity > outstanding) {
          context.addIssue({
            code: 'custom',
            path: ['lines', index, 'quantity'],
            message: `Cannot exceed ${outstanding} outstanding units`,
          })
          return
        }

        if (quantity > 0) positiveQuantityCount += 1

        const tracksSerial = serializedLines[index]
        if (tracksSerial === undefined) {
          context.addIssue({
            code: 'custom',
            path: ['lines', index, 'serials'],
            message: 'Product details must load before receiving',
          })
          return
        }

        if (tracksSerial) {
          const serialCount = (line.serials ?? [])
            .map((serial) => serial.trim())
            .filter(Boolean).length
          if (serialCount !== quantity) {
            context.addIssue({
              code: 'custom',
              path: ['lines', index, 'serials'],
              message: `Enter exactly ${quantity} serial numbers`,
            })
          }
        }
      })

      if (positiveQuantityCount === 0) {
        context.addIssue({
          code: 'custom',
          path: ['lines'],
          message: 'Enter a quantity for at least one line',
        })
      }
    })
}
