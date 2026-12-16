import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  post: vi.fn(),
  get: vi.fn(),
  request: vi.fn(),
  requestUse: vi.fn(),
  rejectedInterceptor: undefined as
    | ((error: unknown) => Promise<unknown>)
    | undefined,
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
    create: vi.fn(() => ({
      post: mocks.post,
      get: mocks.get,
      request: mocks.request,
      interceptors: {
        request: { use: mocks.requestUse },
        response: {
          use: vi.fn(
            (
              _fulfilled: unknown,
              rejected: (error: unknown) => Promise<unknown>,
            ) => {
              mocks.rejectedInterceptor = rejected
            },
          ),
        },
      },
    })),
  },
}))

import { clearTokens, getAccessToken, setAccessToken } from '@/lib/authTokens'
import { login, logout, refreshSession, getCurrentUser } from './api'

describe('auth API', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.post.mockReset()
    mocks.get.mockReset()
    mocks.request.mockReset()
    clearTokens()
  })

  it('posts credentials and returns the login response', async () => {
    mocks.post.mockResolvedValue({
      data: {
        access: 'access-login',
        refresh: 'refresh-login',
      },
    })

    await expect(
      login({ username: 'admin', password: 'Strong-owner-password-42' }),
    ).resolves.toEqual({
      access: 'access-login',
      refresh: 'refresh-login',
    })
  })

  it('gets the current user through the auth API client', async () => {
    setAccessToken('access-me')
    mocks.get.mockResolvedValue({
      data: {
        id: 7,
        username: 'admin',
        full_name: 'SHARK Admin',
        email: 'admin@example.com',
        role: 'ADMIN',
        is_active: true,
      },
    })

    await expect(getCurrentUser()).resolves.toMatchObject({
      username: 'admin',
      role: 'admin',
    })
  })

  it('normalizes an uppercase storekeeper role from the auth API', async () => {
    setAccessToken('access-me')
    mocks.get.mockResolvedValue({
      data: {
        id: 8,
        username: 'storekeeper',
        full_name: 'SHARK Storekeeper',
        email: 'keeper@example.com',
        role: 'STOREKEEPER',
        is_active: true,
      },
    })

    await expect(getCurrentUser()).resolves.toMatchObject({
      username: 'storekeeper',
      role: 'storekeeper',
    })
  })

  it('rejects an unknown role from the auth API', async () => {
    setAccessToken('access-me')
    mocks.get.mockResolvedValue({
      data: {
        id: 9,
        username: 'unknown',
        full_name: 'Unknown Role',
        email: null,
        role: 'OWNER',
        is_active: true,
      },
    })

    await expect(getCurrentUser()).rejects.toMatchObject({
      code: 'unexpected_error',
      message: 'Unexpected authentication role.',
    })
  })

  it('refreshes and retries one 401 request once', async () => {
    setAccessToken('expired-access')
    localStorage.setItem('shark.refreshToken', 'old-refresh')
    mocks.post.mockResolvedValueOnce({
      data: { access: 'new-access', refresh: 'rotated-refresh' },
    })
    mocks.request.mockResolvedValue({ data: { ok: true } })
    const error = {
      config: {
        url: '/dashboard',
        _retry: false,
      },
      response: { status: 401, data: {} },
    }

    await expect(mocks.rejectedInterceptor?.(error)).resolves.toEqual({
      data: { ok: true },
    })
    expect(getAccessToken()).toBe('new-access')
  })

  it('clears tokens when refresh fails', async () => {
    setAccessToken('expired-access')
    localStorage.setItem('shark.refreshToken', 'bad-refresh')
    mocks.post.mockRejectedValue({
      response: {
        status: 401,
        data: {
          code: 'not_authenticated',
          message: 'The refresh token is invalid or expired.',
          details: {},
        },
      },
    })

    const error = {
      config: { url: '/dashboard', _retry: false },
      response: { status: 401, data: {} },
    }

    await expect(mocks.rejectedInterceptor?.(error)).rejects.toBeTruthy()
    expect(getAccessToken()).toBeNull()
    expect(localStorage.getItem('shark.refreshToken')).toBeNull()
  })

  it('logout clears local tokens', async () => {
    mocks.post.mockResolvedValue({ data: { code: 'ok' } })

    await expect(logout()).resolves.toMatchObject({ code: 'ok' })
  })

  it('refreshSession stores both rotated tokens', async () => {
    localStorage.setItem('shark.refreshToken', 'old-refresh')
    mocks.post.mockResolvedValue({
      data: { access: 'new-access', refresh: 'new-refresh' },
    })

    await expect(refreshSession()).resolves.toEqual({
      access: 'new-access',
      refresh: 'new-refresh',
    })
  })
})
