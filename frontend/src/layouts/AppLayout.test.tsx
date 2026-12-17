import { fireEvent, render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AppLayout } from './AppLayout'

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
    mocks.auth.role = 'admin'
    mocks.auth.user.role = 'admin'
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
          children: [{ path: '/dashboard', element: <h1>Dashboard</h1> }],
        },
      ],
      { initialEntries: ['/dashboard'] },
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
            children: [{ path: '/dashboard', element: <h1>Dashboard</h1> }],
          },
        ],
        { initialEntries: ['/dashboard'] },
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
            children: [{ path: '/dashboard', element: <h1>Dashboard</h1> }],
          },
        ],
        { initialEntries: ['/dashboard'] },
      )

      const { unmount } = render(<RouterProvider router={router} />)
      expect(screen.getAllByRole('link', { name: 'Issue stock' }).length).toBeGreaterThan(0)
      unmount()
    }
  })

  it('shows Reports to both roles', () => {
    for (const role of ['admin', 'storekeeper'] as const) {
      mocks.auth.role = role
      mocks.auth.user.role = role
      const router = createMemoryRouter(
        [
          {
            element: <AppLayout />,
            children: [{ path: '/dashboard', element: <h1>Dashboard</h1> }],
          },
        ],
        { initialEntries: ['/dashboard'] },
      )

      const { unmount } = render(<RouterProvider router={router} />)
      expect(screen.getAllByRole('link', { name: 'Reports' }).length).toBeGreaterThan(0)
      unmount()
    }
  })
})
