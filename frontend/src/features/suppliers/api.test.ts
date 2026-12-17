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
import type { SupplierInput } from '@/types/supplier'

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

  it('uses multipart for supplier image upload and clear', async () => {
    mocks.post.mockResolvedValue({ data: { id: 8, has_image: true } })
    mocks.patch.mockResolvedValue({ data: { id: 8, has_image: false } })
    const image = new File([new Uint8Array([255, 216, 255])], 'supplier.jpg', {
      type: 'image/jpeg',
    })

    await createSupplier({
      name: 'Vendor',
      image,
    } as SupplierInput & { image: File })
    await updateSupplier(8, {
      clear_image: true,
    } as unknown as Parameters<typeof updateSupplier>[1])

    expect(mocks.post.mock.calls[0][1]).toBeInstanceOf(FormData)
    expect(mocks.patch.mock.calls[0][1]).toBeInstanceOf(FormData)
    expect(mocks.patch.mock.calls[0][1].get('clear_image')).toBe('true')
  })
})
