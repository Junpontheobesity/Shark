import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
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
  dashboardSummary: vi.fn(),
  dashboardOpenPurchaseOrders: vi.fn(),
}))

function setDesktop(matches: boolean) {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (query: string) => ({
      matches: query.includes('min-width: 48rem') ? matches : false,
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

describe('AppLayout', () => {
  beforeEach(() => {
    document.documentElement.style.fontSize = '12px'
    setDesktop(true)
    window.localStorage.removeItem(DESKTOP_SIDEBAR_COLLAPSED_KEY)
    mocks.auth.role = 'admin'
    mocks.auth.user.role = 'admin'
    mocks.auth.logout.mockReset()
    mocks.auth.logout.mockResolvedValue(undefined)
    mocks.dashboardSummary.mockReturnValue({
      data: {
        period_days: 30,
        stock_value: { cost: '1250.00', retail: '1800.00' },
        low_stock_count: 10,
        out_of_stock_count: 2,
        open_purchase_orders: { count: 3, outstanding_value: '640.00' },
        losses: { amount: '75.00' },
        alert_counts: {
          out_of_stock: 2,
          overdue_purchase_orders: 1,
        },
      },
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    })

    mocks.dashboardOpenPurchaseOrders.mockReturnValue({
      data: [
        {
          id: 8,
          po_number: 'PO-000008',
          status: 'PARTIALLY_RECEIVED',
          supplier_name: 'Example Supplier',
          expected_date: '2026-01-04',
          is_overdue: true,
          outstanding_quantity: 12,
          outstanding_value: '240.00',
        },
      ],
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    })
  })

  it('uses CSS margin-left transition with reduced-motion fallback', () => {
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

    expect(screen.getByTestId('app-layout-content')).toHaveClass(
      'transition-[margin-left]',
      'duration-300',
      'ease-in-out',
      'motion-reduce:transition-none',
    )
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

  it('shows route context in the global top bar', () => {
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

    expect(
      screen.getByRole('navigation', { name: 'Breadcrumb' }),
    ).toHaveTextContent(/Overview\s*\/\s*Dashboard/)
  })

  it('focuses global search with Ctrl+K and Cmd+K', () => {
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

    const search = screen.getByRole('searchbox', { name: 'Global search' })
    fireEvent.keyDown(document, { key: 'k', ctrlKey: true })
    expect(search).toHaveFocus()

    search.blur()
    fireEvent.keyDown(document, { key: 'k', metaKey: true })
    expect(search).toHaveFocus()
  })

  it('does not steal the search shortcut from another editable field', () => {
    const router = createMemoryRouter(
      [
        {
          element: <AppLayout />,
          children: [
            {
              path: '/dashboard',
              element: (
                <>
                  <h1>Dashboard</h1>
                  <input aria-label="Inline field" />
                </>
              ),
            },
          ],
        },
      ],
      { initialEntries: ['/dashboard'] },
    )

    render(<RouterProvider router={router} />)

    const inlineField = screen.getByRole('textbox', { name: 'Inline field' })
    inlineField.focus()
    fireEvent.keyDown(inlineField, { key: 'k', ctrlKey: true })

    expect(inlineField).toHaveFocus()
  })

  it('does not focus search while an IME composition is active', () => {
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

    const search = screen.getByRole('searchbox', { name: 'Global search' })
    const event = new KeyboardEvent('keydown', {
      key: 'k',
      ctrlKey: true,
      bubbles: true,
      cancelable: true,
    })
    Object.defineProperty(event, 'isComposing', { value: true })
    fireEvent(document, event)

    expect(search).not.toHaveFocus()
    expect(event.defaultPrevented).toBe(false)
  })

  it('navigates global search to the products search parameter', () => {
    const router = createMemoryRouter(
      [
        {
          element: <AppLayout />,
          children: [
            { path: '/dashboard', element: <h1>Dashboard</h1> },
            { path: '/products', element: <h1>Products</h1> },
          ],
        },
      ],
      { initialEntries: ['/dashboard'] },
    )

    render(<RouterProvider router={router} />)

    fireEvent.change(
      screen.getByRole('searchbox', { name: 'Global search' }),
      { target: { value: 'speaker' } },
    )
    fireEvent.submit(
      screen.getByRole('search', { name: 'Global search' }),
    )

    expect(router.state.location.pathname).toBe('/products')
    expect(router.state.location.search).toBe('?search=speaker')
  })

  it('opens notifications with the dashboard alerts', () => {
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

    fireEvent.click(
      screen.getByRole('button', { name: /^Notifications/ }),
    )

    expect(
      within(screen.getByRole('dialog')).getByText('13 active'),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: /Out of stock: 2/ }),
    ).toHaveAttribute('href', '/products?out_of_stock=true')
    expect(
      screen.getByRole('link', { name: /Low stock: 10/ }),
    ).toHaveAttribute('href', '/products?low_stock=true')
    expect(
      screen.getByRole('link', {
        name: /Overdue POs: 1\..*PO-000008 \d+ days overdue/,
      }),
    ).toHaveAttribute('href', '/purchase-orders')
    expect(screen.getByText(/PO-000008 .* days overdue/)).toBeInTheDocument()
  })

  it('filters inventory alerts by category and restores all rows', () => {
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

    fireEvent.click(screen.getByRole('button', { name: /^Notifications/ }))

    const dialog = screen.getByRole('dialog')
    const allButton = within(dialog).getByRole('button', { name: 'All' })
    const outOfStockButton = within(dialog).getByRole('button', {
      name: 'Out of stock',
    })
    const lowStockButton = within(dialog).getByRole('button', {
      name: 'Low stock',
    })
    const overduePurchaseOrdersButton = within(dialog).getByRole('button', {
      name: 'Overdue POs',
    })

    expect(allButton).toHaveAttribute('aria-pressed', 'true')
    expect(outOfStockButton).toHaveAttribute('aria-pressed', 'false')
    expect(within(dialog).getAllByRole('link')).toHaveLength(3)

    fireEvent.click(outOfStockButton)
    expect(outOfStockButton).toHaveAttribute('aria-pressed', 'true')
    expect(within(dialog).getAllByRole('link')).toHaveLength(1)
    expect(
      within(dialog).getByRole('link', { name: /Out of stock: 2/ }),
    ).toHaveAttribute('href', '/products?out_of_stock=true')

    fireEvent.click(lowStockButton)
    expect(lowStockButton).toHaveAttribute('aria-pressed', 'true')
    expect(within(dialog).getAllByRole('link')).toHaveLength(1)
    expect(
      within(dialog).getByRole('link', { name: /Low stock: 10/ }),
    ).toHaveAttribute('href', '/products?low_stock=true')

    fireEvent.click(overduePurchaseOrdersButton)
    expect(overduePurchaseOrdersButton).toHaveAttribute('aria-pressed', 'true')
    expect(within(dialog).getAllByRole('link')).toHaveLength(1)
    expect(
      within(dialog).getByRole('link', {
        name: /Overdue POs: 1\..*PO-000008 \d+ days overdue/,
      }),
    ).toHaveAttribute('href', '/purchase-orders')

    fireEvent.click(allButton)
    expect(allButton).toHaveAttribute('aria-pressed', 'true')
    expect(within(dialog).getAllByRole('link')).toHaveLength(3)
    expect(within(dialog).getByText('13 active')).toBeInTheDocument()
  })

  it('shows a category-specific empty state when that alert count is zero', () => {
    mocks.dashboardSummary.mockReturnValue({
      data: {
        period_days: 30,
        stock_value: { cost: '1250.00', retail: '1800.00' },
        low_stock_count: 0,
        out_of_stock_count: 2,
        open_purchase_orders: { count: 3, outstanding_value: '640.00' },
        losses: { amount: '75.00' },
        alert_counts: {
          out_of_stock: 2,
          overdue_purchase_orders: 0,
        },
      },
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    })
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

    fireEvent.click(screen.getByRole('button', { name: /^Notifications/ }))
    const dialog = screen.getByRole('dialog')
    fireEvent.click(
      within(dialog).getByRole('button', { name: 'Low stock' }),
    )

    expect(
      within(dialog).getByRole('status'),
    ).toHaveTextContent('No low-stock alerts right now.')
    expect(within(dialog).queryByRole('link')).not.toBeInTheDocument()
  })

  it('shows the existing alert total on the notification trigger', () => {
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

    const notifications = screen.getByRole('button', {
      name: 'Notifications (13 active alerts)',
    })
    expect(notifications).toHaveTextContent('13')
  })

  it('omits the notification count for zero, loading, and error states', () => {
    const router = createMemoryRouter(
      [
        {
          element: <AppLayout />,
          children: [{ path: '/dashboard', element: <h1>Dashboard</h1> }],
        },
      ],
      { initialEntries: ['/dashboard'] },
    )
    const noAlerts = {
      period_days: 30,
      stock_value: { cost: '0.00', retail: '0.00' },
      low_stock_count: 0,
      out_of_stock_count: 0,
      open_purchase_orders: { count: 0, outstanding_value: '0.00' },
      losses: { amount: '0.00' },
      alert_counts: { out_of_stock: 0, overdue_purchase_orders: 0 },
    }
    const activeAlerts = {
      ...noAlerts,
      low_stock_count: 10,
      out_of_stock_count: 2,
      alert_counts: { out_of_stock: 2, overdue_purchase_orders: 1 },
    }

    mocks.dashboardSummary.mockReturnValue({
      data: noAlerts,
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    })
    const zeroView = render(<RouterProvider router={router} />)
    expect(
      screen.getByRole('button', { name: 'Notifications' }),
    ).not.toHaveTextContent(/\d/)
    fireEvent.click(screen.getByRole('button', { name: 'Notifications' }))
    expect(screen.getByText("You're all caught up")).toBeInTheDocument()
    expect(
      within(screen.getByRole('dialog')).queryByRole('button', { name: 'All' }),
    ).not.toBeInTheDocument()
    expect(
      within(screen.getByRole('dialog')).queryByRole('link'),
    ).not.toBeInTheDocument()
    zeroView.unmount()

    for (const state of ['loading', 'error'] as const) {
      mocks.dashboardSummary.mockReturnValue({
        data: activeAlerts,
        isLoading: state === 'loading',
        isError: state === 'error',
        refetch: vi.fn(),
      })
      const stateView = render(<RouterProvider router={router} />)
      expect(
        screen.getByRole('button', { name: 'Notifications' }),
      ).not.toHaveTextContent(/\d/)
      fireEvent.click(screen.getByRole('button', { name: 'Notifications' }))
      expect(
        screen.getByText(
          state === 'loading' ? 'Loading alerts...' : 'Alerts unavailable.',
        ),
      ).toBeInTheDocument()
      expect(
        within(screen.getByRole('dialog')).queryByRole('link'),
      ).not.toBeInTheDocument()
      expect(
        within(screen.getByRole('dialog')).queryByRole('button', {
          name: 'All',
        }),
      ).not.toBeInTheDocument()
      expect(
        within(screen.getByRole('dialog')).queryByText(/PO-000008/),
      ).not.toBeInTheDocument()
      stateView.unmount()
    }
  })

  it('shows username and role in the top-bar account menu', () => {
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

    const accountMenu = screen.getByRole('button', {
      name: 'Open top bar account menu',
    })
    expect(accountMenu).toHaveTextContent('SA')
    expect(accountMenu.querySelector('.lucide-chevron-down')).toBeInTheDocument()
    fireEvent.click(accountMenu)

    expect(screen.getAllByText('SHARK Admin').length).toBeGreaterThan(0)
    expect(screen.getAllByText('admin').length).toBeGreaterThan(0)
    expect(screen.getByRole('button', { name: 'Log out' })).toBeInTheDocument()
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
    expect(aside).toHaveStyle({ width: '168px' })
    expect(screen.getByTestId('app-layout-content')).toHaveStyle({
      marginLeft: '168px',
    })
    expect(screen.getByRole('link', { name: 'Dashboard' })).toBeInTheDocument()
    const toggle = screen.getByRole('button', { name: 'toggle sidebar' })
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    expect(toggle).toHaveClass('size-8', 'hover:bg-surface-hover', 'focus-visible:outline-2')
    expect(toggle.querySelector('svg')).toHaveClass('lucide-panel-left')
    expect(toggle.closest('header')).toBe(document.querySelector('header'))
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

    fireEvent.click(screen.getByRole('button', { name: 'toggle sidebar' }))

    await waitFor(() => {
      expect(screen.getByRole('complementary', { name: 'Desktop navigation' })).toHaveStyle({
        width: '60px',
      })
      expect(screen.getByTestId('app-layout-content')).toHaveStyle({
        marginLeft: '60px',
      })
    })
    expect(screen.getByRole('button', { name: 'toggle sidebar' })).toHaveAttribute(
      'aria-expanded',
      'false',
    )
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
        width: '60px',
      })
    })
    expect(screen.getByRole('button', { name: 'toggle sidebar' })).toHaveAttribute(
      'aria-expanded',
      'false',
    )
  })

  it('opens and closes the labeled small-screen drawer', () => {
    setDesktop(false)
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

    const openButton = screen.getByRole('button', { name: 'toggle sidebar' })
    fireEvent.click(openButton)

    expect(screen.getByRole('dialog', { name: 'Navigation' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Close navigation' }))

    expect(screen.queryByRole('dialog', { name: 'Navigation' })).not.toBeInTheDocument()
  })

  it('renders the frosted light console treatment in the mobile drawer and header', () => {
    setDesktop(false)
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

    fireEvent.click(screen.getByRole('button', { name: 'toggle sidebar' }))

    const drawer = screen.getByRole('dialog', { name: 'Navigation' })
    expect(drawer).toHaveClass('glass-popover', 'border-glass-border')
    expect(drawer).toHaveClass('w-72', 'max-w-[85vw]')

    const closeButton = screen.getByRole('button', { name: 'Close navigation' })
    expect(closeButton).toHaveClass('border-border', 'bg-surface')

    const header = document.querySelector('header')
    expect(header).toHaveClass('h-14', 'glass-bar')
  })

  it('closes the drawer with Escape and restores focus', () => {
    setDesktop(false)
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

    const openButton = screen.getByRole('button', { name: 'toggle sidebar' })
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

    fireEvent.click(
      screen.getByRole('button', { name: 'Open top bar account menu' }),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Log out' }))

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
