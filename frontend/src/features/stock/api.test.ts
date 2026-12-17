import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
}))

vi.mock('@/features/auth/api', () => ({
  apiClient: {
    get: mocks.get,
    post: mocks.post,
  },
}))

import {
  adjustStock,
  getStockDocument,
  getStockDocuments,
  getStockTransactions,
  issueStock,
  receiveStock,
} from './api'

describe('stock API', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('posts receipt, issue, and adjustment mutations', async () => {
    mocks.post.mockResolvedValue({ data: { id: 1 } })

    await expect(
      receiveStock({
        po: 4,
        request_key: 'receipt-key',
        lines: [{ po_item: 8, quantity: 3 }],
      }),
    ).resolves.toEqual({ id: 1 })
    await expect(
      issueStock({
        request_key: 'issue-key',
        reason_code: 'INTERNAL_USE',
        lines: [{ product: 12, quantity: 2 }],
      }),
    ).resolves.toEqual({ id: 1 })
    await expect(
      adjustStock({
        request_key: 'adjust-key',
        note: 'Cycle count',
        lines: [{ product: 12, counted_quantity: 7 }],
      }),
    ).resolves.toEqual({ id: 1 })

    expect(mocks.post).toHaveBeenNthCalledWith(
      1,
      '/stock/receipts/',
      expect.any(Object),
    )
    expect(mocks.post).toHaveBeenNthCalledWith(
      2,
      '/stock/issues/',
      expect.any(Object),
    )
    expect(mocks.post).toHaveBeenNthCalledWith(
      3,
      '/stock/adjustments/',
      expect.any(Object),
    )
  })

  it('gets document and transaction endpoints with filters', async () => {
    mocks.get.mockResolvedValue({
      data: { count: 0, next: null, previous: null, results: [] },
    })

    await getStockDocuments({ page: 2, page_size: 10, po: 21, doc_type: 'RECEIPT' })
    await getStockDocument(5)
    await getStockTransactions({
      product: 12,
      type: 'ISSUE',
      date_from: '2026-01-01',
      date_to: '2026-01-31',
      user: 3,
    })

    expect(mocks.get).toHaveBeenNthCalledWith(
      1,
      '/stock/documents/',
      { params: { page: 2, page_size: 10, po: 21, doc_type: 'RECEIPT' } },
    )
    expect(mocks.get).toHaveBeenNthCalledWith(
      2,
      '/stock/documents/5/',
    )
    expect(mocks.get).toHaveBeenNthCalledWith(
      3,
      '/stock/transactions/',
      {
        params: {
          product: 12,
          type: 'ISSUE',
          date_from: '2026-01-01',
          date_to: '2026-01-31',
          user: 3,
        },
      },
    )
  })
})
