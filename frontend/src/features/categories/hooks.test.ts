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

import {
  categoryKeys,
  dashboardKeys,
  productKeys,
  reportKeys,
} from '@/lib/queryKeys'
import { useCreateCategory, useUpdateCategory } from './hooks'

describe('category mutation invalidation', () => {
  beforeEach(() => {
    mocks.invalidateQueries.mockClear()
  })

  it('invalidates categories list, dashboard, and reports on create', () => {
    const mutation = useCreateCategory() as unknown as { onSuccess: () => void }
    mutation.onSuccess()

    expect(mocks.invalidateQueries).toHaveBeenCalledWith({
      queryKey: categoryKeys.lists(),
    })
    expect(mocks.invalidateQueries).toHaveBeenCalledWith({
      queryKey: dashboardKeys.all,
    })
    expect(mocks.invalidateQueries).toHaveBeenCalledWith({
      queryKey: reportKeys.all,
    })
  })

  it('invalidates categories, products list, dashboard, and reports on update', () => {
    const mutation = useUpdateCategory(3) as unknown as { onSuccess: () => void }
    mutation.onSuccess()

    expect(mocks.invalidateQueries).toHaveBeenCalledWith({
      queryKey: categoryKeys.lists(),
    })
    expect(mocks.invalidateQueries).toHaveBeenCalledWith({
      queryKey: categoryKeys.detail(3),
    })
    expect(mocks.invalidateQueries).toHaveBeenCalledWith({
      queryKey: productKeys.lists(),
    })
    expect(mocks.invalidateQueries).toHaveBeenCalledWith({
      queryKey: dashboardKeys.all,
    })
    expect(mocks.invalidateQueries).toHaveBeenCalledWith({
      queryKey: reportKeys.all,
    })
  })
})
