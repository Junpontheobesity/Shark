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

import { createCategory, getCategories, updateCategory } from './api'
import type { CategoryInput } from '@/types/category'

describe('categories API', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('lists, creates, and patches categories', async () => {
    mocks.get.mockResolvedValue({
      data: { count: 1, next: null, previous: null, results: [] },
    })
    mocks.post.mockResolvedValue({ data: { id: 4, name: 'Audio' } })
    mocks.patch.mockResolvedValue({ data: { id: 4, name: 'Updated' } })

    await getCategories({ page: 1 })
    await createCategory({ name: 'Audio', description: '' })
    await updateCategory(4, { name: 'Updated' })

    expect(mocks.get).toHaveBeenCalledWith('/categories/', {
      params: { page: 1 },
    })
  })

  it('uses multipart for category image upload and clear', async () => {
    mocks.post.mockResolvedValue({ data: { id: 4, has_image: true } })
    mocks.patch.mockResolvedValue({ data: { id: 4, has_image: false } })
    const image = new File([new Uint8Array([137, 80, 78, 71])], 'camera.png', {
      type: 'image/png',
    })

    await createCategory({
      name: 'Cameras',
      image,
    } as CategoryInput & { image: File })
    await updateCategory(4, {
      clear_image: true,
    } as unknown as Parameters<typeof updateCategory>[1])

    const createBody = mocks.post.mock.calls[0][1]
    expect(createBody).toBeInstanceOf(FormData)
    expect(createBody.get('name')).toBe('Cameras')
    expect(createBody.get('image')).toBeInstanceOf(File)

    const clearBody = mocks.patch.mock.calls[0][1]
    expect(clearBody).toBeInstanceOf(FormData)
    expect(clearBody.get('clear_image')).toBe('true')
  })
})
