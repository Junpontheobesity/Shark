import { describe, expect, it } from 'vitest'
import type { Product } from '@/types/product'
import { issueStockSchema } from './schemas'

const phone: Product = {
  id: 8,
  sku: 'PHONE-008',
  name: 'Smartphone 8',
  unit_cost: '199.00',
  quantity_on_hand: 12,
  is_active: true,
}

describe('issueStockSchema', () => {
  it('accepts a valid issue', () => {
    const result = issueStockSchema.safeParse({
      reason_code: 'INTERNAL_USE',
      lines: [{ product: phone, quantity: 2 }],
    })

    expect(result.success).toBe(true)
  })

  it('requires a reason and at least one line', () => {
    expect(issueStockSchema.safeParse({
      reason_code: '',
      lines: [],
    }).success).toBe(false)
  })

  it('rejects missing products and duplicate products', () => {
    expect(issueStockSchema.safeParse({
      reason_code: 'SALE',
      lines: [{ product: null, quantity: 2 }],
    }).success).toBe(false)

    expect(issueStockSchema.safeParse({
      reason_code: 'SALE',
      lines: [
        { product: phone, quantity: 2 },
        { product: phone, quantity: 1 },
      ],
    }).success).toBe(false)
  })

  it('rejects zero, negative, and fractional quantities', () => {
    for (const quantity of [0, -1, 1.5]) {
      expect(issueStockSchema.safeParse({
        reason_code: 'DAMAGED_LOST',
        lines: [{ product: phone, quantity }],
      }).success).toBe(false)
    }
  })
})
