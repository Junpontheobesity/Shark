import type { QueryClient } from '@tanstack/react-query'
import { describe, expect, it, vi } from 'vitest'
import { invalidateStockSuccess } from './hooks'

describe('stock mutation invalidation', () => {
  it('invalidates PO, product, stock, and dashboard after receipt success', () => {
    const invalidateQueries = vi.fn()
    const queryClient = { invalidateQueries } as unknown as QueryClient

    invalidateStockSuccess(queryClient, 'receipt')

    expect(invalidateQueries).toHaveBeenCalledWith({
      queryKey: ['stock'],
    })
    expect(invalidateQueries).toHaveBeenCalledWith({
      queryKey: ['products'],
    })
    expect(invalidateQueries).toHaveBeenCalledWith({
      queryKey: ['dashboard'],
    })
    expect(invalidateQueries).toHaveBeenCalledWith({
      queryKey: ['purchase-orders'],
    })
  })

  it('does not invalidate POs after issue or adjustment success', () => {
    for (const kind of ['issue', 'adjustment'] as const) {
      const invalidateQueries = vi.fn()
      const queryClient = { invalidateQueries } as unknown as QueryClient

      invalidateStockSuccess(queryClient, kind)

      expect(invalidateQueries).not.toHaveBeenCalledWith({
        queryKey: ['purchase-orders'],
      })
    }
  })
})
