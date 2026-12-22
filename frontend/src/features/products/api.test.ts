import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
  patch: vi.fn(),
}))

vi.mock('@/lib/apiClient', () => ({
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
  getProductSerials,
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
      out_of_stock: true,
      is_active: true,
      page: 2,
      page_size: 20,
    })

    expect(mocks.get).toHaveBeenCalledWith('/products/', {
      params: {
        search: 'speaker',
        category: 3,
        low_stock: true,
        out_of_stock: true,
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

  it('uses multipart for product image upload and clear', async () => {
    mocks.post.mockResolvedValue({ data: { id: 12, has_image: true } })
    mocks.patch.mockResolvedValue({ data: { id: 12, has_image: false } })
    const image = new File([new Uint8Array([255, 216, 255])], 'speaker.jpg', {
      type: 'image/jpeg',
    })

    await createProduct({
      sku: 'SPK-001',
      name: 'Speaker',
      category: 3,
      unit_cost: '25.00',
      selling_price: '39.99',
      reorder_level: 5,
      tracks_serial: 0,
      is_active: true,
      image,
    } as Parameters<typeof createProduct>[0] & { image: File })
    await updateProduct(12, {
      clear_image: true,
    } as unknown as Parameters<typeof updateProduct>[1])

    expect(mocks.post.mock.calls[0][1]).toBeInstanceOf(FormData)
    expect(mocks.patch.mock.calls[0][1]).toBeInstanceOf(FormData)
    expect(mocks.patch.mock.calls[0][1].get('clear_image')).toBe('true')
  })

  it('gets paginated product serials with optional status filter', async () => {
    mocks.get.mockResolvedValue({
      data: { count: 0, next: null, previous: null, results: [] },
    })

    await getProductSerials(12)
    expect(mocks.get).toHaveBeenCalledWith('/products/12/serials/', {
      params: {},
    })

    await getProductSerials(12, {
      status: 'IN_STOCK',
      page: 2,
      page_size: 20,
    })
    expect(mocks.get).toHaveBeenCalledWith('/products/12/serials/', {
      params: { status: 'IN_STOCK', page: 2, page_size: 20 },
    })
  })
})
