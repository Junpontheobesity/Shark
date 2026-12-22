import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  plainPost: vi.fn(),
  apiRequest: vi.fn(),
  requestUse: vi.fn(),
  rejectedInterceptor: undefined as
    | ((error: unknown) => Promise<unknown>)
    | undefined,
  createCalls: 0,
}))

vi.mock('axios', () => ({
  default: {
    isAxiosError: vi.fn((error: unknown) =>
      Boolean(
        typeof error === 'object' &&
          error !== null &&
          'response' in error,
      ),
    ),
    create: vi.fn(() => {
      mocks.createCalls += 1
      const isPlain = mocks.createCalls === 1
      return {
        post: isPlain ? mocks.plainPost : vi.fn(),
        request: mocks.apiRequest,
        interceptors: {
          request: { use: mocks.requestUse },
          response: {
            use: vi.fn(
              (
                _fulfilled: unknown,
                rejected: (error: unknown) => Promise<unknown>,
              ) => {
                if (!isPlain) {
                  mocks.rejectedInterceptor = rejected
                }
              },
            ),
          },
        },
      }
    }),
  },
}))

import {
  clearTokens,
  getAccessToken,
  getRefreshToken,
  setAccessToken,
  setRefreshToken,
} from '@/lib/authTokens'
import { toApiError } from './apiClient'

function createDeferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason?: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

describe('apiClient 401 refresh interceptor', () => {
  beforeEach(() => {
    mocks.plainPost.mockReset()
    mocks.apiRequest.mockReset()
    clearTokens()
  })

  it('deduplicates parallel 401s into exactly one /auth/refresh/ call and retries all requests', async () => {
    setAccessToken('expired-access')
    setRefreshToken('old-refresh')

    const deferred = createDeferred<{ data: { access: string; refresh: string } }>()
    mocks.plainPost.mockReturnValueOnce(deferred.promise)
    mocks.apiRequest.mockImplementation(async (config: { url: string; headers?: Record<string, string> }) => ({
      data: { url: config.url, auth: config.headers?.Authorization },
    }))

    const error1 = { config: { url: '/products/' }, response: { status: 401, data: {} } }
    const error2 = { config: { url: '/categories/' }, response: { status: 401, data: {} } }
    const error3 = { config: { url: '/suppliers/' }, response: { status: 401, data: {} } }

    const p1 = mocks.rejectedInterceptor!(error1)
    const p2 = mocks.rejectedInterceptor!(error2)
    const p3 = mocks.rejectedInterceptor!(error3)

    expect(mocks.plainPost).toHaveBeenCalledTimes(1)
    expect(mocks.plainPost).toHaveBeenCalledWith('/auth/refresh/', {
      refresh: 'old-refresh',
    })

    deferred.resolve({
      data: { access: 'new-access', refresh: 'rotated-refresh' },
    })

    const results = await Promise.all([p1, p2, p3])
    expect(results).toEqual([
      { data: { url: '/products/', auth: 'Bearer new-access' } },
      { data: { url: '/categories/', auth: 'Bearer new-access' } },
      { data: { url: '/suppliers/', auth: 'Bearer new-access' } },
    ])
    expect(mocks.plainPost).toHaveBeenCalledTimes(1)
    expect(mocks.apiRequest).toHaveBeenCalledTimes(3)
    expect(getAccessToken()).toBe('new-access')
    expect(getRefreshToken()).toBe('rotated-refresh')
  })

  it('clears tokens and dispatches logout once when refresh fails during parallel 401s', async () => {
    setAccessToken('expired-access')
    setRefreshToken('bad-refresh')

    const logoutListener = vi.fn()
    window.addEventListener('shark:auth-logout', logoutListener)

    try {
      const deferred = createDeferred<{ data: { access: string; refresh: string } }>()
      mocks.plainPost.mockReturnValueOnce(deferred.promise)

      const error1 = { config: { url: '/products/' }, response: { status: 401, data: {} } }
      const error2 = { config: { url: '/categories/' }, response: { status: 401, data: {} } }
      const error3 = { config: { url: '/suppliers/' }, response: { status: 401, data: {} } }

      const p1 = mocks.rejectedInterceptor!(error1)
      const p2 = mocks.rejectedInterceptor!(error2)
      const p3 = mocks.rejectedInterceptor!(error3)

      expect(mocks.plainPost).toHaveBeenCalledTimes(1)

      deferred.reject({
        response: {
          status: 401,
          data: {
            code: 'not_authenticated',
            message: 'The refresh token is invalid or expired.',
            details: {},
          },
        },
      })

      const results = await Promise.allSettled([p1, p2, p3])
      expect(results.every((r) => r.status === 'rejected')).toBe(true)
      expect(mocks.plainPost).toHaveBeenCalledTimes(1)
      expect(mocks.apiRequest).not.toHaveBeenCalled()
      expect(getAccessToken()).toBeNull()
      expect(getRefreshToken()).toBeNull()
      expect(logoutListener).toHaveBeenCalledTimes(1)
    } finally {
      window.removeEventListener('shark:auth-logout', logoutListener)
    }
  })

  it('logs out without calling /auth/refresh/ when no refresh token exists', async () => {
    setAccessToken('expired-access')
    const logoutListener = vi.fn()
    window.addEventListener('shark:auth-logout', logoutListener)

    try {
      const error = { config: { url: '/dashboard/summary/' }, response: { status: 401, data: {} } }
      await expect(mocks.rejectedInterceptor!(error)).rejects.toMatchObject({
        status: 401,
      })
      expect(mocks.plainPost).not.toHaveBeenCalled()
      expect(getAccessToken()).toBeNull()
      expect(logoutListener).toHaveBeenCalledTimes(1)
    } finally {
      window.removeEventListener('shark:auth-logout', logoutListener)
    }
  })

  it('does not refresh for excluded auth URLs or already-retried requests', async () => {
    setAccessToken('expired-access')
    setRefreshToken('valid-refresh')

    for (const url of ['/auth/login/', '/auth/refresh/', '/auth/logout/']) {
      const error = { config: { url }, response: { status: 401, data: {} } }
      await expect(mocks.rejectedInterceptor!(error)).rejects.toMatchObject({
        status: 401,
      })
    }

    const retriedError = {
      config: { url: '/products/', _retry: true },
      response: { status: 401, data: {} },
    }
    await expect(mocks.rejectedInterceptor!(retriedError)).rejects.toMatchObject({
      status: 401,
    })

    expect(mocks.plainPost).not.toHaveBeenCalled()
  })

  it('preserves HTTP status on ApiError returned by toApiError', () => {
    const apiError = toApiError({
      response: {
        status: 404,
        data: { code: 'not_found', message: 'Not found.', details: {} },
      },
    })
    expect(apiError.status).toBe(404)
    expect(apiError.code).toBe('not_found')
  })

  it('decodes JSON error payloads returned as a Blob', async () => {
    const payload = JSON.stringify({
      code: 'validation_error',
      message: 'Invalid category filter.',
      details: { category: ['Must be a positive integer.'] },
    })
    const blob = new Blob([payload], { type: 'application/json' })
    const error = {
      config: { url: '/reports/stock-on-hand/export/' },
      response: { status: 400, data: blob },
    }

    await expect(mocks.rejectedInterceptor!(error)).rejects.toMatchObject({
      code: 'validation_error',
      message: 'Invalid category filter.',
      details: { category: ['Must be a positive integer.'] },
      status: 400,
    })
  })
})
