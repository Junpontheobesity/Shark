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

import { createUser, getUsers, updateUser } from './api'

describe('users API', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('lists users with server pagination', async () => {
    mocks.get.mockResolvedValue({
      data: { count: 0, next: null, previous: null, results: [] },
    })

    await getUsers({ page: 2, page_size: 20 })

    expect(mocks.get).toHaveBeenCalledWith('/users/', {
      params: { page: 2, page_size: 20 },
    })
  })

  it('creates and patches users', async () => {
    mocks.post.mockResolvedValue({
      data: {
        id: 8,
        username: 'keeper',
        full_name: 'Warehouse Keeper',
        email: null,
        role: 'STOREKEEPER',
        is_active: true,
      },
    })
    mocks.patch.mockResolvedValue({
      data: {
        id: 8,
        username: 'keeper',
        full_name: 'Updated Keeper',
        email: 'keeper@example.com',
        role: 'ADMIN',
        is_active: true,
      },
    })

    await createUser({
      username: 'keeper',
      full_name: 'Warehouse Keeper',
      email: '',
      password: 'Strong-password-42',
      role: 'STOREKEEPER',
      is_active: true,
    })
    await updateUser(8, {
      full_name: 'Updated Keeper',
      email: 'keeper@example.com',
      role: 'ADMIN',
    })

    expect(mocks.post).toHaveBeenCalledWith('/users/', {
      username: 'keeper',
      full_name: 'Warehouse Keeper',
      email: '',
      password: 'Strong-password-42',
      role: 'STOREKEEPER',
      is_active: true,
    })
    expect(mocks.patch).toHaveBeenCalledWith('/users/8/', {
      full_name: 'Updated Keeper',
      email: 'keeper@example.com',
      role: 'ADMIN',
    })
  })
})
