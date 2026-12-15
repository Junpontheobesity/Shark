import { render, screen } from '@testing-library/react'
import { RouterProvider, createMemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { appRoutes } from './router'

const mocks = vi.hoisted(() => ({
  auth: {
    user: null as null | { role: 'admin' | 'storekeeper' },
    role: null as 'admin' | 'storekeeper' | null,
    isAuthenticated: false,
    isInitializing: false,
  },
}))

vi.mock('@/features/auth/useAuth', () => ({
  useAuth: () => mocks.auth,
}))

describe('app routes', () => {
  beforeEach(() => {
    mocks.auth.user = null
    mocks.auth.role = null
    mocks.auth.isAuthenticated = false
    mocks.auth.isInitializing = false
  })

  it('renders the login placeholder at /login', () => {
    const router = createMemoryRouter(appRoutes, { initialEntries: ['/login'] })

    render(<RouterProvider router={router} />)

    expect(screen.getByRole('heading', { name: 'Login' })).toBeInTheDocument()
  })

  it('redirects unauthenticated users away from /dashboard', () => {
    const router = createMemoryRouter(appRoutes, { initialEntries: ['/dashboard'] })

    render(<RouterProvider router={router} />)

    expect(screen.getByRole('heading', { name: 'Login' })).toBeInTheDocument()
  })

  it('renders /dashboard for an authenticated storekeeper', () => {
    mocks.auth.user = { role: 'storekeeper' }
    mocks.auth.role = 'storekeeper'
    mocks.auth.isAuthenticated = true
    const router = createMemoryRouter(appRoutes, { initialEntries: ['/dashboard'] })

    render(<RouterProvider router={router} />)

    expect(screen.getByRole('heading', { name: 'Dashboard' })).toBeInTheDocument()
  })

  it('redirects a storekeeper away from /users', () => {
    mocks.auth.user = { role: 'storekeeper' }
    mocks.auth.role = 'storekeeper'
    mocks.auth.isAuthenticated = true
    const router = createMemoryRouter(appRoutes, { initialEntries: ['/users'] })

    render(<RouterProvider router={router} />)

    expect(screen.getByRole('heading', { name: 'Dashboard' })).toBeInTheDocument()
  })

  it('renders /users for an admin', () => {
    mocks.auth.user = { role: 'admin' }
    mocks.auth.role = 'admin'
    mocks.auth.isAuthenticated = true
    const router = createMemoryRouter(appRoutes, { initialEntries: ['/users'] })

    render(<RouterProvider router={router} />)

    expect(screen.getByRole('heading', { name: 'Users' })).toBeInTheDocument()
  })

  it('redirects a storekeeper away from product create and edit routes', () => {
    mocks.auth.user = { role: 'storekeeper' }
    mocks.auth.role = 'storekeeper'
    mocks.auth.isAuthenticated = true

    const createRouter = createMemoryRouter(appRoutes, {
      initialEntries: ['/products/new'],
    })
    const createView = render(<RouterProvider router={createRouter} />)
    expect(
      screen.getByRole('heading', { name: 'Dashboard' }),
    ).toBeInTheDocument()
    createView.unmount()

    const editRouter = createMemoryRouter(appRoutes, {
      initialEntries: ['/products/12/edit'],
    })
    render(<RouterProvider router={editRouter} />)
    expect(
      screen.getByRole('heading', { name: 'Dashboard' }),
    ).toBeInTheDocument()
  })

  it('redirects a storekeeper away from purchase-order create and edit routes', () => {
    mocks.auth.user = { role: 'storekeeper' }
    mocks.auth.role = 'storekeeper'
    mocks.auth.isAuthenticated = true

    const createRouter = createMemoryRouter(appRoutes, {
      initialEntries: ['/purchase-orders/new'],
    })
    const createView = render(<RouterProvider router={createRouter} />)
    expect(
      screen.getByRole('heading', { name: 'Dashboard' }),
    ).toBeInTheDocument()
    createView.unmount()

    const editRouter = createMemoryRouter(appRoutes, {
      initialEntries: ['/purchase-orders/21/edit'],
    })
    render(<RouterProvider router={editRouter} />)
    expect(
      screen.getByRole('heading', { name: 'Dashboard' }),
    ).toBeInTheDocument()
  })
})
