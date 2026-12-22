import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  invalidateQueries: vi.fn(),
  useQuery: vi.fn((options) => options),
  useMutation: vi.fn((options) => options),
}))

vi.mock('@tanstack/react-query', () => ({
  useQuery: mocks.useQuery,
  useMutation: mocks.useMutation,
  useQueryClient: () => ({ invalidateQueries: mocks.invalidateQueries }),
}))

import { dashboardKeys, purchaseOrderKeys, reportKeys } from '@/lib/queryKeys'
import {
  useCancelPurchaseOrder,
  useCreatePurchaseOrder,
  useMarkPurchaseOrderOrdered,
  useUpdatePurchaseOrder,
} from './hooks'

describe('purchase order mutation invalidation', () => {
  beforeEach(() => {
    mocks.invalidateQueries.mockClear()
  })

  it('invalidates PO lists, dashboard, and reports on create', () => {
    const mutation = useCreatePurchaseOrder() as unknown as {
      onSuccess: () => void
    }
    mutation.onSuccess()

    expect(mocks.invalidateQueries).toHaveBeenCalledWith({
      queryKey: purchaseOrderKeys.lists(),
    })
    expect(mocks.invalidateQueries).toHaveBeenCalledWith({
      queryKey: dashboardKeys.all,
    })
    expect(mocks.invalidateQueries).toHaveBeenCalledWith({
      queryKey: reportKeys.all,
    })
  })

  it.each([
    ['update', () => useUpdatePurchaseOrder(21)],
    ['mark ordered', () => useMarkPurchaseOrderOrdered(21)],
    ['cancel', () => useCancelPurchaseOrder(21)],
  ] as const)(
    'invalidates PO lists, detail, dashboard, and reports on %s',
    (_label, useHook) => {
      const mutation = useHook() as unknown as { onSuccess: () => void }
      mutation.onSuccess()

      expect(mocks.invalidateQueries).toHaveBeenCalledWith({
        queryKey: purchaseOrderKeys.lists(),
      })
      expect(mocks.invalidateQueries).toHaveBeenCalledWith({
        queryKey: purchaseOrderKeys.detail(21),
      })
      expect(mocks.invalidateQueries).toHaveBeenCalledWith({
        queryKey: dashboardKeys.all,
      })
      expect(mocks.invalidateQueries).toHaveBeenCalledWith({
        queryKey: reportKeys.all,
      })
    },
  )
})
