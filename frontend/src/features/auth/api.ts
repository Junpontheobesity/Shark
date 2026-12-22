import { ApiError, apiClient, refreshAccessToken, toApiError } from '@/lib/apiClient'
import { clearTokens, getRefreshToken } from '@/lib/authTokens'
import type {
  AuthLoginResponse,
  AuthRefreshResponse,
  AuthRole,
  AuthUser,
} from './types'

export { apiClient, toApiError }

export function normalizeAuthRole(role: string): AuthRole {
  if (role === 'ADMIN' || role === 'admin') return 'admin'
  if (role === 'STOREKEEPER' || role === 'storekeeper') {
    return 'storekeeper'
  }
  throw new ApiError({
    code: 'unexpected_error',
    message: 'Unexpected authentication role.',
    details: {},
  })
}

export async function login(input: {
  username: string
  password: string
}): Promise<AuthLoginResponse> {
  const response = await apiClient.post<AuthLoginResponse>(
    '/auth/login/',
    input,
  )
  return response.data
}

export async function refreshSession(): Promise<AuthRefreshResponse> {
  return refreshAccessToken()
}

export async function getCurrentUser(): Promise<AuthUser> {
  const response = await apiClient.get<AuthUser>('/auth/me/')
  return {
    ...response.data,
    role: normalizeAuthRole(response.data.role),
  }
}

export async function logout(): Promise<{ code: string; message: string }> {
  const refresh = getRefreshToken()
  if (!refresh) {
    clearTokens()
    return { code: 'ok', message: 'Logged out.' }
  }

  try {
    const response = await apiClient.post<{ code: string; message: string }>(
      '/auth/logout/',
      { refresh },
    )
    return response.data
  } finally {
    clearTokens()
  }
}

export async function changePassword(input: {
  old_password: string
  new_password: string
}): Promise<{ code: string; message: string }> {
  const response = await apiClient.post<{ code: string; message: string }>(
    '/auth/change-password/',
    input,
  )
  return response.data
}
