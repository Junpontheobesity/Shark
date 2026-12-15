import { createContext } from 'react'
import type { AuthRole, AuthUser } from '@/types/auth'

export interface AuthContextValue {
  user: AuthUser | null
  role: AuthRole | null
  isAuthenticated: boolean
  isInitializing: boolean
  login: (username: string, password: string) => Promise<void>
  logout: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)
