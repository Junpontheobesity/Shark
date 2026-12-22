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

import { dashboardKeys, reportKeys, supplierKeys } from '@/lib/queryKeys'
import { useCreateSupplier, useUpdateSupplier } from './hooks'

describe('supplier mutation invalidation', () => {
  beforeEach(() => {
    mocks.invalidateQueries.mockClear()
  })

  it('invalidates suppliers list, dashboard, and reports on create', () => {
    const mutation = useCreateSupplier() as unknown as { onSuccess: () => void }
    mutation.onSuccess()

    expect(mocks.invalidateQueries).toHaveBeenCalledWith({
      queryKey: supplierKeys.lists(),
    })
    expect(mocks.invalidateQueries).toHaveBeenCalledWith({
      queryKey: dashboardKeys.all,
    })
    expect(mocks.invalidateQueries).toHaveBeenCalledWith({
      queryKey: reportKeys.all,
    })
  })

  it('invalidates suppliers list, detail, dashboard, and reports on update', () => {
    const mutation = useUpdateSupplier(8) as unknown as { onSuccess: () => void }
    mutation.onSuccess()

    expect(mocks.invalidateQueries).toHaveBeenCalledWith({
      queryKey: supplierKeys.lists(),
    })
    expect(mocks.invalidateQueries).toHaveBeenCalledWith({
      queryKey: supplierKeys.detail(8),
    })
    expect(mocks.invalidateQueries).toHaveBeenCalledWith({
      queryKey: dashboardKeys.all,
    })
    expect(mocks.invalidateQueries).toHaveBeenCalledWith({
      queryKey: reportKeys.all,
    })
  })
})
