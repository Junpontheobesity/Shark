import { StrictMode } from 'react'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  getCurrentUser: vi.fn(),
  refreshSession: vi.fn(),
}))

vi.mock('./api', () => ({
  getCurrentUser: mocks.getCurrentUser,
  login: vi.fn(),
  logout: vi.fn(),
  refreshSession: mocks.refreshSession,
}))

import { AuthProvider } from './context'
import { ProtectedRoute } from '@/app/routeGuards'
import { clearTokens } from '@/lib/authTokens'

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

describe('AuthProvider session restoration', () => {
  beforeEach(() => {
    mocks.getCurrentUser.mockReset()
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
