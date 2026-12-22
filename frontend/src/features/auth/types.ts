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
