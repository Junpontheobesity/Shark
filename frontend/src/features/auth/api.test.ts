import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  post: vi.fn(),
  get: vi.fn(),
  refreshAccessToken: vi.fn(),
}))

vi.mock('@/lib/apiClient', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/apiClient')>()
  return {
    ...actual,
    apiClient: {
      post: mocks.post,
      get: mocks.get,
    },
    refreshAccessToken: mocks.refreshAccessToken,
    toApiError: vi.fn((error: unknown) => error),
  }
})

import { clearTokens, getAccessToken, setAccessToken, setRefreshToken } from '@/lib/authTokens'
import { changePassword, getCurrentUser, login, logout, normalizeAuthRole, refreshSession } from './api'

describe('auth API', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.post.mockReset()
    mocks.get.mockReset()
    mocks.refreshAccessToken.mockReset()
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
    expect(() => normalizeAuthRole('OWNER')).toThrow('Unexpected authentication role.')
  })

  it('logout clears local tokens', async () => {
    setAccessToken('access')
    setRefreshToken('refresh')
    mocks.post.mockResolvedValue({ data: { code: 'ok', message: 'Logged out.' } })

    await expect(logout()).resolves.toMatchObject({ code: 'ok' })
    expect(getAccessToken()).toBeNull()
    expect(localStorage.getItem('shark.refreshToken')).toBeNull()
  })

  it('refreshSession delegates to refreshAccessToken', async () => {
    mocks.refreshAccessToken.mockResolvedValue({
      access: 'new-access',
      refresh: 'new-refresh',
    })

    await expect(refreshSession()).resolves.toEqual({
      access: 'new-access',
      refresh: 'new-refresh',
    })
    expect(mocks.refreshAccessToken).toHaveBeenCalledTimes(1)
  })

  it('posts current and new passwords to change-password endpoint', async () => {
    mocks.post.mockResolvedValue({
      data: { code: 'ok', message: 'Password changed.' },
    })

    await expect(
      changePassword({
        old_password: 'Old-password-123',
        new_password: 'New-password-456',
      }),
    ).resolves.toEqual({ code: 'ok', message: 'Password changed.' })
    expect(mocks.post).toHaveBeenCalledWith('/auth/change-password/', {
      old_password: 'Old-password-123',
      new_password: 'New-password-456',
    })
  })
})
