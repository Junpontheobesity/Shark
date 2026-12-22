import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AppLayout } from './AppLayout'
import { DESKTOP_SIDEBAR_COLLAPSED_KEY } from './sidebarSizing'

const mocks = vi.hoisted(() => ({
  auth: {
    user: {
      id: 1,
      username: 'admin',
      full_name: 'SHARK Admin',
      email: 'admin@example.com',
      role: 'admin' as 'admin' | 'storekeeper',
      is_active: true,
    },
    role: 'admin' as 'admin' | 'storekeeper',
    logout: vi.fn(),
  },
  dashboardSummary: vi.fn(),
  dashboardOpenPurchaseOrders: vi.fn(),
}))

function setDesktop(matches: boolean) {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (query: string) => ({
      matches: query.includes('min-width: 64rem') ? matches : false,
      media: query,
      onchange: null,
      addListener: () => undefined,
      removeListener: () => undefined,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      dispatchEvent: () => false,
    }),
  })
}

vi.mock('@/features/auth/useAuth', () => ({
  useAuth: () => mocks.auth,
}))

vi.mock('@/features/dashboard/hooks', () => ({
  useDashboardSummary: mocks.dashboardSummary,
  useDashboardOpenPurchaseOrders: mocks.dashboardOpenPurchaseOrders,
}))

function renderAppLayout(initialEntry = '/dashboard') {
  const router = createMemoryRouter(
    [
      {
        element: <AppLayout />,
        children: [
          { path: '/dashboard', element: <h1>Dashboard</h1> },
          { path: '/products', element: <h1>Products</h1> },
        ],
      },
      { path: '/login', element: <h1>Login</h1> },
    ],
    { initialEntries: [initialEntry] },
  )
  return render(<RouterProvider router={router} />)
}

describe('AppLayout', () => {
  beforeEach(() => {
    setDesktop(true)
    window.localStorage.removeItem(DESKTOP_SIDEBAR_COLLAPSED_KEY)
    mocks.auth.role = 'admin'
    mocks.auth.user.role = 'admin'
    mocks.auth.logout.mockReset()
    mocks.auth.logout.mockResolvedValue(undefined)
    mocks.dashboardSummary.mockReset()
    mocks.dashboardOpenPurchaseOrders.mockReset()
  })

  it('does not poll dashboard endpoints from the shell', () => {
    renderAppLayout()

    expect(mocks.dashboardSummary).not.toHaveBeenCalled()
    expect(mocks.dashboardOpenPurchaseOrders).not.toHaveBeenCalled()
    expect(screen.queryByRole('button', { name: /notifications/i })).not.toBeInTheDocument()
  })

  it('uses CSS margin-left transition with reduced-motion fallback and overflow guard', () => {
    renderAppLayout()

    expect(screen.getByTestId('app-layout-content')).toHaveClass(
      'min-w-0',
      'overflow-x-clip',
      'transition-[margin-left]',
      'duration-300',
      'ease-in-out',
      'motion-reduce:transition-none',
    )
  })

  it('shows a single user menu in the top bar only', () => {
    renderAppLayout()

    const menus = screen.getAllByRole('button', { name: 'Open account menu' })
    expect(menus).toHaveLength(1)
    expect(menus[0].closest('header')).toBeInTheDocument()
  })

  it('collapses the desktop rail and persists the preference', async () => {
    renderAppLayout()

    expect(screen.getByRole('complementary', { name: 'Desktop navigation' })).toHaveStyle({
      width: '224px',
    })
    expect(screen.getByTestId('app-layout-content')).toHaveStyle({
      marginLeft: '224px',
    })

    fireEvent.click(screen.getByRole('button', { name: 'Toggle sidebar' }))

    await waitFor(() => {
      expect(screen.getByRole('complementary', { name: 'Desktop navigation' })).toHaveStyle({
        width: '80px',
      })
      expect(screen.getByTestId('app-layout-content')).toHaveStyle({
        marginLeft: '80px',
      })
    })
    expect(window.localStorage.getItem(DESKTOP_SIDEBAR_COLLAPSED_KEY)).toBe('true')
  })

  it('restores the persisted collapsed preference', () => {
    window.localStorage.setItem(DESKTOP_SIDEBAR_COLLAPSED_KEY, 'true')
    renderAppLayout()

    expect(screen.getByRole('complementary', { name: 'Desktop navigation' })).toHaveStyle({
      width: '80px',
    })
    expect(screen.getByRole('button', { name: 'Toggle sidebar' })).toHaveAttribute(
      'aria-expanded',
      'false',
    )
  })

  it('opens and closes the navigation drawer below 1024px', () => {
    setDesktop(false)
    renderAppLayout()

    expect(screen.getByTestId('app-layout-content')).toHaveStyle({
      marginLeft: '0px',
    })

    fireEvent.click(screen.getByRole('button', { name: 'Toggle sidebar' }))
    expect(screen.getByRole('dialog', { name: 'Navigation' })).toBeInTheDocument()

    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('dialog', { name: 'Navigation' })).not.toBeInTheDocument()
  })

  it('logs out from the top bar account menu and redirects to /login', async () => {
    renderAppLayout()

    fireEvent.click(screen.getByRole('button', { name: 'Open account menu' }))
    fireEvent.click(screen.getByRole('button', { name: 'Log out' }))

    await waitFor(() => {
      expect(mocks.auth.logout).toHaveBeenCalledOnce()
      expect(screen.getByRole('heading', { name: 'Login' })).toBeInTheDocument()
    })
  })
})
