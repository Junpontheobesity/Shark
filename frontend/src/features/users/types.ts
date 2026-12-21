export type UserApiRole = 'ADMIN' | 'STOREKEEPER'

export interface User {
  id: number
  username: string
  full_name: string
  email: string | null
  role: UserApiRole
  is_active: boolean
}

export interface UserPage {
  count: number
  next: string | null
  previous: string | null
  results: User[]
}

export interface CreateUserInput {
  username: string
  full_name: string
  email: string | null
  password: string
  role: UserApiRole
  is_active: boolean
}

export interface UpdateUserInput {
  full_name?: string
  email?: string | null
  role?: UserApiRole
  is_active?: boolean
}
