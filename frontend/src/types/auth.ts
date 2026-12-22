export type AuthRole = 'admin' | 'storekeeper'

export interface AuthUser {
  id: number
  username: string
  full_name: string
  email: string
  role: AuthRole
  is_active: boolean
}

export interface AuthLoginResponse {
  access: string
  refresh: string
}

export interface AuthRefreshResponse {
  access: string
  refresh: string
}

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
