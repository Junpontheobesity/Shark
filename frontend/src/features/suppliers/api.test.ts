import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
  patch: vi.fn(),
}))

vi.mock('@/features/auth/api', () => ({
  apiClient: {
    get: mocks.get,
    post: mocks.post,
    patch: mocks.patch,
  },
}))

import { createSupplier, getSuppliers, updateSupplier } from './api'

describe('suppliers API', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('lists, creates, and patches suppliers', async () => {
    mocks.get.mockResolvedValue({
      data: { count: 1, next: null, previous: null, results: [] },
    })
    mocks.post.mockResolvedValue({ data: { id: 8, name: 'Vendor' } })
    mocks.patch.mockResolvedValue({ data: { id: 8, is_active: false } })

    await getSuppliers({ is_active: true, page: 1 })
    await createSupplier({ name: 'Vendor' })
    await updateSupplier(8, { is_active: false })

    expect(mocks.get).toHaveBeenCalledWith('/suppliers/', {
      params: { is_active: true, page: 1 },
    })
  })
})
