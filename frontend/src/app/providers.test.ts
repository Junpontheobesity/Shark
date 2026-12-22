import { describe, expect, it } from 'vitest'
import { ApiError } from '@/lib/apiClient'
import { shouldRetryQuery } from '@/lib/queryClient'

function apiErrorWithStatus(status: number): ApiError {
  return new ApiError({
    code: 'error',
    message: `HTTP ${status}`,
    details: {},
    status,
  })
}

describe('shouldRetryQuery', () => {
  it('does not retry 4xx client errors', () => {
    for (const status of [400, 401, 403, 404]) {
      expect(shouldRetryQuery(0, apiErrorWithStatus(status))).toBe(false)
    }
  })

  it('retries 5xx and non-4xx errors once', () => {
    expect(shouldRetryQuery(0, apiErrorWithStatus(500))).toBe(true)
    expect(shouldRetryQuery(1, apiErrorWithStatus(500))).toBe(false)
    expect(shouldRetryQuery(0, new Error('Network error'))).toBe(true)
    expect(shouldRetryQuery(1, new Error('Network error'))).toBe(false)
  })
})
