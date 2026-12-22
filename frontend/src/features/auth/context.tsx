import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PropsWithChildren,
} from 'react'
import type { AuthUser } from './types'
import {
  clearTokens,
  getRefreshToken,
  setAccessToken,
  setRefreshToken,
} from '@/lib/authTokens'
import {
  getCurrentUser,
  login as loginRequest,
  logout as logoutRequest,
  refreshSession,
} from './api'
import { AuthContext, type AuthContextValue } from './authContext'

export function AuthProvider({ children }: PropsWithChildren) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [isInitializing, setIsInitializing] = useState(true)
  const mounted = useRef(true)
  const restorePromise = useRef<Promise<AuthUser | null> | null>(null)

  useEffect(() => {
    mounted.current = true
    let cancelled = false

    function getRestorePromise(): Promise<AuthUser | null> {
      if (restorePromise.current) {
        return restorePromise.current
      }

      restorePromise.current = restoreSession()
      return restorePromise.current
    }

    async function restoreSession(): Promise<AuthUser | null> {
      const refreshToken = getRefreshToken()
      if (!refreshToken) {
        clearTokens()
        return null
      }

      const refreshed = await refreshSession()
      setAccessToken(refreshed.access)
      setRefreshToken(refreshed.refresh)
      return getCurrentUser()
    }

    void getRestorePromise().then(
      (currentUser) => {
        if (cancelled) return
        setUser(currentUser)
        setIsInitializing(false)
      },
      () => {
        if (cancelled) return
        clearTokens()
        setUser(null)
        setIsInitializing(false)
      },
    )

    const handleForcedLogout = () => {
      clearTokens()
      if (!cancelled) {
        setUser(null)
        setIsInitializing(false)
      }
    }
    window.addEventListener('shark:auth-logout', handleForcedLogout)

    return () => {
      cancelled = true
      mounted.current = false
      window.removeEventListener('shark:auth-logout', handleForcedLogout)
    }
  }, [])

  const login = useCallback(
    async (
      username: string,
      password: string,
      rememberDevice = true,
    ): Promise<void> => {
      const response = await loginRequest({ username, password })
      setAccessToken(response.access)
      setRefreshToken(response.refresh, rememberDevice)

      try {
        const currentUser = await getCurrentUser()
        if (mounted.current) {
          setUser(currentUser)
        }
      } catch (error) {
        clearTokens()
        if (mounted.current) {
          setUser(null)
        }
        throw error
      }
    },
    [],
  )

  const logout = useCallback(async (): Promise<void> => {
    try {
      await logoutRequest()
    } finally {
      clearTokens()
      if (mounted.current) {
        setUser(null)
      }
    }
  }, [])

  const value: AuthContextValue = {
    user,
    role: user?.role ?? null,
    isAuthenticated: user !== null,
    isInitializing,
    login,
    logout,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
