import { z } from 'zod'
import type { Product } from '@/features/products/types'

const ISSUE_REASON_CODES = [
  'SALE',
  'DAMAGED_LOST',
  'RETURN_TO_SUPPLIER',
  'INTERNAL_USE',
] as const

type IssueReasonCode = (typeof ISSUE_REASON_CODES)[number]

function isProduct(value: unknown): value is Product {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as Product).id === 'number'
  )
}

export const issueStockSchema = z
  .object({
    reason_code: z
      .string()
      .refine(
        (value): value is IssueReasonCode =>
          ISSUE_REASON_CODES.includes(value as IssueReasonCode),
        'Select a reason',
      ),
    lines: z.array(
      z.object({
        product: z
          .custom<Product | null>()
          .refine(isProduct, 'Select a product'),
        quantity: z
          .number()
          .int('Quantity must be a whole number')
          .positive('Quantity must be greater than zero'),
        serials: z.array(z.string()).optional(),
      }),
    ).min(1, 'At least one line is required'),
  })
  .superRefine((values, context) => {
    const validLines = values.lines.filter(
      (line): line is typeof line & { product: Product } =>
        isProduct(line.product),
    )
    const productIds = validLines.map((line) => line.product.id)
    if (new Set(productIds).size !== productIds.length) {
      context.addIssue({
        code: 'custom',
        path: ['lines'],
        message: 'Duplicate products are not allowed',
      })
    }

    const allSerials: string[] = []
    values.lines.forEach((line, index) => {
      if (!isProduct(line.product)) return
      const normalizedSerials = (line.serials ?? [])
        .map((serial) => serial.trim().toUpperCase())
        .filter(Boolean)

      if (line.product.tracks_serial === 1) {
        if (normalizedSerials.length !== line.quantity) {
          context.addIssue({
            code: 'custom',
            path: ['lines', index, 'serials'],
            message: `Enter exactly ${line.quantity} serial numbers`,
          })
        }
      } else if (normalizedSerials.length > 0) {
        context.addIssue({
          code: 'custom',
          path: ['lines', index, 'serials'],
          message: 'Serial numbers are not allowed for this product',
        })
      }

      allSerials.push(...normalizedSerials)
    })

    if (new Set(allSerials).size !== allSerials.length) {
      context.addIssue({
        code: 'custom',
        path: ['lines'],
        message: 'Duplicate serial numbers are not allowed',
      })
    }
  })

export type IssueStockFormInput = z.input<typeof issueStockSchema>
export type IssueStockFormValues = z.infer<typeof issueStockSchema>

export const adjustStockSchema = z
  .object({
    note: z
      .string()
      .trim()
      .min(1, 'Enter a reason or note for this adjustment')
      .max(500, 'Note must be 500 characters or fewer'),
    lines: z
      .array(
        z.object({
          product: z.custom<Product>(
            (value): value is Product =>
              typeof value === 'object' &&
              value !== null &&
              typeof (value as Product).id === 'number',
            'Select a product',
          ),
          counted_quantity: z
            .number({ error: 'Enter a counted quantity' })
            .int('Counted quantity must be a whole number')
            .min(0, 'Counted quantity cannot be negative'),
          serials: z.array(z.string()).optional(),
        }),
      )
      .min(1, 'At least one line is required'),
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

    const allSerials: string[] = []
    values.lines.forEach((line, index) => {
      const delta = line.counted_quantity - line.product.quantity_on_hand
      if (delta === 0) {
        context.addIssue({
          code: 'custom',
          path: ['lines', index, 'counted_quantity'],
          message: 'Counted quantity matches current stock; no adjustment needed',
        })
        return
      }

      const normalizedSerials = (line.serials ?? [])
        .map((serial) => serial.trim().toUpperCase())
        .filter(Boolean)

      if (line.product.tracks_serial === 1) {
        const expected = Math.abs(delta)
        if (normalizedSerials.length !== expected) {
          context.addIssue({
            code: 'custom',
            path: ['lines', index, 'serials'],
            message: `Enter exactly ${expected} serial ${expected === 1 ? 'number' : 'numbers'}`,
          })
        }
      } else if (normalizedSerials.length > 0) {
        context.addIssue({
          code: 'custom',
          path: ['lines', index, 'serials'],
          message: 'Serial numbers are not allowed for this product',
        })
      }

      allSerials.push(...normalizedSerials)
    })

    if (new Set(allSerials).size !== allSerials.length) {
      context.addIssue({
        code: 'custom',
        path: ['lines'],
        message: 'Duplicate serial numbers are not allowed',
      })
    }
  })

export type AdjustStockFormValues = z.infer<typeof adjustStockSchema>
