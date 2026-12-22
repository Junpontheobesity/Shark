import { describe, expect, it } from 'vitest'
import type { Product } from '@/features/products/types'
import { issueStockSchema } from './schemas'

const phone: Product = {
  id: 8,
  sku: 'PHONE-008',
  name: 'Smartphone 8',
  unit_cost: '199.00',
  quantity_on_hand: 12,
  is_active: true,
  tracks_serial: 0,
}

const trackedPhone: Product = {
  id: 10,
  sku: 'PHONE-010',
  name: 'Tracked Smartphone',
  unit_cost: '299.00',
  quantity_on_hand: 12,
  is_active: true,
  tracks_serial: 1,
}

const trackedPhoneTwo: Product = {
  id: 11,
  sku: 'PHONE-011',
  name: 'Tracked Smartphone Two',
  unit_cost: '349.00',
  quantity_on_hand: 8,
  is_active: true,
  tracks_serial: 1,
}

const cable: Product = {
  id: 9,
  sku: 'CABLE-009',
  name: 'USB-C Cable',
  unit_cost: '8.50',
  quantity_on_hand: 40,
  is_active: true,
  tracks_serial: 0,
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

  it('requires exactly one serial per serialized unit', () => {
    expect(issueStockSchema.safeParse({
      reason_code: 'SALE',
      lines: [{ product: trackedPhone, quantity: 2, serials: ['PHONE-A'] }],
    }).success).toBe(false)

    expect(issueStockSchema.safeParse({
      reason_code: 'SALE',
      lines: [{
        product: trackedPhone,
        quantity: 2,
        serials: ['PHONE-A', 'PHONE-B'],
      }],
    }).success).toBe(true)
  })

  it('rejects duplicate serials across issue lines', () => {
    expect(issueStockSchema.safeParse({
      reason_code: 'INTERNAL_USE',
      lines: [
        { product: trackedPhone, quantity: 1, serials: ['PHONE-A'] },
        { product: trackedPhoneTwo, quantity: 1, serials: ['PHONE-A'] },
      ],
    }).success).toBe(false)
  })

  it('rejects serials on quantity-only products', () => {
    expect(issueStockSchema.safeParse({
      reason_code: 'SALE',
      lines: [{ product: cable, quantity: 1, serials: ['CABLE-A'] }],
    }).success).toBe(false)
  })
})
