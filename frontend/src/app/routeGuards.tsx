import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '@/features/auth/useAuth'
import type { ReactNode } from 'react'

export function ProtectedRoute() {
  const { isAuthenticated, isInitializing } = useAuth()

  if (isInitializing) {
    return (
      <main
        className="flex min-h-svh items-center justify-center bg-background text-sm text-muted"
        role="status"
      >
        Restoring session...
      </main>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  return <Outlet />
}

export function AdminRoute({ children }: { children: ReactNode }) {
  const { isAuthenticated, role, isInitializing } = useAuth()

  if (isInitializing) {
    return null
  }
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }
  if (role !== 'admin') {
    return <Navigate to="/dashboard" replace />
  }

  return children
}

export function GuestRoute() {
  const { isAuthenticated, isInitializing } = useAuth()

  if (isInitializing) {
    return null
  }
  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />
  }

  return <Outlet />
}

export function RootRedirect() {
  const { isAuthenticated, isInitializing } = useAuth()

  if (isInitializing) {
    return null
  }
  return (
    <Navigate
      to={isAuthenticated ? '/dashboard' : '/login'}
      replace
    />
  )
}
