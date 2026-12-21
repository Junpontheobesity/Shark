import { StrictMode } from 'react'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  getCurrentUser: vi.fn(),
  login: vi.fn(),
  refreshSession: vi.fn(),
}))

vi.mock('./api', () => ({
  getCurrentUser: mocks.getCurrentUser,
  login: mocks.login,
  logout: vi.fn(),
  refreshSession: mocks.refreshSession,
}))

import { AuthProvider } from './context'
import { ProtectedRoute } from '@/app/routeGuards'
import { clearTokens, getAccessToken, getRefreshToken } from '@/lib/authTokens'
import { useAuth } from './useAuth'

function LoginControl() {
  const { login, isAuthenticated } = useAuth()
  return (
    <>
      <button type="button" onClick={() => void login('admin', 'Strong-owner-password-42')}>
        Establish session
      </button>
      <p>{isAuthenticated ? 'Authenticated' : 'Unauthenticated'}</p>
    </>
  )
}

function renderProtectedApp() {
  return render(
    <StrictMode>
      <AuthProvider>
        <MemoryRouter initialEntries={['/dashboard']}>
          <Routes>
            <Route element={<ProtectedRoute />}>
              <Route path="/dashboard" element={<h1>Dashboard</h1>} />
            </Route>
            <Route path="/login" element={<h1>Login</h1>} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    </StrictMode>,
  )
}

function renderLoginApp() {
  return render(
    <StrictMode>
      <AuthProvider>
        <MemoryRouter initialEntries={['/login']}>
          <Routes>
            <Route path="/login" element={<LoginControl />} />
            <Route element={<ProtectedRoute />}>
              <Route path="/dashboard" element={<h1>Dashboard</h1>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    </StrictMode>,
  )
}

describe('AuthProvider session restoration', () => {
  beforeEach(() => {
    mocks.getCurrentUser.mockReset()
    mocks.login.mockReset()
    mocks.refreshSession.mockReset()
    clearTokens()
    localStorage.setItem('shark.refreshToken', 'refresh-original')
  })

  it('restores a rotated session once when StrictMode replays the startup effect', async () => {
    let refreshTokenUsed = false
    mocks.refreshSession.mockImplementation(async () => {
      if (refreshTokenUsed) {
        throw new Error('Refresh token has already been rotated.')
      }
      refreshTokenUsed = true
      return { access: 'access-restored', refresh: 'refresh-rotated' }
    })
    mocks.getCurrentUser.mockResolvedValue({
      id: 1,
      username: 'admin',
      full_name: 'SHARK Admin',
      email: 'admin@example.com',
      role: 'admin',
      is_active: true,
    })

    renderProtectedApp()

    expect(
      await screen.findByRole('heading', { name: 'Dashboard' }),
    ).toBeInTheDocument()
    expect(mocks.refreshSession).toHaveBeenCalledTimes(1)
    expect(mocks.getCurrentUser).toHaveBeenCalledTimes(1)
    expect(localStorage.getItem('shark.refreshToken')).toBe('refresh-rotated')
  })

  it('establishes the authenticated context after successful login', async () => {
    clearTokens()
    mocks.login.mockResolvedValue({
      access: 'access-login',
      refresh: 'refresh-login',
    })
    mocks.getCurrentUser.mockResolvedValue({
      id: 1,
      username: 'admin',
      full_name: 'SHARK Admin',
      email: 'admin@example.com',
      role: 'admin',
      is_active: true,
    })

    renderLoginApp()

    await userEvent.click(screen.getByRole('button', { name: 'Establish session' }))

    await waitFor(() => {
      expect(screen.getByText('Authenticated')).toBeInTheDocument()
    })
    expect(getAccessToken()).toBe('access-login')
    expect(getRefreshToken()).toBe('refresh-login')
  })

  it('clears tokens and redirects when the active restore fails', async () => {
    mocks.refreshSession.mockRejectedValue(
      new Error('Refresh token is invalid or expired.'),
    )

    renderProtectedApp()

    expect(await screen.findByRole('heading', { name: 'Login' })).toBeInTheDocument()
    expect(mocks.getCurrentUser).not.toHaveBeenCalled()
    expect(localStorage.getItem('shark.refreshToken')).toBeNull()
  })
})
