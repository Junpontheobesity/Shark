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

import {
  createProduct,
  getProduct,
  getProducts,
  updateProduct,
} from './api'

describe('products API', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('gets a product page with URL-backed filters', async () => {
    mocks.get.mockResolvedValue({
      data: { count: 1, next: null, previous: null, results: [] },
    })

    await getProducts({
      search: 'speaker',
      category: 3,
      low_stock: true,
      is_active: true,
      page: 2,
      page_size: 20,
    })

    expect(mocks.get).toHaveBeenCalledWith('/products/', {
      params: {
        search: 'speaker',
        category: 3,
        low_stock: true,
        is_active: true,
        page: 2,
        page_size: 20,
      },
    })
  })

  it('gets, creates, and patches a product', async () => {
    mocks.get.mockResolvedValue({ data: { id: 12 } })
    mocks.post.mockResolvedValue({ data: { id: 12 } })
    mocks.patch.mockResolvedValue({ data: { id: 12 } })

    await expect(getProduct(12)).resolves.toEqual({ id: 12 })
    await expect(
      createProduct({
        sku: 'SPK-001',
        name: 'Speaker',
        category: 3,
        unit_cost: '25.00',
        selling_price: '39.99',
        reorder_level: 5,
        tracks_serial: 0,
        is_active: true,
      }),
    ).resolves.toEqual({ id: 12 })
    await expect(updateProduct(12, { is_active: false })).resolves.toEqual({
      id: 12,
    })
  })
})
