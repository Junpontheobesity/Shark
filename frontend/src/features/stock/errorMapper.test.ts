import { describe, expect, it } from 'vitest'
import { ApiError } from '@/lib/apiClient'
import { mapStockApiError } from './errorMapper'

describe('mapStockApiError', () => {
  it('maps field details to caller field names', () => {
    const error = new ApiError({
      code: 'validation_error',
      message: 'Validation error.',
      details: { reason_code: ['A valid reason code is required.'] },
    })

    expect(
      mapStockApiError(error, {
        fieldNames: { reason_code: 'reasonCode' },
      }),
    ).toEqual({
      fieldErrors: { reasonCode: 'A valid reason code is required.' },
      unmappedMessage: null,
    })
  })

  it('names the product for insufficient stock', () => {
    const error = new ApiError({
      code: 'insufficient_stock',
      message: 'The requested quantity exceeds stock on hand.',
      details: {
        product_id: '12',
        available: '1',
        requested: '2',
      },
    })

    expect(
      mapStockApiError(error, {
        productField: 'lines',
        getProductName: (id) =>
          id === 12 ? 'Wireless Speaker' : undefined,
      }),
    ).toEqual({
      fieldErrors: {
        lines:
          'Insufficient stock for Wireless Speaker: 1 available, 2 requested.',
      },
      unmappedMessage: null,
    })
  })

  it('falls back to Product #id for insufficient stock', () => {
    const error = new ApiError({
      code: 'insufficient_stock',
      message: 'The requested quantity exceeds stock on hand.',
      details: {
        product_id: '12',
        available: '1',
        requested: '2',
      },
    })

    expect(mapStockApiError(error)).toEqual({
      fieldErrors: {
        lines:
          'Insufficient stock for Product #12: 1 available, 2 requested.',
      },
      unmappedMessage: null,
    })
  })

  it('returns backend message for unmapped details', () => {
    const error = new ApiError({
      code: 'over_receipt',
      message: 'The receipt quantity exceeds the outstanding PO quantity.',
      details: { po_item_id: '10' },
    })

    expect(mapStockApiError(error)).toEqual({
      fieldErrors: {},
      unmappedMessage:
        'The receipt quantity exceeds the outstanding PO quantity.',
    })
  })

  it('returns backend message for unknown codes', () => {
    const error = new ApiError({
      code: 'unexpected_error',
      message: 'An unexpected error occurred.',
      details: {},
    })

    expect(mapStockApiError(error)).toEqual({
      fieldErrors: {},
      unmappedMessage: 'An unexpected error occurred.',
    })
  })
})
