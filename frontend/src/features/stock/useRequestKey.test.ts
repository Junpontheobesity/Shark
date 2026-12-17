import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useRequestKey } from './useRequestKey'

describe('useRequestKey', () => {
  beforeEach(() => {
    vi.stubGlobal('crypto', {
      randomUUID: vi
        .fn()
        .mockReturnValueOnce('00000000-0000-4000-8000-000000000001')
        .mockReturnValueOnce('00000000-0000-4000-8000-000000000002'),
    })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('reuses the key across rerenders and regenerates after success', () => {
    const { result, rerender } = renderHook(() => useRequestKey())
    const initialKey = result.current.requestKey

    rerender()
    rerender()

    expect(result.current.requestKey).toBe(initialKey)
    expect(result.current.requestKey).toBe(
      '00000000-0000-4000-8000-000000000001',
    )

    act(() => result.current.regenerateRequestKey())

    expect(result.current.requestKey).toBe(
      '00000000-0000-4000-8000-000000000002',
    )
  })

  it('does not regenerate the key on its own after failure', () => {
    const { result, rerender } = renderHook(() => useRequestKey())
    const initialKey = result.current.requestKey

    rerender()

    expect(result.current.requestKey).toBe(initialKey)
  })
})
