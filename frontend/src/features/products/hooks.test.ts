import { describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  useQuery: vi.fn((options) => options),
  useMutation: vi.fn((options) => options),
  useQueryClient: vi.fn(() => ({ invalidateQueries: vi.fn() })),
}))

vi.mock('@tanstack/react-query', () => ({
  useQuery: mocks.useQuery,
  useMutation: mocks.useMutation,
  useQueryClient: mocks.useQueryClient,
}))

import { useProduct } from './hooks'

describe('useProduct', () => {
  it('does not query the detail endpoint for an invalid create-form id', () => {
    const query = useProduct(0)

    expect(
      (query as unknown as { enabled?: boolean }).enabled,
    ).toBe(false)
  })
})
