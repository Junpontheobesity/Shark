import { describe, expect, it } from 'vitest'
import {
  formatReceiptConfirmDescription,
  outstandingQuantity,
  summarizeReceiptLines,
} from './utils'

describe('outstandingQuantity', () => {
  it('returns ordered minus received clamped to zero', () => {
    expect(
      outstandingQuantity({
        id: 1,
        product: 10,
        quantity_ordered: 5,
        quantity_received: 2,
        unit_cost: '10.00',
      }),
    ).toBe(3)
    expect(
      outstandingQuantity({
        id: 2,
        product: 11,
        quantity_ordered: 3,
        quantity_received: 5,
        unit_cost: '10.00',
      }),
    ).toBe(0)
  })
})

describe('summarizeReceiptLines', () => {
  it('counts lines, total units, and total serial numbers', () => {
    expect(
      summarizeReceiptLines([
        { po_item: 1, quantity: 2, serials: ['SN-1', 'SN-2'] },
        { po_item: 2, quantity: 3 },
      ]),
    ).toEqual({
      lineCount: 2,
      totalUnits: 5,
      totalSerials: 2,
    })
  })
})

describe('formatReceiptConfirmDescription', () => {
  it('formats singular non-serialized receipt', () => {
    expect(
      formatReceiptConfirmDescription([{ po_item: 1, quantity: 1 }]),
    ).toBe(
      'Post receipt for 1 line (1 unit)? Stock levels and the purchase order will be updated immediately.',
    )
  })

  it('formats plural receipt with serial numbers', () => {
    expect(
      formatReceiptConfirmDescription([
        { po_item: 1, quantity: 2, serials: ['SN-1', 'SN-2'] },
        { po_item: 2, quantity: 1 },
      ]),
    ).toBe(
      'Post receipt for 2 lines (3 units, 2 serial numbers)? Stock levels and the purchase order will be updated immediately.',
    )
  })

  it('formats singular serial number', () => {
    expect(
      formatReceiptConfirmDescription([
        { po_item: 1, quantity: 1, serials: ['SN-1'] },
      ]),
    ).toBe(
      'Post receipt for 1 line (1 unit, 1 serial number)? Stock levels and the purchase order will be updated immediately.',
    )
  })
})
