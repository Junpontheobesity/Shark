import { describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  useQuery: vi.fn((options) => options),
  useMutation: vi.fn((options) => options),
  invalidateQueries: vi.fn(),
  useQueryClient: vi.fn(() => ({
    invalidateQueries: mocks.invalidateQueries,
  })),
}))

vi.mock('@tanstack/react-query', () => ({
  useQuery: mocks.useQuery,
  useMutation: mocks.useMutation,
  useQueryClient: mocks.useQueryClient,
}))

vi.mock('./api', () => ({
  getUsers: vi.fn(),
  createUser: vi.fn(),
  updateUser: vi.fn(),
}))

import { useCreateUser, useUpdateUser, userKeys, useUsers } from './hooks'

describe('user hooks', () => {
  it('uses pagination in the list query key', () => {
    useUsers({ page: 3, page_size: 20 })

    expect(mocks.useQuery).toHaveBeenCalledWith(
      expect.objectContaining({
        queryKey: userKeys.list({ page: 3, page_size: 20 }),
      }),
    )
  })

  it('provides list and detail key prefixes', () => {
    expect(userKeys.lists()).toEqual(['users', 'list'])
    expect(userKeys.detail(8)).toEqual(['users', 'detail', 8])
  })

  it('invalidates user lists after create and update', () => {
    useCreateUser()
    const createOptions = mocks.useMutation.mock.results.at(-1)?.value as {
      onSuccess: () => void
    }
    createOptions.onSuccess()

    useUpdateUser(8)
    const updateOptions = mocks.useMutation.mock.results.at(-1)?.value as {
      onSuccess: () => void
    }
    updateOptions.onSuccess()

    expect(mocks.invalidateQueries).toHaveBeenCalledWith({
      queryKey: userKeys.lists(),
    })
  })
})
