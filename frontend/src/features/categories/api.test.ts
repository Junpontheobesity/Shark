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
})
