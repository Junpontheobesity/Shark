import axios, { type AxiosError, type AxiosRequestConfig } from 'axios'
import {
  clearTokens,
  getAccessToken,
  getRefreshToken,
  setAccessToken,
  setRefreshToken,
} from '@/lib/authTokens'
import {
  ApiError,
  type AuthRole,
  type ApiErrorShape,
  type AuthLoginResponse,
  type AuthRefreshResponse,
  type AuthUser,
} from '@/types/auth'

interface RetriableConfig extends AxiosRequestConfig {
  _retry?: boolean
}

const baseURL =
  import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000/api/v1'

export function toApiError(error: unknown): ApiError {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as Partial<ApiErrorShape> | undefined
    return new ApiError({
      code: data?.code ?? 'unexpected_error',
      message:
        data?.message ??
        (error.response?.status === 401
          ? 'Authentication credentials were not provided or are invalid.'
          : 'An unexpected error occurred.'),
      details: data?.details ?? {},
    })
  }

  return new ApiError({
    code: 'unexpected_error',
    message: 'An unexpected error occurred.',
    details: {},
  })
}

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

const plainAxios = axios.create({ baseURL })

export const apiClient = axios.create({ baseURL })

apiClient.interceptors.request.use((config) => {
  const accessToken = getAccessToken()
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`
  }
  return config
})

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const config = error.config as RetriableConfig | undefined
    const status = error.response?.status
    const url = config?.url ?? ''
    const excluded =
      url.includes('/auth/login/') ||
      url.includes('/auth/refresh/') ||
      url.includes('/auth/logout/')

    if (status !== 401 || !config || config._retry || excluded) {
      throw toApiError(error)
    }

    const refreshToken = getRefreshToken()
    if (!refreshToken) {
      clearTokens()
      window.dispatchEvent(new Event('shark:auth-logout'))
      throw toApiError(error)
    }

    config._retry = true
    try {
      const refreshed = await refreshSession()
      setAccessToken(refreshed.access)
      setRefreshToken(refreshed.refresh)
      config.headers ??= {}
      config.headers.Authorization = `Bearer ${refreshed.access}`
      return await apiClient.request(config)
    } catch {
      clearTokens()
      window.dispatchEvent(new Event('shark:auth-logout'))
      throw toApiError(error)
    }
  },
)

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
  const refresh = getRefreshToken()
  if (!refresh) {
    throw new ApiError({
      code: 'not_authenticated',
      message: 'The refresh token is missing.',
      details: {},
    })
  }

  const response = await plainAxios.post<AuthRefreshResponse>(
    '/auth/refresh/',
    { refresh },
  )
  return response.data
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
