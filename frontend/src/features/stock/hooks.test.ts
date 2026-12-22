import type { QueryClient } from '@tanstack/react-query'
import { describe, expect, it, vi } from 'vitest'
import { invalidateStockSuccess } from './hooks'

describe('stock mutation invalidation', () => {
  it('invalidates PO, product, stock, dashboard, and reports after receipt success', () => {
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
      queryKey: ['reports'],
    })
    expect(invalidateQueries).toHaveBeenCalledWith({
      queryKey: ['purchase-orders'],
    })
  })

  it('invalidates reports and skips POs after issue or adjustment success', () => {
    for (const kind of ['issue', 'adjustment'] as const) {
      const invalidateQueries = vi.fn()
      const queryClient = { invalidateQueries } as unknown as QueryClient

      invalidateStockSuccess(queryClient, kind)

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
        queryKey: ['reports'],
      })
      expect(invalidateQueries).not.toHaveBeenCalledWith({
        queryKey: ['purchase-orders'],
      })
    }
  })
})
