import axios, { type AxiosError, type AxiosRequestConfig } from 'axios'
import {
  clearTokens,
  getAccessToken,
  getRefreshToken,
  setAccessToken,
  setRefreshToken,
} from '@/lib/authTokens'
import type { AuthRefreshResponse } from '@/features/auth/types'

export interface ApiErrorDetails {
  [key: string]: string | string[]
}

export interface ApiErrorShape {
  code: string
  message: string
  details: ApiErrorDetails
  status?: number
}

export class ApiError extends Error implements ApiErrorShape {
  code: string
  details: ApiErrorDetails
  status?: number

  constructor(shape: ApiErrorShape) {
    super(shape.message)
    this.name = 'ApiError'
    this.code = shape.code
    this.details = shape.details
    this.status = shape.status
  }
}

interface RetriableConfig extends AxiosRequestConfig {
  _retry?: boolean
}

const baseURL =
  import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000/api/v1'

export function toApiError(error: unknown): ApiError {
  if (axios.isAxiosError(error)) {
    const status = error.response?.status
    const data = error.response?.data as Partial<ApiErrorShape> | undefined
    return new ApiError({
      code: data?.code ?? 'unexpected_error',
      message:
        data?.message ??
        (status === 401
          ? 'Authentication credentials were not provided or are invalid.'
          : 'An unexpected error occurred.'),
      details: data?.details ?? {},
      status,
    })
  }

  return new ApiError({
    code: 'unexpected_error',
    message: 'An unexpected error occurred.',
    details: {},
  })
}

async function resolveApiError(error: unknown): Promise<ApiError> {
  if (axios.isAxiosError(error) && error.response?.data instanceof Blob) {
    const status = error.response.status
    try {
      const text = await error.response.data.text()
      const data = JSON.parse(text) as Partial<ApiErrorShape>
      return new ApiError({
        code: data.code ?? 'unexpected_error',
        message:
          data.message ??
          (status === 401
            ? 'Authentication credentials were not provided or are invalid.'
            : 'An unexpected error occurred.'),
        details: data.details ?? {},
        status,
      })
    } catch {
      return toApiError(error)
    }
  }
  return toApiError(error)
}

const plainAxios = axios.create({ baseURL })

export const apiClient = axios.create({ baseURL })

let refreshPromise: Promise<AuthRefreshResponse> | null = null

export async function refreshAccessToken(): Promise<AuthRefreshResponse> {
  if (refreshPromise) {
    return refreshPromise
  }

  const refresh = getRefreshToken()
  if (!refresh) {
    throw new ApiError({
      code: 'not_authenticated',
      message: 'The refresh token is missing.',
      details: {},
    })
  }

  refreshPromise = plainAxios
    .post<AuthRefreshResponse>('/auth/refresh/', { refresh })
    .then((response) => {
      setAccessToken(response.data.access)
      setRefreshToken(response.data.refresh)
      return response.data
    })
    .catch((refreshError: unknown) => {
      clearTokens()
      window.dispatchEvent(new Event('shark:auth-logout'))
      throw toApiError(refreshError)
    })
    .finally(() => {
      refreshPromise = null
    })

  return refreshPromise
}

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
      throw await resolveApiError(error)
    }

    if (!getRefreshToken()) {
      clearTokens()
      window.dispatchEvent(new Event('shark:auth-logout'))
      throw await resolveApiError(error)
    }

    config._retry = true
    let refreshed: AuthRefreshResponse
    try {
      refreshed = await refreshAccessToken()
    } catch {
      throw await resolveApiError(error)
    }

    config.headers ??= {}
    config.headers.Authorization = `Bearer ${refreshed.access}`
    return await apiClient.request(config)
  },
)
