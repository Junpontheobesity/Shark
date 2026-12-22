import { describe, expect, it } from 'vitest'
import type { Product } from '@/features/products/types'
import {
  formatAdjustConfirmDescription,
  formatIssueConfirmDescription,
} from './utils'

const mouse: Product = {
  id: 1,
  sku: 'MOU-001',
  name: 'Wireless Mouse',
  unit_cost: '15.00',
  quantity_on_hand: 10,
  is_active: true,
  tracks_serial: 0,
}

const laptop: Product = {
  id: 2,
  sku: 'LAP-002',
  name: 'Laptop Pro',
  unit_cost: '900.00',
  quantity_on_hand: 3,
  is_active: true,
  tracks_serial: 1,
}

describe('stock confirm description formatters', () => {
  it('formats issue summary with singular/plural units, reason, and serials', () => {
    expect(
      formatIssueConfirmDescription('INTERNAL_USE', [{ product: 1, quantity: 1 }]),
    ).toBe(
      'Issue 1 line (1 unit) for Internal use? Stock levels will be reduced and a permanent ledger entry will be posted.',
    )

    expect(
      formatIssueConfirmDescription('SALE', [
        { product: 1, quantity: 2 },
        { product: 2, quantity: 1, serials: ['SN-1'] },
      ]),
    ).toBe(
      'Issue 2 lines (3 units, 1 serial number) for Sale? Stock levels will be reduced and a permanent ledger entry will be posted.',
    )
  })

  it('formats adjustment summary with signed deltas and serials', () => {
    expect(
      formatAdjustConfirmDescription([{ product: mouse, counted_quantity: 14 }]),
    ).toBe(
      'Post adjustment for 1 line (+4)? Past ledger entries cannot be reversed.',
    )

    expect(
      formatAdjustConfirmDescription([
        { product: mouse, counted_quantity: 12 },
        { product: laptop, counted_quantity: 1, serials: ['SN-1', 'SN-2'] },
      ]),
    ).toBe(
      'Post adjustment for 2 lines (+2 / -2, 2 serial numbers)? Past ledger entries cannot be reversed.',
    )
  })
})
