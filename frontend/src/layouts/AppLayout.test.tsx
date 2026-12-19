import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AppLayout } from './AppLayout'
import { DESKTOP_SIDEBAR_COLLAPSED_KEY } from './AppLayout'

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
}))

vi.mock('@/features/auth/useAuth', () => ({
  useAuth: () => mocks.auth,
}))

describe('AppLayout', () => {
  beforeEach(() => {
    window.localStorage.removeItem(DESKTOP_SIDEBAR_COLLAPSED_KEY)
    mocks.auth.role = 'admin'
    mocks.auth.user.role = 'admin'
    mocks.auth.logout.mockReset()
    mocks.auth.logout.mockResolvedValue(undefined)
  })

  it('renders child routes inside the application main content', () => {
    const router = createMemoryRouter(
      [
        {
          element: <AppLayout />,
          children: [{ path: '/dashboard', element: <h1>Dashboard</h1> }],
        },
      ],
      { initialEntries: ['/dashboard'] },
    )

    render(<RouterProvider router={router} />)

    expect(screen.getByRole('main')).toContainElement(
      screen.getByRole('heading', { name: 'Dashboard' }),
    )
    expect(screen.getByRole('main').querySelector('.route-transition')).toBeInTheDocument()
    expect(document.querySelector('aside')).not.toContainElement(
      screen.getByRole('heading', { name: 'Dashboard' }),
    )
    expect(document.querySelector('header')).not.toContainElement(
      screen.getByRole('heading', { name: 'Dashboard' }),
    )
  })

  it('renders the approved navy desktop shell', () => {
    const router = createMemoryRouter(
      [
        {
          element: <AppLayout />,
          children: [{ path: '/dashboard', element: <h1>Dashboard</h1> }],
        },
      ],
      { initialEntries: ['/dashboard'] },
    )

    render(<RouterProvider router={router} />)

    const aside = screen.getByRole('complementary', { name: 'Desktop navigation' })
    expect(aside).toHaveStyle({ width: '240px' })
    expect(screen.getByRole('link', { name: 'Dashboard' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Collapse sidebar' })).toBeInTheDocument()
  })

  it('collapses the sidebar and updates the workspace offset', async () => {
    const router = createMemoryRouter(
      [
        {
          element: <AppLayout />,
          children: [{ path: '/dashboard', element: <h1>Dashboard</h1> }],
        },
      ],
      { initialEntries: ['/dashboard'] },
    )

    render(<RouterProvider router={router} />)

    fireEvent.click(screen.getByRole('button', { name: 'Collapse sidebar' }))

    await waitFor(() => {
      expect(screen.getByRole('complementary', { name: 'Desktop navigation' })).toHaveStyle({
        width: '64px',
      })
      expect(screen.getByTestId('app-layout-content')).toHaveStyle({
        marginLeft: '64px',
      })
    })
    expect(screen.getByRole('button', { name: 'Expand sidebar' })).toBeInTheDocument()
    expect(window.localStorage.getItem(DESKTOP_SIDEBAR_COLLAPSED_KEY)).toBe('true')
  })

  it('restores the persisted compact preference', async () => {
    window.localStorage.setItem(DESKTOP_SIDEBAR_COLLAPSED_KEY, 'true')
    const router = createMemoryRouter(
      [
        {
          element: <AppLayout />,
          children: [{ path: '/dashboard', element: <h1>Dashboard</h1> }],
        },
      ],
      { initialEntries: ['/dashboard'] },
    )

    render(<RouterProvider router={router} />)

    await waitFor(() => {
      expect(screen.getByRole('complementary', { name: 'Desktop navigation' })).toHaveStyle({
        width: '64px',
      })
    })
    expect(screen.getByRole('button', { name: 'Expand sidebar' })).toBeInTheDocument()
  })

  it('opens and closes the labeled small-screen drawer', () => {
    const router = createMemoryRouter(
      [
        {
          element: <AppLayout />,
          children: [{ path: '/dashboard', element: <h1>Dashboard</h1> }],
        },
      ],
      { initialEntries: ['/dashboard'] },
    )

    render(<RouterProvider router={router} />)

    const openButton = screen.getByRole('button', { name: 'Open navigation' })
    fireEvent.click(openButton)

    expect(screen.getByRole('dialog', { name: 'Navigation' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Close navigation' }))

    expect(screen.queryByRole('dialog', { name: 'Navigation' })).not.toBeInTheDocument()
  })

  it('renders the same navy treatment in the mobile drawer', () => {
    const router = createMemoryRouter(
      [
        {
          element: <AppLayout />,
          children: [{ path: '/dashboard', element: <h1>Dashboard</h1> }],
        },
      ],
      { initialEntries: ['/dashboard'] },
    )

    render(<RouterProvider router={router} />)

    fireEvent.click(screen.getByRole('button', { name: 'Open navigation' }))

    const drawer = screen.getByRole('dialog', { name: 'Navigation' })
    expect(drawer).toHaveClass('bg-primary')
    expect(drawer).not.toHaveClass('bg-surface')

    const closeButton = screen.getByRole('button', { name: 'Close navigation' })
    expect(closeButton).toHaveClass('border-white/20', 'text-white')

    const header = document.querySelector('header')
    expect(header).toHaveClass('h-16', 'bg-surface')
  })

  it('closes the drawer with Escape and restores focus', () => {
    const router = createMemoryRouter(
      [
        {
          element: <AppLayout />,
          children: [{ path: '/dashboard', element: <h1>Dashboard</h1> }],
        },
      ],
      { initialEntries: ['/dashboard'] },
    )

    render(<RouterProvider router={router} />)

    const openButton = screen.getByRole('button', { name: 'Open navigation' })
    openButton.focus()
    fireEvent.click(openButton)

    fireEvent.keyDown(document, { key: 'Escape' })

    expect(screen.queryByRole('dialog', { name: 'Navigation' })).not.toBeInTheDocument()
    expect(openButton).toHaveFocus()
  })

  it('shows Users only to admins', () => {
    const router = createMemoryRouter(
      [
        {
          element: <AppLayout />,
          children: [{ path: '/users', element: <h1>Users</h1> }],
        },
      ],
      { initialEntries: ['/users'] },
    )

    render(<RouterProvider router={router} />)
    expect(screen.getAllByRole('link', { name: 'Users' }).length).toBeGreaterThan(0)

    mocks.auth.role = 'storekeeper'
    mocks.auth.user.role = 'storekeeper'
  })

  it('hides Users from storekeepers', () => {
    mocks.auth.role = 'storekeeper'
    mocks.auth.user.role = 'storekeeper'
    const router = createMemoryRouter(
      [
        {
          element: <AppLayout />,
          children: [{ path: '/dashboard', element: <h1>Dashboard</h1> }],
        },
      ],
      { initialEntries: ['/dashboard'] },
    )

    render(<RouterProvider router={router} />)
    expect(screen.queryByRole('link', { name: 'Users' })).not.toBeInTheDocument()
  })

  it('shows catalog links to both roles', () => {
    for (const role of ['admin', 'storekeeper'] as const) {
      mocks.auth.role = role
      mocks.auth.user.role = role
      const router = createMemoryRouter(
        [
          {
            element: <AppLayout />,
            children: [{ path: '/categories', element: <h1>Categories</h1> }],
          },
        ],
        { initialEntries: ['/categories'] },
      )

      const { unmount } = render(<RouterProvider router={router} />)
      expect(screen.getAllByRole('link', { name: 'Products' }).length).toBeGreaterThan(0)
      expect(screen.getAllByRole('link', { name: 'Categories' }).length).toBeGreaterThan(0)
      expect(screen.getAllByRole('link', { name: 'Suppliers' }).length).toBeGreaterThan(0)
      unmount()
    }
  })

  it('shows Issue stock to both roles', () => {
    for (const role of ['admin', 'storekeeper'] as const) {
      mocks.auth.role = role
      mocks.auth.user.role = role
      const router = createMemoryRouter(
        [
          {
            element: <AppLayout />,
            children: [{ path: '/stock/issue', element: <h1>Issue stock</h1> }],
          },
        ],
        { initialEntries: ['/stock/issue'] },
      )

      const { unmount } = render(<RouterProvider router={router} />)
      expect(screen.getAllByRole('link', { name: 'Issue stock' }).length).toBeGreaterThan(0)
      unmount()
    }
  })

  it('shows pending feedback while logout is in progress', () => {
    mocks.auth.logout.mockImplementation(() => new Promise(() => undefined))
    const router = createMemoryRouter(
      [
        {
          element: <AppLayout />,
          children: [{ path: '/dashboard', element: <h1>Dashboard</h1> }],
        },
      ],
      { initialEntries: ['/dashboard'] },
    )
    render(<RouterProvider router={router} />)

    fireEvent.click(screen.getAllByRole('button', { name: 'Log out' })[0])

    expect(screen.getAllByRole('button', { name: 'Logging out...' }).length).toBeGreaterThan(0)
  })

  it('shows Reports to both roles', () => {
    for (const role of ['admin', 'storekeeper'] as const) {
      mocks.auth.role = role
      mocks.auth.user.role = role
      const router = createMemoryRouter(
        [
          {
            element: <AppLayout />,
            children: [{ path: '/reports', element: <h1>Reports</h1> }],
          },
        ],
        { initialEntries: ['/reports'] },
      )

      const { unmount } = render(<RouterProvider router={router} />)
      expect(screen.getAllByRole('link', { name: 'Reports' }).length).toBeGreaterThan(0)
      unmount()
    }
  })

  it('renders one collapsible desktop sidebar', () => {
    const router = createMemoryRouter(
      [
        {
          element: <AppLayout />,
          children: [{ path: '/dashboard', element: <h1>Dashboard</h1> }],
        },
      ],
      { initialEntries: ['/dashboard'] },
    )

    render(<RouterProvider router={router} />)

    expect(document.querySelectorAll('aside')).toHaveLength(1)
    expect(document.querySelector('[aria-label="Desktop navigation"]')).toBeInTheDocument()
  })
})
