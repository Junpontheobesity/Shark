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

vi.mock('@/features/dashboard/hooks', () => ({
  useDashboardSummary: () => ({
    data: {
      period_days: 30,
      stock_value: { cost: '0.00', retail: '0.00' },
      low_stock_count: 0,
      out_of_stock_count: 0,
      open_purchase_orders: { count: 0, outstanding_value: '0.00' },
      losses: { amount: '0.00' },
      alert_counts: {
        out_of_stock: 0,
        overdue_purchase_orders: 0,
      },
    },
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
  useDashboardMovement: () => ({
    data: { period_days: 30, bucket: 'day', buckets: [] },
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
  useDashboardValueByCategory: () => ({
    data: [],
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
  useDashboardLowStock: () => ({
    data: [],
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
  useDashboardOpenPurchaseOrders: () => ({
    data: [],
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
  useDashboardRecentActivity: () => ({
    data: [],
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
}))

vi.mock('@/features/categories/hooks', () => ({
  useCategories: () => ({
    data: { count: 0, next: null, previous: null, results: [] },
    isLoading: false,
    isError: false,
  }),
}))

vi.mock('@/features/users/hooks', () => ({
  useUsers: () => ({
    data: { count: 0, next: null, previous: null, results: [] },
    isLoading: false,
    error: null,
    refetch: vi.fn(),
  }),
  useCreateUser: () => ({
    mutateAsync: vi.fn(),
    isPending: false,
  }),
  useUpdateUser: () => ({
    mutateAsync: vi.fn(),
    isPending: false,
  }),
}))

vi.mock('@/features/reports/hooks', () => ({
  useStockOnHandReport: () => ({
    data: { count: 0, next: null, previous: null, results: [] },
    isLoading: false,
    error: null,
  }),
  useLowStockReport: () => ({
    data: { count: 0, next: null, previous: null, results: [] },
    isLoading: false,
    error: null,
  }),
}))

describe('app routes', () => {
  beforeEach(() => {
    mocks.auth.user = null
    mocks.auth.role = null
    mocks.auth.isAuthenticated = false
    mocks.auth.isInitializing = false
  })

  it('renders the login placeholder at /login', async () => {
    const router = createMemoryRouter(appRoutes, { initialEntries: ['/login'] })

    render(<RouterProvider router={router} />)

    expect(
      await screen.findByRole('heading', { name: 'Welcome back' }, { timeout: 5000 }),
    ).toBeInTheDocument()
  })

  it('redirects authenticated users away from /login to /dashboard', async () => {
    for (const role of ['admin', 'storekeeper'] as const) {
      mocks.auth.user = { role }
      mocks.auth.role = role
      mocks.auth.isAuthenticated = true
      const router = createMemoryRouter(appRoutes, { initialEntries: ['/login'] })
      const view = render(<RouterProvider router={router} />)

      expect(
        await screen.findByRole('heading', { name: 'Dashboard' }, { timeout: 5000 }),
      ).toBeInTheDocument()
      view.unmount()
    }
  }, 10_000)

  it('renders the 404 page for unknown paths', () => {
    const unauthRouter = createMemoryRouter(appRoutes, {
      initialEntries: ['/does-not-exist'],
    })
    const unauthView = render(<RouterProvider router={unauthRouter} />)
    expect(screen.getByRole('heading', { name: 'Page not found' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Go to login' })).toHaveAttribute('href', '/login')
    unauthView.unmount()

    mocks.auth.user = { role: 'storekeeper' }
    mocks.auth.role = 'storekeeper'
    mocks.auth.isAuthenticated = true
    const authRouter = createMemoryRouter(appRoutes, {
      initialEntries: ['/does-not-exist'],
    })
    render(<RouterProvider router={authRouter} />)
    expect(screen.getByRole('heading', { name: 'Page not found' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Back to dashboard' })).toHaveAttribute(
      'href',
      '/dashboard',
    )
  })

  it('redirects unauthenticated users away from /dashboard', async () => {
    const router = createMemoryRouter(appRoutes, { initialEntries: ['/dashboard'] })

    render(<RouterProvider router={router} />)

    expect(
      await screen.findByRole('heading', { name: 'Welcome back' }, { timeout: 5000 }),
    ).toBeInTheDocument()
  })

  it('renders /dashboard for an authenticated storekeeper', async () => {
    mocks.auth.user = { role: 'storekeeper' }
    mocks.auth.role = 'storekeeper'
    mocks.auth.isAuthenticated = true
    const router = createMemoryRouter(appRoutes, { initialEntries: ['/dashboard'] })

    render(<RouterProvider router={router} />)

    expect(
      await screen.findByRole('heading', { name: 'Dashboard' }, { timeout: 5000 }),
    ).toBeInTheDocument()
  })

  it('renders /reports for both authenticated roles', async () => {
    for (const role of ['admin', 'storekeeper'] as const) {
      mocks.auth.user = { role }
      mocks.auth.role = role
      mocks.auth.isAuthenticated = true
      const router = createMemoryRouter(appRoutes, { initialEntries: ['/reports'] })
      const view = render(<RouterProvider router={router} />)

      expect(await screen.findByRole('heading', { name: 'Reports' })).toBeInTheDocument()
      view.unmount()
    }
  })

  it('redirects a storekeeper away from /users', () => {
    mocks.auth.user = { role: 'storekeeper' }
    mocks.auth.role = 'storekeeper'
    mocks.auth.isAuthenticated = true
    const router = createMemoryRouter(appRoutes, { initialEntries: ['/users'] })

    render(<RouterProvider router={router} />)

    expect(screen.getByRole('heading', { name: 'Dashboard' })).toBeInTheDocument()
  })

  it('renders /users for an admin', async () => {
    mocks.auth.user = { role: 'admin' }
    mocks.auth.role = 'admin'
    mocks.auth.isAuthenticated = true
    const router = createMemoryRouter(appRoutes, { initialEntries: ['/users'] })

    render(<RouterProvider router={router} />)

    expect(await screen.findByRole('heading', { name: 'Users' })).toBeInTheDocument()
  })

  it('renders /profile for both authenticated roles and redirects guests', async () => {
    const guestRouter = createMemoryRouter(appRoutes, { initialEntries: ['/profile'] })
    const guestView = render(<RouterProvider router={guestRouter} />)
    expect(
      await screen.findByRole('heading', { name: 'Welcome back' }, { timeout: 5000 }),
    ).toBeInTheDocument()
    guestView.unmount()

    for (const role of ['admin', 'storekeeper'] as const) {
      mocks.auth.user = { role }
      mocks.auth.role = role
      mocks.auth.isAuthenticated = true
      const router = createMemoryRouter(appRoutes, { initialEntries: ['/profile'] })
      const view = render(<RouterProvider router={router} />)

      expect(await screen.findByRole('heading', { name: 'Profile' })).toBeInTheDocument()
      view.unmount()
    }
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
