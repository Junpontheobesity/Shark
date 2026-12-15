import { describe, expect, it } from 'vitest'
import { purchaseOrderSchema } from './schemas'

describe('purchaseOrderSchema', () => {
  it('accepts a valid draft purchase order', () => {
    const result = purchaseOrderSchema.safeParse({
      supplier: '8',
      order_date: '2026-12-15',
      expected_date: '2026-12-22',
      notes: 'December restock',
      lines: [
        { product: '12', quantity: 5, unitCost: '299.99' },
      ],
    })

    expect(result.success).toBe(true)
  })

  it('requires at least one line', () => {
    const result = purchaseOrderSchema.safeParse({
      supplier: '8',
      order_date: '',
      expected_date: '',
      notes: '',
      lines: [],
    })

    expect(result.success).toBe(false)
  })

  it('rejects duplicate products', () => {
    const result = purchaseOrderSchema.safeParse({
      supplier: '8',
      order_date: '',
      expected_date: '',
      notes: '',
      lines: [
        { product: '12', quantity: 5, unitCost: '10.00' },
        { product: '12', quantity: 2, unitCost: '11.00' },
      ],
    })

    expect(result.success).toBe(false)
  })

  it('rejects nonpositive quantities and negative costs', () => {
    const result = purchaseOrderSchema.safeParse({
      supplier: '8',
      order_date: '',
      expected_date: '',
      notes: '',
      lines: [
        { product: '12', quantity: 0, unitCost: '-1.00' },
      ],
    })

    expect(result.success).toBe(false)
  })

  it('rejects an expected date before the order date', () => {
    const result = purchaseOrderSchema.safeParse({
      supplier: '8',
      order_date: '2026-12-22',
      expected_date: '2026-12-15',
      notes: '',
      lines: [
        { product: '12', quantity: 1, unitCost: '10.00' },
      ],
    })

    expect(result.success).toBe(false)
  })
})
